// gzip-proxy.mjs — proxy cục bộ nén gzip đứng trước theme dev (theme dev gửi HTML/CSS/JS KHÔNG nén → Lighthouse thấp giả).
// Chạy nền (từ tools/): node qa/gzip-proxy.mjs [port=9240] [upstream=http://127.0.0.1:9239]
// Rồi đo: STORE_URL=http://127.0.0.1:9240 … node qa/lighthouse-store-cookie.mjs …
// Vẫn khắt khe hơn store thật (TTFB theme dev ~1,1 s, HTTP/1.1, gzip thay brotli): số đo là CẬN DƯỚI, không so ngang với số đo online.
// Env REPLAY_TTFB_MS=300: GET HTML lần hai trở đi phát lại từ bộ nhớ sau đúng ngần ấy ms → MÔ PHỎNG TTFB store thật (12-11 đo online 179–303 ms). Chỉ dùng cho trang không phụ thuộc giỏ; ghi rõ "mô phỏng" khi báo cáo.
// Env H2=1: phục vụ HTTPS + HTTP/2 như CDN Shopify (cert tự ký chỉ cho 127.0.0.1 ở .state/proxy-*.pem: openssl req -x509 … -addext subjectAltName=IP:127.0.0.1). Script đo tự tin đúng cert này khi STORE_URL là https://127.0.0.1.
// Env STRIP_INLINE=1: bỏ <script> nội tuyến do Shopify/theme dev chèn (data-source-attribution, analytics, captcha, __st, đoạn không thuộc tính > 3.000 ký tự) → CHẨN ĐOÁN phần HTML của riêng theme, không phải số nghiệm thu.
// Env SWAP='<chuỗi cũ>=><chuỗi mới>': thay chuỗi trong HTML để thử trước hiệu quả một cách sửa mà không đụng code theme.
import fs from 'fs';
import http2 from 'http2';
import http from 'http';
import zlib from 'zlib';

const PORT = +(process.argv[2] || 9240);
const UP = new URL(process.argv[3] || 'http://127.0.0.1:9239');
const COMPRESSIBLE = /^(text\/|application\/(javascript|json|xml)|image\/svg)/;

const REPLAY = +(process.env.REPLAY_TTFB_MS || 0);
const saved = new Map();
const STRIP = process.env.STRIP_INLINE === '1';
const PLATFORM = /data-source-attribution|class="analytics"|captcha-bootstrap|id="__st"/;
const [SWAP_FROM, SWAP_TO] = (process.env.SWAP || '').split('=>');
const strip = (html) => html.replace(/<script([^>]*)>([\s\S]*?)<\/script>/g, (all, attrs, code) => (PLATFORM.test(attrs) || (!attrs.trim() && code.length > 3000) ? '' : all));

const HOP = new Set(['connection', 'keep-alive', 'transfer-encoding', 'upgrade', 'proxy-connection']);
const H2 = process.env.H2 === '1';
const SELF = (H2 ? 'https' : 'http') + `://127.0.0.1:${PORT}`;
const clean = (h) => Object.fromEntries(Object.entries(h).filter(([k]) => !k.startsWith(':') && !HOP.has(k.toLowerCase())));
const pem = (n) => fs.readFileSync(new URL(`./.state/proxy-${n}.pem`, import.meta.url));
const listen = (handler) => (H2 ? http2.createSecureServer({ key: pem('key'), cert: pem('cert'), allowHTTP1: true }, handler) : http.createServer(handler)).listen(PORT, '127.0.0.1', () => console.log(`gzip-proxy ${SELF} -> ${UP.origin}`));

listen((req, res) => {
  const hit = REPLAY && req.method === 'GET' && saved.get(req.url);
  if (hit) {
    setTimeout(() => { res.writeHead(200, hit.headers); res.end(hit.body); }, REPLAY);
    return;
  }
  const headers = { ...clean(req.headers), host: UP.host, 'accept-encoding': 'identity' };
  if (headers.origin) headers.origin = UP.origin;
  if (headers.referer) headers.referer = headers.referer.replace(SELF, UP.origin);
  const upstream = http.request({ host: UP.hostname, port: UP.port, path: req.url, method: req.method, headers }, (r) => {
    const out = clean(r.headers);
    if (out.location) out.location = out.location.replace(UP.origin, SELF);
    const type = out['content-type'] || '';
    if (!COMPRESSIBLE.test(type) || out['content-encoding'] || !/gzip/.test(req.headers['accept-encoding'] || '')) {
      res.writeHead(r.statusCode, out);
      r.pipe(res);
      return;
    }
    const chunks = [];
    r.on('data', (c) => chunks.push(c));
    r.on('end', () => {
      let body = Buffer.concat(chunks);
      if (type.startsWith('text/html')) body = Buffer.from(body.toString('utf8').replaceAll(UP.origin, SELF).replaceAll(UP.host, `127.0.0.1:${PORT}`));
      if (STRIP && type.startsWith('text/html')) body = Buffer.from(strip(body.toString('utf8')));
      if (SWAP_TO !== undefined && type.startsWith('text/html')) {
        const html = body.toString('utf8');
        console.log('SWAP', req.url, html.split(SWAP_FROM).length - 1);
        body = Buffer.from(html.replaceAll(SWAP_FROM, SWAP_TO));
      }
      const packed = zlib.gzipSync(body, { level: 6 });
      delete out['transfer-encoding'];
      const sent = { ...out, 'content-encoding': 'gzip', 'content-length': packed.length, vary: 'Accept-Encoding' };
      if (REPLAY && req.method === 'GET' && r.statusCode === 200 && type.startsWith('text/html')) saved.set(req.url, { headers: sent, body: packed });
      res.writeHead(r.statusCode, sent);
      res.end(packed);
    });
  });
  upstream.on('error', (e) => { res.writeHead(502); res.end(String(e.message)); });
  req.pipe(upstream);
});
