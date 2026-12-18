/**
 * product-card-html-snap.cjs — PRD-08d: chụp outerHTML từng [data-product-card] (JS TẮT) và so hai bản chụp.
 *
 * Chụp (chạy từ thư mục tools/):
 *   QA_BASE=http://127.0.0.1:9239 node qa/product-card-html-snap.cjs --url "/collections/all" --out <file.json> [--viewport 1440x900] [--engine chromium]
 *   Ghi JSON [{handle, index, html}]; handle lấy từ href /products/<handle> của liên kết đầu tiên trong thẻ.
 * So (AC-T01-N3):
 *   node qa/product-card-html-snap.cjs --diff <file-trước> <file-sau>
 *   Ghép theo handle; bỏ thẻ chỉ có ở một bên; chuẩn hóa: xóa .product-card__swatch-more (cả con),
 *   xóa token class product-card--sizes-many, gộp khoảng trắng. Thoát 0 khi 0 thẻ khác, 1 khi có khác.
 * Mở trang qua preview.cjs (phiên lưu sẵn, cầu dao 429); không tự POST /password.
 */
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf('--' + name); return i >= 0 ? args[i + 1] : def; };

function normalize(html) {
  let s = html;
  s = s.replace(/<a\b[^>]*\bproduct-card__swatch-more\b[^>]*>[\s\S]*?<\/a>/g, '');
  // B0 markup nests spans inside the swatch-more span: drop up to 3 levels of same-tag children, not just to the first close tag
  s = s.replace(/<(span|div|button)\b[^>]*\bproduct-card__swatch-more\b[^>]*>(?:[^<]|<(?!\/?\1\b)|<\1\b[^>]*>(?:[^<]|<(?!\/?\1\b)|<\1\b[^>]*>[\s\S]*?<\/\1>)*<\/\1>)*<\/\1>/g, '');
  s = s.replace(/\s*\bproduct-card--sizes-many\b/g, '');
  s = s.replace(/class="\s*"/g, 'class=""');
  return s.replace(/\s+/g, ' ').replace(/> </g, '><').trim();
}

function diff(fileA, fileB) {
  const a = JSON.parse(fs.readFileSync(fileA, 'utf8'));
  const b = JSON.parse(fs.readFileSync(fileB, 'utf8'));
  const mapB = new Map(b.map((c) => [c.handle, c]));
  const mapA = new Map(a.map((c) => [c.handle, c]));
  let compared = 0; const different = [];
  for (const [handle, ca] of mapA) {
    const cb = mapB.get(handle);
    if (!cb) continue;
    compared++;
    const na = normalize(ca.html); const nb = normalize(cb.html);
    if (na !== nb) {
      let i = 0; while (i < na.length && na[i] === nb[i]) i++;
      different.push({ handle, at: i, before: na.slice(Math.max(0, i - 60), i + 100), after: nb.slice(Math.max(0, i - 60), i + 100) });
    }
  }
  const onlyA = [...mapA.keys()].filter((h) => !mapB.has(h));
  const onlyB = [...mapB.keys()].filter((h) => !mapA.has(h));
  console.log(JSON.stringify({ compared, differentCount: different.length, onlyBefore: onlyA, onlyAfter: onlyB, different }, null, 2));
  process.exit(different.length ? 1 : 0);
}

async function snap() {
  const { openPreview } = require('./preview.cjs');
  const url = opt('url'); const out = opt('out');
  if (!url || !out) { console.error('Thiếu --url hoặc --out'); process.exit(2); }
  const [w, h] = opt('viewport', '1440x900').split('x').map(Number);
  const { browser, page, status } = await openPreview({
    path: url, browserName: opt('engine', 'chromium'), viewport: { width: w, height: h },
    contextOptions: { javaScriptEnabled: false },
  });
  try {
    const finalUrl = page.url();
    const cards = await page.$$eval('[data-product-card]', (els) => els.map((el, index) => {
      const a = el.querySelector('a[href*="/products/"]');
      const m = a && a.getAttribute('href').match(/\/products\/([^/?#]+)/);
      return { handle: m ? decodeURIComponent(m[1]) : '', index, html: el.outerHTML };
    }));
    fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
    fs.writeFileSync(out, JSON.stringify(cards, null, 1));
    console.log(JSON.stringify({ url, status, finalUrl, cards: cards.length, emptyHandles: cards.filter((c) => !c.handle).length, out }));
  } finally { await browser.close(); }
}

if (args[0] === '--diff') diff(args[1], args[2]);
else snap().catch((e) => { console.error(e.message); process.exit(2); });
