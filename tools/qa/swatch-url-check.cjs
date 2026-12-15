/**
 * swatch-url-check.cjs — FIX-20: kiểm data-swatch-url của thẻ sản phẩm (snippets/product-card.liquid).
 * Chạy từ tools/:
 *   QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/swatch-url-check.cjs --url <đường dẫn trang> --scope <selector vùng> [--expect-query <tên tham số>] [--out <file.json>] [--vw 1440]
 * --expect-query rỗng/bỏ qua: URL phải khớp ^(/collections/<h>)?/products/<h>?variant=<số>$.
 * --expect-query pr_prod_strat: URL phải có đúng MỘT dấu "?", có variant=<số> và giữ tham số đó.
 * Đọc getAttribute('data-swatch-url') của mọi input[data-swatch-url] trong scope; trang cuộn dần để section nạp lười kịp nạp.
 * In JSON (url trang, số input, danh sách URL, số URL sai, verdict); mã thoát 1 khi FAIL, 2 khi không đọc được input nào (CHƯA KIỂM).
 */
const fs = require('fs');
const path = require('path');
const { openPreview, settle } = require('./preview.cjs');

function arg(name, def = '') {
  const i = process.argv.indexOf('--' + name);
  return i > -1 && process.argv[i + 1] !== undefined && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : def;
}
const pagePath = arg('url', '/');
const scope = arg('scope', 'body');
const expectQuery = arg('expect-query', '');
const vw = Number(arg('vw', '1440'));
const outFile = arg('out', '');

function isBad(u) {
  if (u === null) return 'thiếu giá trị';
  if ((u.match(/\?/g) || []).length !== 1) return 'số dấu "?" khác 1';
  if (!/[?&]variant=\d+(&|$)/.test(u)) return 'thiếu variant=<số>';
  if (expectQuery) return new RegExp('[?&]' + expectQuery + '=').test(u) ? '' : `mất tham số ${expectQuery}`;
  return /^(\/collections\/[^/?]+)?\/products\/[^?]+\?variant=\d+$/.test(u) ? '' : 'không khớp mẫu /products/<h>?variant=<số>';
}

(async () => {
  const { browser, page } = await openPreview({ path: pagePath, viewport: { width: vw, height: 900 } });
  try {
    await page.mouse.move(200, 300);
    const sel = `${scope} input[data-swatch-url]`;
    for (let i = 0; i < 60; i++) {
      if (await page.locator(sel).count()) break;
      const atEnd = await page.evaluate(() => Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight - 2);
      if (atEnd) { await page.waitForTimeout(250); if (i > 40) break; continue; }
      await page.mouse.wheel(0, 600);
      await page.waitForTimeout(150);
    }
    await settle(page);
    const urls = await page.locator(sel).evaluateAll((els) => els.map((e) => e.getAttribute('data-swatch-url')));
    const wrong = urls.map((u) => ({ u, why: isBad(u) })).filter((x) => x.why);
    const result = {
      pageUrl: page.url(), scope, expectQuery, inputs: urls.length, urls,
      wrongCount: wrong.length, wrong,
      verdict: urls.length === 0 ? 'CHƯA KIỂM (0 input)' : wrong.length ? 'FAIL' : 'PASS',
    };
    const text = JSON.stringify(result, null, 2);
    if (outFile) { fs.mkdirSync(path.dirname(path.resolve(outFile)), { recursive: true }); fs.writeFileSync(outFile, text); }
    console.log(text);
    process.exitCode = urls.length === 0 ? 2 : wrong.length ? 1 : 0;
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e && e.message ? e.message : e); process.exit(3); });
