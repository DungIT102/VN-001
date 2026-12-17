// header-layouts-rects.cjs — PRD-04c: baseline + so sánh HTML <site-header> và rect/computed của header ở 375/768/1199/1440.
// Chạy (từ tools/): QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/header-layouts-rects.cjs <save|html|rects> [path=/] [dir=../docs/reports/header-layouts]
//   save  : ghi baseline-site-header.html (từ <site-header> đến hết vùng section header) và baseline-rects.json vào dir.
//   html  : so HTML hiện tại với baseline sau chuẩn hóa (bỏ khoảng trắng giữa thẻ, ?v= của asset, và HAI modifier --desktop-*/--mobile-* trên .site-header__bar); in số khác biệt, exit 1 nếu > 0.
//   rects : so rect (header, nút Menu, logo, từng con cụm icon, đỉnh main) + computed (display, color, font-size, background-color) với baseline; dung sai 0,5 px.
const fs = require('fs');
const nodePath = require('path');
const { openPreview, safeRequest, STORE } = require('./preview.cjs');

const [mode = 'rects', pagePath = '/', dirArg] = process.argv.slice(2);
const dir = nodePath.resolve(__dirname, dirArg || '../../docs/reports/header-layouts');
const WIDTHS = [375, 768, 1199, 1440];
const TOL = 0.5;

function sliceHeader(html) {
  const start = html.indexOf('<site-header');
  if (start < 0) throw new Error('Không có <site-header> trong HTML');
  const nextSection = html.indexOf('<div id="shopify-section-', start);
  return html.slice(start, nextSection > 0 ? nextSection : undefined);
}
function normalize(html) {
  return html
    .replace(/\?v=\d+/g, '')
    .replace(/\s*site-header__bar--(desktop|mobile)-[a-z-]+/g, '')
    .replace(/>\s+</g, '><')
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchHtml(context) {
  const target = `${STORE}${pagePath}`;
  const res = await safeRequest(context.request, 'get', target);
  return res.text();
}

async function measure(browser, context) {
  const out = {};
  for (const width of WIDTHS) {
    const page = await context.newPage();
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`${STORE}${pagePath}`, { waitUntil: 'load' });
    await page.evaluate(() => document.querySelectorAll('newsletter-popup').forEach((n) => n.remove()));
    await page.waitForTimeout(600);
    out[width] = await page.evaluate(() => {
      const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { x: +b.x.toFixed(2), y: +b.y.toFixed(2), w: +b.width.toFixed(2), h: +b.height.toFixed(2) }; };
      const c = (el) => { if (!el) return null; const s = getComputedStyle(el); return { display: s.display, color: s.color, fontSize: s.fontSize, backgroundColor: s.backgroundColor }; };
      const header = document.querySelector('site-header');
      const icons = [...header.querySelectorAll('.site-header__icons > *')];
      const items = {
        header: header, bar: header.querySelector('.site-header__bar'), menu: header.querySelector('.site-header__menu'),
        logo: header.querySelector('.site-header__logo'), icons: header.querySelector('.site-header__icons'), main: document.querySelector('main'),
      };
      const res = {};
      for (const [k, el] of Object.entries(items)) res[k] = { rect: r(el), css: c(el) };
      res.iconChildren = icons.map((el) => ({ cls: el.className, rect: r(el), css: c(el) }));
      return res;
    });
    await page.close();
  }
  return out;
}

function diffRects(a, b, path = '', acc = []) {
  if (typeof a === 'number' && typeof b === 'number') { if (Math.abs(a - b) > TOL) acc.push(`${path}: ${a} -> ${b}`); return acc; }
  if (a && typeof a === 'object' && b && typeof b === 'object') {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) diffRects(a[k], b[k], `${path}/${k}`, acc);
    return acc;
  }
  if (a !== b) acc.push(`${path}: ${JSON.stringify(a)} -> ${JSON.stringify(b)}`);
  return acc;
}

(async () => {
  const { browser, context } = await openPreview({ path: '/', noPopup: true, viewport: { width: 1440, height: 900 } });
  try {
    fs.mkdirSync(dir, { recursive: true });
    const htmlFile = nodePath.join(dir, 'baseline-site-header.html');
    const rectFile = nodePath.join(dir, 'baseline-rects.json');
    if (mode === 'save') {
      const html = sliceHeader(await fetchHtml(context));
      fs.writeFileSync(htmlFile, html);
      fs.writeFileSync(rectFile, JSON.stringify(await measure(browser, context), null, 1));
      console.log(`Đã ghi ${htmlFile} (${html.length} B) và ${rectFile}`);
    } else if (mode === 'html') {
      const base = normalize(fs.readFileSync(htmlFile, 'utf8'));
      const now = normalize(sliceHeader(await fetchHtml(context)));
      const rawNow = sliceHeader(await fetchHtml(context));
      const added = (rawNow.match(/site-header__bar--(desktop|mobile)-[a-z-]+/g) || []);
      let i = 0; while (i < base.length && base[i] === now[i]) i++;
      console.log(JSON.stringify({ baselineLen: base.length, nowLen: now.length, identical: base === now, modifiersAdded: added, firstDiffAt: base === now ? null : i, context: base === now ? null : { base: base.slice(Math.max(0, i - 80), i + 120), now: now.slice(Math.max(0, i - 80), i + 120) } }, null, 1));
      process.exit(base === now ? 0 : 1);
    } else {
      const base = JSON.parse(fs.readFileSync(rectFile, 'utf8'));
      const diffs = diffRects(base, await measure(browser, context));
      console.log(diffs.length ? diffs.join('\n') : 'Rect/computed khớp baseline (dung sai 0,5 px)');
      process.exit(diffs.length ? 1 : 0);
    }
  } finally { await browser.close(); }
})().catch((e) => { console.error(e.message); process.exit(1); });
