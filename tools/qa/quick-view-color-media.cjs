/**
 * quick-view-color-media.cjs - PRD-19a T03b-N2: mở quick view từ thẻ, đổi màu, bộ ảnh theo màu.
 * Chạy (từ tools/): QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/quick-view-color-media.cjs [chromium|firefox] [handle=strappy-back-midi-dress]
 * Tập mong đợi tính độc lập từ /products/<handle>.js (alt hoặc tên file chứa tên màu, theo từ; tối đa 8). Thoát 0/1/2.
 */
const { openPreview, settle } = require('./preview.cjs');
const [, , browserName = 'chromium', handle = 'strappy-back-midi-dress'] = process.argv;
const DIALOG = 'dialog[open]';

const readExpected = async (h) => {
  const product = await (await fetch('/products/' + h + '.js')).json();
  const words = (text) => '-' + (text || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-';
  const fileOf = (m) => m.src.split('?')[0].split('/').pop();
  const images = product.media.filter((m) => m.media_type === 'image');
  const position = product.options.findIndex((o) => /colou?r/i.test(o.name));
  return product.options[position].values.map((color) => {
    const hit = images.filter((m) => (words(m.alt) + words(fileOf(m))).includes(words(color)));
    return (hit.length ? hit : images).slice(0, 8).map(fileOf);
  });
};

const readDialog = (selector) => {
  const dialog = document.querySelector(selector);
  const focused = document.activeElement;
  return {
    files: [...dialog.querySelectorAll('.quick-view__image')].map((i) => i.getAttribute('src').split('?')[0].split('/').pop()),
    label: dialog.querySelector('.carousel__slide')?.getAttribute('aria-label'),
    focusOnColor: focused.type === 'radio' && focused.checked && dialog.contains(focused)
  };
};

(async () => {
  let failures = 0;
  const { browser, page } = await openPreview({ path: '/collections/all?sort_by=title-descending', browserName, viewport: { width: 1440, height: 900 }, noPopup: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const check = (name, ok, got, want) => { if (!ok) failures++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} | đo: ${JSON.stringify(got)} | ngưỡng: ${want}`); };
  try {
    const link = page.locator(`a[data-quick-view][href*="/products/${handle}"]`).first();
    if (!(await link.count())) throw new Error('ENV: không thấy thẻ có quick view cho ' + handle);
    const expected = await page.evaluate(readExpected, handle);
    await link.scrollIntoViewIfNeeded();
    await link.click({ force: true });
    await page.locator(`${DIALOG} .quick-view__image`).first().waitFor({ state: 'visible', timeout: 15000 });
    await settle(page, DIALOG);
    const opened = await page.evaluate(readDialog, DIALOG);
    check('mở: ảnh của màu 1', opened.files.join() === expected[0].join(), opened.files.length, expected[0].length + ' ảnh đúng tập');
    for (const color of [2, 0]) {
      await page.locator(`${DIALOG} fieldset`).first().locator('label').nth(color).click();
      await page.waitForFunction(([selector, first]) => {
        const image = document.querySelector(selector + ' .quick-view__image');
        return image && image.getAttribute('src').includes(first) && !document.querySelector(selector + ' [aria-busy="true"]');
      }, [DIALOG, expected[color][0]], { timeout: 15000 }).catch(() => {});
      await settle(page, DIALOG);
      const now = await page.evaluate(readDialog, DIALOG);
      check(`màu ${color + 1}: tập ảnh`, now.files.join() === expected[color].join(), { số: now.files.length, nhãn: now.label }, expected[color].length + ' ảnh đúng tập');
      check(`màu ${color + 1}: focus ở ô màu`, now.focusOnColor, now.focusOnColor, 'true');
    }
    check('0 lỗi trang', errors.length === 0, errors.slice(0, 3), '0');
  } finally { await browser.close(); }
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error('LỖI MÔI TRƯỜNG', e.message); process.exit(2); });
