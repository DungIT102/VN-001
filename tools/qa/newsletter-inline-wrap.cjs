/**
 * newsletter-inline-wrap.cjs — FIX-70 A1: form nhận tin ở chân trang khi chữ phóng 200 %, trên trang thật.
 *
 * Chạy (gốc repo): STORE_PASSWORD=… QA_NO_POPUP=1 QA_BASE=http://127.0.0.1:9239 node tools/qa/newsletter-inline-wrap.cjs [chromium|firefox|webkit]
 * PASS từng ca: ô email rộng ít nhất 8rem hoặc trọn hàng; ô và nút cách nhau ≥ 8 px; nhãn không bị cắt; viền focus không bị phần tử kia đè.
 * Cuộn ngang của trang chỉ in ra (header có lỗi tràn riêng ở 375 và 320, chữ 200 %).
 * Thoát 0 đạt · 1 có FAIL · 2 không có form inline.
 */
const { openPreview, settle } = require('./preview.cjs');

const MIN_FIELD_REM = 8;
const MIN_GAP = 8;
const browserName = process.argv[2] || 'chromium';

const measure = (page) => page.evaluate(() => {
  const form = document.querySelector('.newsletter-form--inline');
  if (!form) return null;
  form.scrollIntoView({ block: 'center' });
  const field = form.querySelector('.newsletter-form__input');
  const button = form.querySelector('.newsletter-form__submit');
  const ring = (element) => {
    element.focus();
    const style = getComputedStyle(element);
    const reach = element.matches(':focus-visible') ? parseFloat(style.outlineWidth) + Math.max(0, parseFloat(style.outlineOffset)) : 0;
    const box = element.getBoundingClientRect();
    return { left: box.left - reach, right: box.right + reach, top: box.top - reach, bottom: box.bottom + reach, reach };
  };
  const box = (element) => element.getBoundingClientRect();
  const overlaps = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
  const f = box(field);
  const b = box(button);
  const label = document.createRange();
  label.selectNodeContents(button);
  const text = label.getBoundingClientRect();
  const fieldRing = ring(field);
  const buttonRing = ring(button);
  return {
    rem: parseFloat(getComputedStyle(document.documentElement).fontSize),
    row: Math.round(box(form).width),
    field: Math.round(f.width),
    button: Math.round(b.width),
    wrapped: b.top >= f.bottom,
    gap: Math.round((b.top >= f.bottom ? b.top - f.bottom : b.left - f.right) * 10) / 10,
    cut: text.width > b.width + 0.5 || text.height > b.height + 0.5,
    ring: fieldRing.reach,
    covered: overlaps(fieldRing, b) || overlaps(buttonRing, f),
    sideScroll: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  };
});

(async () => {
  let failed = 0;
  for (const width of [320, 375]) {
    for (const percent of [100, 200]) {
      const { browser, page } = await openPreview({ path: '/collections/all', browserName, viewport: { width, height: 800 }, noPopup: true });
      await page.addStyleTag({ content: `html { font-size: ${percent}% !important; }` });
      await settle(page);
      const result = await measure(page);
      if (!result) { console.log('Không có form inline ở chân trang'); process.exit(2); }
      const ok = (result.field >= MIN_FIELD_REM * result.rem || result.field >= result.row - 1) && result.gap >= MIN_GAP && !result.cut && !result.covered && result.ring > 0;
      if (!ok) failed += 1;
      console.log(ok ? 'PASS' : 'FAIL', browserName, width, `${percent}%`, JSON.stringify(result));
      await browser.close();
    }
  }
  console.log(`FAIL=${failed}`);
  process.exit(failed ? 1 : 0);
})();
