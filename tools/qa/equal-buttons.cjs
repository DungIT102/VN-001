/**
 * equal-buttons.cjs — FIX-64 AC B3, B4, B5: nhóm nút của khối header-button trong slide, và nút của countdown.
 *
 * Fixture: templates/index.qa-equal-buttons.json (không commit; two, three_md, three_lg, five, long_equal, long_free, icons, icon_label = 2 slide, điều khiển Right).
 * Chạy (gốc repo): STORE_PASSWORD=… QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 QA_BASE=http://127.0.0.1:9239 \
 *   node tools/qa/equal-buttons.cjs [chromium|firefox|webkit] [thư mục ảnh]
 * WebKit: QA_BASE=https://127.0.0.1:9242.
 * HEIGHT=600: chiều cao cửa sổ (mặc định 900). WIDTHS=1440,667: bề rộng khác. right_*, bottom_* = 3 slide (FIX-68).
 * Đo ở 320, 375, 768 × chữ 100, 200 %: số hàng, bề rộng, số dòng nhãn, chữ bị cắt, nút ra ngoài slide, nội dung slide bị khung cắt.
 * Thoát 0 đạt · 1 có FAIL · 2 lỗi môi trường.
 */
const path = require('path');
const { openPreview, settle } = require('./preview.cjs');

const [browserName = 'chromium', shots] = process.argv.slice(2);
const GROUPS = ['two', 'three_md', 'three_lg', 'five', 'long_equal', 'long_free', 'icons', 'icon_label', 'right_one', 'right_three', 'right_five', 'bottom_three', 'bottom_five', 'bottom_long'];
const HEIGHT = Number(process.env.HEIGHT || 900);
const WIDTHS = (process.env.WIDTHS || '320,375,768').split(',').map(Number);
const ONE_ROW = ['two', 'three_md', 'three_lg'];
// OLD_CSS=1: the rules before FIX-64, to tell a new clipped slide from an old one
const OLD_CSS = '.button.button{height:var(--stf-bh);min-height:0;padding:0 var(--stf-button-pad);overflow-wrap:normal}.button .button__label{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.button.button--icon-only{padding:0}.header-buttons.header-buttons--auto-width > .button{flex:1 0 0;padding:0 var(--stf-button-pad)}';
let failures = 0;
const report = (ok, name, data) => {
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${browserName} ${name} ${JSON.stringify(data)}`);
};

function readGroup(id) {
  const round = (value) => Math.round(value * 10) / 10;
  const section = [...document.querySelectorAll('.shopify-section')].find((element) => element.id.endsWith(`__${id}`));
  const group = section && section.querySelector('.header-buttons');
  if (!group) return null;
  const clip = group.closest('.slide').getBoundingClientRect();
  const content = group.closest('.slide__content') || group.parentElement;
  const parts = [...content.querySelectorAll('h1,h2,h3,p,.button')].map((element) => element.getBoundingClientRect()).filter((box) => box.height);
  const buttons = [...group.querySelectorAll('.button')].map((button) => {
    const box = button.getBoundingClientRect();
    const label = button.querySelector('.button__label');
    const range = document.createRange();
    if (label) range.selectNodeContents(label);
    const text = label && range.getBoundingClientRect();
    return {
      w: round(box.width), h: round(box.height), top: Math.round(box.top),
      lines: label ? Math.round(text.height / parseFloat(getComputedStyle(label).lineHeight)) : 0,
      cut: !!label && (text.left < box.left - 1 || text.right > box.right + 1 || text.top < box.top - 1 || text.bottom > box.bottom + 1),
      out: box.left < clip.left - 1 || box.right > clip.right + 1,
    };
  });
  return {
    buttons,
    rows: new Set(buttons.map((button) => button.top)).size,
    // px của nội dung nằm ngoài khung slide (overflow hidden)
    clipped: round(Math.max(0, clip.top - Math.min(...parts.map((box) => box.top)), Math.max(...parts.map((box) => box.bottom)) - clip.bottom)),
    slide: `${round(clip.width)}x${round(clip.height)}`,
  };
}

(async () => {
  for (const width of WIDTHS) {
    // Phone widths need isMobile, or the scrollbar takes 15px of the slide
    const { browser, page } = await openPreview({ path: '/?view=qa-equal-buttons', browserName, noPopup: true, viewport: { width, height: HEIGHT }, ...(width < 768 && browserName !== 'firefox' ? { contextOptions: { isMobile: true, hasTouch: true } } : {}) });
    for (const zoom of [100, 200]) {
      await page.goto(`${process.env.QA_BASE}/?view=qa-equal-buttons`, { waitUntil: 'load' });
      if (process.env.OLD_CSS) await page.addStyleTag({ content: OLD_CSS });
      if (zoom === 200) await page.addStyleTag({ content: 'html{font-size:200% !important}' });
      await settle(page).catch(() => {});
      await page.waitForTimeout(400);
      for (const id of GROUPS) {
        const data = await page.evaluate(readGroup, id);
        const name = `${width} ${zoom}% ${id}`;
        if (!data || !data.buttons.length) { report(false, name, 'không thấy nhóm nút'); continue; }
        const widths = data.buttons.map((button) => button.w);
        let ok = !data.buttons.some((button) => button.cut || button.out);
        if (zoom === 100 && ONE_ROW.includes(id)) ok = ok && data.rows === 1 && Math.max(...widths) - Math.min(...widths) <= 0.5 && data.buttons.every((button) => button.lines === 1);
        if (id === 'icons') ok = ok && data.buttons.every((button) => Math.abs(button.w - button.h) <= 0.5);
        report(ok, name, { rows: data.rows, w: widths, h: data.buttons.map((button) => button.h), lines: data.buttons.map((button) => button.lines), clipped: data.clipped, slide: data.slide });
        if (data.clipped > 1) report(false, `${name} SLIDE CẮT NỘI DUNG`, data.clipped);
      }
      if (shots) await page.screenshot({ path: path.join(shots, `equal-${browserName}-${width}-${zoom}.png`), fullPage: true });
    }
    await browser.close();
  }
  const { browser, page } = await openPreview({ path: '/?view=qa-countdown-timer', browserName, noPopup: true, viewport: { width: 320, height: 900 } });
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`${process.env.QA_BASE}/?view=qa-countdown-timer`, { waitUntil: 'load' });
    const rows = await page.evaluate(() => [...document.querySelectorAll('.countdown-timer__button')].filter((element) => element.checkVisibility()).map((element) => ({
      kind: element.className.replace(/countdown-timer__button/, '').trim(), min: getComputedStyle(element).minHeight, h: Math.round(element.getBoundingClientRect().height * 10) / 10,
      out: element.getBoundingClientRect().right > document.documentElement.clientWidth + 1,
    })));
    for (const row of rows) report(!row.out && (/underline/.test(row.kind) || row.h >= 24), `${width} countdown`, row);
    if (!rows.length) report(false, `${width} countdown`, 'không thấy nút');
  }
  await browser.close();
  console.log(`FAIL=${failures}`);
  process.exit(failures ? 1 : 0);
})().catch((error) => { console.error(error.message); process.exit(2); });
