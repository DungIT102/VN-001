/**
 * quick-view-t05-reflow.cjs — PRD-14 AC-T05-A1: chuoi dai 1,5x trong dialog quick view o 320 (WCAG 1.4.10): 0 cuon ngang, nut khong cat.
 * Chay tu tools/: STORE_PASSWORD=... QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/quick-view-t05-reflow.cjs <outDir> [width=320]
 */
const fs = require('fs');
const path = require('path');
const { openPreview, settle } = require('./preview.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const [, , outDir, widthArg = '320'] = process.argv;
const W = +widthArg;
fs.mkdirSync(outDir, { recursive: true });
const DLG = '[data-quick-view-root] dialog';
const BTN = '.product-card__button--options[data-quick-view]';
const PATH = '/collections/all?view=qa-quick-view&page=2';
const hide = '#shopify-pc__banner,#NewsletterPopup,#preview-bar-iframe,#PBarNextFrameWrapper{display:none!important}';

const measure = (page) => page.evaluate(({ dlg, W }) => {
  const d = document.querySelector(dlg);
  const docSW = document.documentElement.scrollWidth;
  const overflowing = [];
  d.querySelectorAll('*').forEach((e) => {
    if (e.closest('#quick-view-carousel-track')) return;
    if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0) {
      const ox = getComputedStyle(e).overflowX;
      overflowing.push({ el: (e.tagName + '.' + String(e.className).slice(0, 50)), sw: e.scrollWidth, cw: e.clientWidth, overflowX: ox });
    }
  });
  const dr = d.getBoundingClientRect();
  const ctrls = Array.from(d.querySelectorAll('button, a')).filter((e) => e.getClientRects().length).map((e) => {
    const r = e.getBoundingClientRect(); const cs = getComputedStyle(e);
    const range = document.createRange(); range.selectNodeContents(e); const tr = range.getBoundingClientRect();
    const textOut = tr.width > 0 && (tr.right > r.right + 1 || tr.left < r.left - 1 || tr.bottom > r.bottom + 1 || tr.top < r.top - 1);
    return { el: e.tagName + '.' + String(e.className).slice(0, 40), text: e.textContent.trim().replace(/\s+/g, ' ').slice(0, 40), w: Math.round(r.width), h: Math.round(r.height), left: Math.round(r.left), right: Math.round(r.right), sw: e.scrollWidth, cw: e.clientWidth, textOverflow: cs.textOverflow, inViewport: r.left >= -0.5 && r.right <= W + 0.5, textOut, ok: e.scrollWidth <= e.clientWidth + 1 && cs.textOverflow !== 'ellipsis' && r.left >= -0.5 && r.right <= W + 0.5 && !textOut };
  });
  return { docSW, bodySW: document.body.scrollWidth, dlg: { left: Math.round(dr.left), right: Math.round(dr.right), sw: d.scrollWidth, cw: d.clientWidth }, overflowing, ctrls };
}, { dlg: DLG, W });

(async () => {
  const out = { width: W, at: new Date().toString() };
  const s = await openPreview({ path: PATH, browserName: 'chromium', viewport: { width: W, height: 640 }, contextOptions: { isMobile: true, hasTouch: false } });
  const { page } = s;
  try {
    await page.addStyleTag({ content: hide }); await sleep(1200);
    const loc = page.locator(BTN).nth(0);
    await loc.evaluate((e) => e.closest('.product-card').scrollIntoView({ block: 'center' })); await sleep(300);
    const b = await loc.boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
    await page.waitForSelector(DLG + '[open]', { timeout: 10000 });
    await page.waitForFunction((d) => (document.querySelector(d + ' [data-quick-view-content]') || {}).textContent?.trim().length > 20, DLG, { timeout: 10000 });
    await settle(page, DLG); await sleep(400);
    out.before = await measure(page);
    await page.screenshot({ path: path.join(outDir, `qv-before-${W}.png`) });
    out.changed = await page.evaluate((dlg) => {
      const d = document.querySelector(dlg); let n = 0;
      const w = document.createTreeWalker(d, NodeFilter.SHOW_TEXT);
      const nodes = []; while (w.nextNode()) nodes.push(w.currentNode);
      nodes.forEach((t) => {
        const p = t.parentElement; if (!p || /^(SCRIPT|STYLE|TEMPLATE)$/.test(p.tagName)) return;
        const s = t.nodeValue; if (!s.trim()) return;
        const extra = s.trim().repeat(1).slice(0, Math.ceil(s.trim().length / 2));
        t.nodeValue = s.replace(s.trim(), s.trim() + ' ' + extra); n++;
      });
      const st = d.querySelector('[data-quick-view-status]');
      if (st) { st.setAttribute('data-state', 'error'); const base = 'Sorry, something went wrong. Please try again.'; st.textContent = base + ' ' + base.slice(0, Math.ceil(base.length / 2)); }
      return { textNodes: n, status: !!st };
    }, DLG);
    await sleep(300); await settle(page, DLG);
    out.after = await measure(page);
    await page.screenshot({ path: path.join(outDir, `qv-after-${W}.png`) });
    await page.locator(DLG).screenshot({ path: path.join(outDir, `qv-after-dialog-${W}.png`) }).catch(() => {});
    out.verdict = { docNoHScroll: out.after.docSW <= W, badControls: out.after.ctrls.filter((c) => !c.ok), overflowing: out.after.overflowing };
  } catch (e) { out.error = String(e); }
  fs.writeFileSync(path.join(outDir, `t05-reflow-${W}.json`), JSON.stringify(out, null, 1));
  console.log(JSON.stringify({ verdict: out.verdict, error: out.error, docSW: out.after && out.after.docSW, before: out.before && { docSW: out.before.docSW }, ctrls: out.after && out.after.ctrls.map((c) => `${c.text}|${c.w}x${c.h}|sw${c.sw}/cw${c.cw}|ok=${c.ok}`), changed: out.changed }, null, 1));
  await s.browser.close().catch(() => {});
})();
