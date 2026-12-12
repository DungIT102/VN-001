/**
 * carousel-controls-rects.cjs - FIX-17: rect .carousel / .carousel__controls / .carousel__button / .carousel__dot,
 * scrollWidth/clientWidth (document, dialog, .overlay-dialog__body), thứ tự Tab qua .carousel__*, ảnh vùng carousel.
 *
 * Chạy từ tools/:
 *   STORE_PASSWORD=... QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/carousel-controls-rects.cjs <out.json> [outDir]
 *     -> chạy ma trận mặc định 10 ô (quick view x3, slideshow-6 x3, slideshow x2, announcement-bar x2), ghi <out.json> + ảnh <outDir>/<tag>.png
 *   ... node qa/carousel-controls-rects.cjs <out.json> <outDir> --url "/?view=qa-slideshow" --vw 375 --vh 812 [--root "<selector gốc>"] [--qv <product-handle>] [--tag <tên>]
 *     -> chạy MỘT ô (url, viewport, selector gốc mặc định body; --qv mở quick view của handle rồi dùng dialog làm gốc)
 */
const fs = require('fs');
const path = require('path');
const { openPreview, settle } = require('./preview.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const QV_PATH = '/collections/all?view=qa-quick-view&page=3';
const QV_HANDLE = 'short-sequinned-strappy-dress';
const DLG = '[data-quick-view-root] dialog[open]';

const MATRIX = [
  ...[[1440, 900], [375, 812], [320, 640]].map(([w, h]) => ({ tag: `qv-${w}`, url: QV_PATH, vw: w, vh: h, qv: QV_HANDLE })),
  ...[[1440, 900], [375, 812], [320, 640]].map(([w, h]) => ({ tag: `slideshow6-${w}`, url: '/?view=qa-slideshow-6', vw: w, vh: h })),
  ...[[1440, 900], [375, 812]].map(([w, h]) => ({ tag: `slideshow-${w}`, url: '/?view=qa-slideshow', vw: w, vh: h })),
  ...[[1440, 900], [375, 812]].map(([w, h]) => ({ tag: `annbar-${w}`, url: '/?view=qa-announcement-bar', vw: w, vh: h })),
];

const measure = (rootSel) => {
  const root = document.querySelector(rootSel) || document.body;
  const rc = (e) => { const b = e.getBoundingClientRect(); const f = (n) => Math.round(n * 100) / 100; return { x: f(b.x), y: f(b.y), width: f(b.width), height: f(b.height), right: f(b.right) }; };
  const label = (e) => (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 40);
  const carousels = [...root.querySelectorAll('.carousel')].map((c, i) => ({
    i, cls: String(c.className).slice(0, 60), frame: rc(c), scrollWidth: c.scrollWidth, clientWidth: c.clientWidth,
    controls: [...c.querySelectorAll('.carousel__controls')].map((e) => ({ cls: String(e.className).slice(0, 50), ...rc(e), sw: e.scrollWidth, cw: e.clientWidth })),
    buttons: [...c.querySelectorAll('.carousel__button')].map((e) => ({ label: label(e), ...rc(e) })),
    dots: [...c.querySelectorAll('.carousel__dot')].map((e) => ({ label: label(e), ...rc(e) })),
  }));
  const sc = (e) => e ? { scrollWidth: e.scrollWidth, clientWidth: e.clientWidth, over: e.scrollWidth > e.clientWidth } : null;
  const dlg = root.matches && root.matches('dialog') ? root : null;
  return {
    vw: innerWidth, carousels,
    scroll: { document: sc(document.documentElement), dialog: sc(dlg), dialogBody: sc(dlg && dlg.querySelector('.overlay-dialog__body')) },
  };
};

async function runCell(cell, outDir) {
  const { browser, page } = await openPreview({ path: cell.url, viewport: { width: cell.vw, height: cell.vh } });
  const res = { tag: cell.tag, url: cell.url, viewport: `${cell.vw}x${cell.vh}` };
  try {
    await page.evaluate(() => document.querySelectorAll('newsletter-popup, [data-cookie-banner],[class*=cookie],#shopify-pc__banner').forEach((e) => e.remove()));
    let rootSel = cell.root || 'body';
    if (cell.qv) {
      await page.locator('a[data-quick-view][href*="/products/' + cell.qv + '"]').first().click({ force: true });
      await page.locator(DLG).waitFor({ state: 'visible', timeout: 15000 });
      await page.locator(DLG + ' .carousel').first().waitFor({ timeout: 10000 });
      rootSel = DLG;
    }
    await settle(page, rootSel); await sleep(700);
    const first = page.locator(rootSel + ' .carousel').first();
    await first.scrollIntoViewIfNeeded().catch(() => {});
    await settle(page, rootSel);
    Object.assign(res, await page.evaluate(measure, rootSel));
    // Tab: chèn mốc focus trước carousel đầu tiên, Tab tối đa 40 lần, ghi mọi phần tử .carousel__* theo thứ tự
    await page.evaluate((sel) => {
      const c = document.querySelector(sel + ' .carousel'); const m = document.createElement('span');
      m.id = 'qa-tab-start'; m.tabIndex = -1; c.parentNode.insertBefore(m, c); m.focus();
    }, rootSel);
    const order = [];
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Tab');
      const d = await page.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return null; const k = [...e.classList].find((c) => c.startsWith('carousel__')); return { cls: k || null, label: (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 40), tag: e.tagName }; });
      if (d && d.cls) order.push(d.cls + ':' + d.label);
      if (d && !d.cls && order.length && i > 2) { /* rời nhóm carousel */ }
    }
    res.tabOrder = order;
    await page.evaluate(() => document.getElementById('qa-tab-start')?.remove());
    fs.mkdirSync(outDir, { recursive: true });
    const shot = path.join(outDir, `baseline-${cell.tag}.png`);
    const target = cell.qv ? page.locator(rootSel) : first;
    await target.screenshot({ path: shot }).catch(async () => { await page.screenshot({ path: shot }); });
    res.shot = shot;
  } catch (e) { res.error = String((e && e.message) || e); }
  finally { await browser.close(); }
  return res;
}

(async () => {
  const args = process.argv.slice(2);
  const pos = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--')));
  const flag = (n) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : undefined; };
  const out = pos[0]; const outDir = pos[1] || path.dirname(out);
  const cells = flag('url') ? [{ tag: flag('tag') || 'cell', url: flag('url'), vw: +flag('vw') || 1440, vh: +flag('vh') || 900, root: flag('root'), qv: flag('qv') }] : MATRIX;
  const results = [];
  for (const c of cells) { results.push(await runCell(c, outDir)); await sleep(1500); }
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify({ date: new Date().toISOString(), cells: results }, null, 1));
  for (const r of results) {
    const over = (r.carousels || []).flatMap((c) => c.controls.map((k) => k.right > c.frame.right + 0.5 ? `controls tràn ${Math.round((k.right - c.frame.right) * 10) / 10}px` : null)).filter(Boolean);
    console.log(r.tag, r.error ? 'ERR ' + r.error : '', JSON.stringify(r.scroll || {}), over.join(';'));
  }
})();
