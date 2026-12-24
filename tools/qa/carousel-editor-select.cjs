/**
 * carousel-editor-select.cjs — FIX-52: chọn khối trong theme editor thì carousel nhảy tới đúng slide.
 * Editor bắn shopify:block:select vào thẻ mang block.id: thẻ bọc div.shopify-block (theme block) hoặc chính slide (block trong section).
 * Chạy từ gốc repo: STORE_PASSWORD=... node tools/qa/carousel-editor-select.cjs [path] [chromium|firefox|webkit] [--asset=<carousel-slider.js khác>]
 * Mã thoát: 0 đạt, 1 trượt, 2 lỗi môi trường (gồm không có carousel nào có thẻ bọc: ca chính chưa được thử).
 */
const fs = require('fs');
const { openPreview } = require('./preview.cjs');

const args = process.argv.slice(2);
const asset = args.find((arg) => arg.startsWith('--asset='))?.slice('--asset='.length);
const [path = '/', browserName = 'chromium'] = args.filter((arg) => !arg.startsWith('--'));

const selectInEditor = () => Array.from(document.querySelectorAll('carousel-slider'), (carousel) => {
  if (carousel.slides.length < 2) return null;
  const fire = (target) => {
    target.dispatchEvent(new CustomEvent('shopify:block:select', { bubbles: true }));
    return carousel.index;
  };
  const wrapped = [];
  const nested = [];
  const itself = [];
  carousel.slides.forEach((slide, index) => {
    const wrapper = slide.closest('.shopify-block');
    if (wrapper && carousel.contains(wrapper)) wrapped.push([index, fire(wrapper)]);
  });
  carousel.slides.forEach((slide, index) => itself.push([index, fire(slide)]));
  carousel.slides.forEach((slide, index) => {
    const child = slide.querySelector('.shopify-block, a, p, img');
    if (child) nested.push([index, fire(child)]);
  });
  const before = carousel.index;
  const outside = [before, fire(document.body)];
  return { name: carousel.className, wrapped, itself, nested, outside: [outside] };
}).filter(Boolean);

(async () => {
  const { browser, page } = await openPreview({ path, browserName, viewport: { width: 1440, height: 900 } });
  try {
    if (asset) {
      await page.route(/\/assets\/carousel-slider\.js/, (route) => route.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(asset, 'utf8') }));
      await page.reload({ waitUntil: 'load' });
    }
    await page.waitForFunction(() => document.querySelector('carousel-slider')?.slides);
    const carousels = await page.evaluate(selectInEditor);
    let failed = 0;
    for (const { name, ...cases } of carousels) {
      for (const [label, pairs] of Object.entries(cases)) {
        if (!pairs.length) continue;
        const isOk = pairs.every(([wanted, got]) => wanted === got);
        if (!isOk) failed += 1;
        console.log(isOk ? 'PASS' : 'FAIL', name, label, JSON.stringify(pairs));
      }
    }
    if (!carousels.some(({ wrapped }) => wrapped.length)) {
      console.log('CHUA KIEM: khong co carousel nao co the boc div.shopify-block');
      process.exitCode = 2;
    } else process.exitCode = failed ? 1 : 0;
  } finally {
    await browser.close();
  }
})().catch((error) => { console.error(error); process.exitCode = 2; });
