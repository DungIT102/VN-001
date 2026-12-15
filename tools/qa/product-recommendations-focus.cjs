/**
 * product-recommendations-focus.cjs — PRD-17d T03-04 AC-T03-04-A1 (focus không đổi, 0 live region mới, Tab theo DOM).
 * Chạy từ tools/:
 *   QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/product-recommendations-focus.cjs <outDir>
 * Mỗi viewport (1440, 375): focus phần tử focus được cuối trong .main-product, cuộn bằng wheel tới khi chèn,
 * so activeElement + đếm live region trước/sau, rồi Tab liên tiếp tới khi vào section gợi ý. Kết quả: <outDir>/focus-result.json
 */
const fs = require('fs');
const path = require('path');
const { openPreview, settle, safeGoto, STORE } = require('./preview.cjs');

const FIXTURE = '/products/qa-three-options?view=qa-product-recommendations';
const ROOT = '[data-product-recommendations]';
const [outDir = '.'] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });

const FOCUSABLE = 'a[href],button,input,select,textarea,summary,[tabindex],[contenteditable="true"]';
const describe = `(el) => el ? { tag: el.tagName.toLowerCase(), cls: el.className && el.className.toString().slice(0, 80), id: el.id, text: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 40), inRec: !!el.closest('${ROOT}') , inMain: !!el.closest('.main-product') } : null`;

(async () => {
  const out = {};
  for (const [name, vp] of [['1440', { width: 1440, height: 900 }], ['375', { width: 375, height: 812 }]]) {
    const { browser, page } = await openPreview({ path: FIXTURE, viewport: vp, contextOptions: vp.width < 500 ? { isMobile: true, hasTouch: false } : {} });
    const r = {};
    await safeGoto(page, STORE + FIXTURE, { waitUntil: 'load' });
    await settle(page);
    // phần tử focus được cuối trong .main-product (thứ tự DOM, hiển thị, không disabled)
    r.lastFocusable = await page.evaluate(({ sel, desc }) => {
      const d = eval(desc);
      const main = document.querySelector('.main-product');
      if (!main) return null;
      const list = [...main.querySelectorAll(sel)].filter((e) => !e.disabled && e.tabIndex >= 0 && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
      const last = list[list.length - 1];
      if (!last) return null;
      last.setAttribute('data-qa-last', '1');
      last.focus({ preventScroll: true });
      return { count: list.length, el: d(last) };
    }, { sel: FOCUSABLE, desc: describe });
    const live = () => page.evaluate((sel) => ({
      all: document.querySelectorAll('[aria-live],[role=status],[role=alert]').length,
      inRec: document.querySelectorAll(`${sel} [aria-live],${sel} [role=status],${sel} [role=alert]`).length,
      posTab: document.querySelectorAll('[tabindex]:not([tabindex="0"]):not([tabindex="-1"])').length,
    }), ROOT);
    r.before = { active: await page.evaluate(`(${describe})(document.activeElement)`), live: await live(), hidden: await page.evaluate((s) => [...document.querySelectorAll(s)].map((x) => x.hidden), ROOT) };
    await page.mouse.move(200, 300);
    for (let i = 0; i < 60; i++) {
      const done = await page.evaluate(() => Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight - 2);
      const shown = await page.evaluate((s) => [...document.querySelectorAll(s)].every((x) => !x.hidden && x.querySelector('li')), ROOT);
      if (shown || done) break;
      await page.mouse.wheel(0, 600);
      await page.waitForTimeout(150);
    }
    await page.waitForFunction((s) => [...document.querySelectorAll(s)].every((x) => !x.hidden && x.querySelector('li')), ROOT, { timeout: 8000 }).catch(() => {});
    await settle(page);
    r.after = { active: await page.evaluate(`(${describe})(document.activeElement)`), activeIsSame: await page.evaluate(() => document.activeElement === document.querySelector('[data-qa-last]')), live: await live(), hidden: await page.evaluate((s) => [...document.querySelectorAll(s)].map((x) => x.hidden), ROOT) };
    // Tab liên tiếp
    const seq = [];
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Tab');
      const d = await page.evaluate(`(${describe})(document.activeElement)`);
      const idx = await page.evaluate((s) => {
        const e = document.activeElement; const root = e && e.closest(s);
        if (!root) return null;
        const li = e.closest('li'); const lis = [...root.querySelectorAll('li')];
        return { rootId: root.id, liIndex: lis.indexOf(li) };
      }, ROOT);
      seq.push({ ...d, idx });
      if (d && d.inRec) break;
    }
    r.tabSeq = seq;
    const first = seq[seq.length - 1];
    r.firstInRecIsFirstCard = !!(first && first.idx && first.idx.liIndex === 0);
    r.firstRecRoot = first && first.idx && first.idx.rootId;
    // phần tử focus được đầu tiên của thẻ đầu instance đầu theo DOM
    r.expectedFirst = await page.evaluate(({ sel, f, desc }) => {
      const d = eval(desc);
      const root = document.querySelector(sel);
      const li = root.querySelector('li');
      const e = [...li.querySelectorAll(f)].find((x) => !x.disabled && x.tabIndex >= 0 && x.getClientRects().length);
      return { rootId: root.id, el: d(e) };
    }, { sel: ROOT, f: FOCUSABLE, desc: describe });
    r.domOrder = await page.evaluate(() => {
      const m = document.querySelector('.main-product'); const rec = document.querySelector('[data-product-recommendations]');
      return !!(m.compareDocumentPosition(rec) & Node.DOCUMENT_POSITION_FOLLOWING);
    });
    // giữa .main-product và rec: phần tử focus được thuộc section khác
    r.between = await page.evaluate(({ sel, f }) => {
      const m = document.querySelector('.main-product'); const rec = document.querySelector(sel);
      return [...document.querySelectorAll(f)].filter((e) => !e.disabled && e.tabIndex >= 0 && e.getClientRects().length
        && (m.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING) && !m.contains(e)
        && (rec.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_PRECEDING) && !rec.contains(e))
        .map((e) => ({ tag: e.tagName.toLowerCase(), cls: String(e.className).slice(0, 60), sec: (e.closest('.shopify-section') || {}).id }));
    }, { sel: ROOT, f: FOCUSABLE });
    await page.screenshot({ path: path.join(outDir, `focus-${name}.png`) });
    out[name] = r;
    await browser.close();
  }
  fs.writeFileSync(path.join(outDir, 'focus-result.json'), JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
