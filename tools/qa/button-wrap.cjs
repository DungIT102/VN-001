/**
 * button-wrap.cjs — FIX-64: mọi nút .button (snippets/button.liquid) trên các trang chính, trước và sau khi cho nhãn xuống dòng.
 *
 * Chạy (gốc repo): STORE_PASSWORD=… QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 QA_BASE=http://127.0.0.1:9239 \
 *   node tools/qa/button-wrap.cjs capture <tên> [chromium|firefox|webkit]   đo rồi ghi tools/qa/.state/button-wrap/<tên>.json
 *   node tools/qa/button-wrap.cjs diff <trước> <sau>                        so kích thước ở chữ 100 % (dung sai 0,5 px), không cần mạng
 *   node tools/qa/button-wrap.cjs cut <tên>                                 liệt kê nút có chữ bị cắt hoặc tràn khỏi nút (100 % và 200 %)
 * Dialog đang đóng được mở bằng showModal() để đo nút bên trong; giỏ được thêm 1 sản phẩm. Không gửi form, không thanh toán.
 * Thoát 0 đạt · 1 có khác hoặc có nút bị cắt · 2 lỗi môi trường.
 */
const fs = require('fs');
const path = require('path');

const DIR = path.join(__dirname, '.state', 'button-wrap');
const PAGES = ['/', '/products/qa-action', '/products/qa-3d', '/collections/all', '/cart', '/search', '/pages/contact?view=contact', '/khong-co-trang', '/?view=qa-forms', '/?view=qa-banner', '/?view=qa-home-h3-gallery', '/?view=qa-home-h3-outfits'];
const WIDTHS = [320, 375, 768, 1440];
const TOLERANCE = 0.5;
const fileOf = (name) => path.join(DIR, `${name}.json`);
const load = (name) => JSON.parse(fs.readFileSync(fileOf(name), 'utf8'));

function readButtons() {
  const round = (value) => Math.round(value * 10) / 10;
  const seen = {};
  return [...document.querySelectorAll('.button')].filter((button) => button.checkVisibility() && button.getBoundingClientRect().width).map((button) => {
    const section = button.closest('.shopify-section');
    const place = `${section ? section.id.replace(/^shopify-section-/, '').replace(/template--\d+__|sections--\d+__/, '') : 'body'}|${button.className}`;
    seen[place] = (seen[place] || 0) + 1;
    const box = button.getBoundingClientRect();
    const label = button.querySelector('.button__label');
    const range = document.createRange();
    let text = null;
    if (label) {
      range.selectNodeContents(label);
      text = range.getBoundingClientRect();
    }
    const isCut = !!label && (label.scrollWidth > label.clientWidth + 1 || text.top < box.top - 1 || text.bottom > box.bottom + 1 || text.left < box.left - 1 || text.right > box.right + 1);
    return { key: `${place}#${seen[place]}`, label: label ? label.textContent.trim().slice(0, 40) : '', w: round(box.width), h: round(box.height), lines: label ? Math.round(text.height / parseFloat(getComputedStyle(label).lineHeight)) : 0, isCut, isOff: box.right > document.documentElement.clientWidth + 1 };
  });
}

async function capture(name, browserName) {
  const { openPreview, settle } = require('./preview.cjs');
  const { browser, page } = await openPreview({ path: '/cart.js', browserName, noPopup: true });
  await page.evaluate(async () => {
    const product = await (await fetch('/products/qa-action.js')).json();
    const variant = product.variants.find((item) => item.available);
    await fetch('/cart/add.js', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ items: [{ id: variant.id, quantity: 1 }] }) });
  });
  const result = {};
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    for (const target of PAGES) {
      await page.goto(process.env.QA_BASE + target, { waitUntil: 'load' });
      await settle(page).catch(() => {});
      const dialogs = await page.evaluate(() => [...document.querySelectorAll('dialog:not([open])')].map((dialog, index) => { dialog.dataset.qaDialog = index; return dialog.id || dialog.className; }));
      for (const zoom of [100, 200]) {
        if (zoom === 200) await page.addStyleTag({ content: 'html{font-size:200% !important}' });
        await page.waitForTimeout(150);
        result[`${width}|${target}|${zoom}`] = await page.evaluate(readButtons);
        for (let index = 0; index < dialogs.length; index++) {
          const opened = await page.evaluate((i) => { const dialog = document.querySelector(`[data-qa-dialog="${i}"]`); try { dialog.showModal(); return true; } catch { return false; } }, index);
          if (!opened) continue;
          await page.waitForTimeout(350);
          const inside = (await page.evaluate(readButtons)).filter((row) => !result[`${width}|${target}|${zoom}`].some((known) => known.key === row.key));
          if (inside.length) result[`${width}|${target}|${zoom}|dialog ${dialogs[index]}`] = inside;
          await page.evaluate((i) => document.querySelector(`[data-qa-dialog="${i}"]`).close(), index);
        }
      }
    }
  }
  await browser.close();
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(fileOf(name), JSON.stringify(result, null, 1));
  console.log(`XONG ${name}: ${Object.keys(result).length} lượt, ${Object.values(result).flat().length} nút`);
}

function diff(beforeName, afterName) {
  const before = load(beforeName);
  const after = load(afterName);
  let compared = 0;
  let changed = 0;
  for (const [view, rows] of Object.entries(before)) {
    if (view.split('|')[2] !== '100') continue;
    for (const row of rows) {
      const next = (after[view] || []).find((item) => item.key === row.key);
      compared++;
      if (next && Math.abs(next.w - row.w) <= TOLERANCE && Math.abs(next.h - row.h) <= TOLERANCE) continue;
      changed++;
      console.log(`KHÁC ${view} ${row.key.slice(0, 90)} "${row.label}" ${row.w}x${row.h}${row.isCut ? ' (đang bị cắt)' : ''} → ${next ? `${next.w}x${next.h}, ${next.lines} dòng` : 'không thấy'}`);
    }
  }
  console.log(`so ${compared} nút ở chữ 100 %, khác ${changed}`);
  return changed ? 1 : 0;
}

function cut(name) {
  // ngăn kéo còn đang trượt vào lúc đo nên không xét "lọt ra ngoài" trong dialog
  let count = 0;
  for (const [view, rows] of Object.entries(load(name))) {
    for (const row of rows.filter((item) => item.isCut || (item.isOff && !view.includes('|dialog ')))) {
      count++;
      console.log(`${row.isCut ? 'CẮT' : 'LỌT RA NGOÀI'} ${view} ${row.key.slice(0, 90)} "${row.label}" ${row.w}x${row.h}`);
    }
  }
  console.log(`nút bị cắt hoặc lọt ra ngoài màn hình: ${count}`);
  return count ? 1 : 0;
}

const [, , mode, first, second] = process.argv;
if (mode === 'diff') process.exit(diff(first, second));
else if (mode === 'cut') process.exit(cut(first));
else if (mode === 'capture' && first) capture(first, second || 'chromium').catch((error) => { console.error(error.message); process.exit(2); });
else { console.error('Dùng: button-wrap.cjs capture <tên> [trình duyệt] | diff <trước> <sau> | cut <tên>'); process.exit(2); }
