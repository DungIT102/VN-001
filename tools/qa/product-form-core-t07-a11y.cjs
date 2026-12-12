/**
 * product-form-core-t07-a11y.cjs - PRD-17r AC-T07-A1: axe (mọi mức) dialog quick view: nghỉ, Tab hết vòng, đổi biến thể, lỗi; reflow 320x256; vùng chạm.
 * Chạy từ tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/product-form-core-t07-a11y.cjs <out.json> [handle]
 */
const fs = require('fs');
const { openPreview, settle } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PATH = '/collections/all?view=qa-quick-view&page=3';
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const DLG = '[data-quick-view-root] dialog[open]';

async function openQV(page, H) {
  await page.evaluate(() => document.querySelectorAll('newsletter-popup, [data-cookie-banner],[class*=cookie],#shopify-pc__banner').forEach((e) => e.remove()));
  await page.locator('a[data-quick-view][href*="/products/' + H + '"]').first().click({ force: true });
  await page.locator(DLG).waitFor({ state: 'visible', timeout: 15000 });
  await page.locator('[data-quick-view-content] input[type=radio]').first().waitFor({ timeout: 10000 });
  await settle(page, '[data-quick-view-root]'); await sleep(600);
}
async function axe(page) {
  await page.evaluate(() => { const d = document.querySelector('[data-quick-view-root] dialog[open] [data-quick-view-content]'); if (d) d.scrollIntoView({ block: 'center' }); });
  await settle(page, '[data-quick-view-root]');
  const r = await new AxeBuilder({ page }).include(DLG).withTags(TAGS).analyze();
  return { n: r.violations.length, v: r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.slice(0, 4).map((n) => n.target.join(' ') + ' | ' + n.html.slice(0, 120)) })) };
}
const overflow = (page) => page.evaluate(() => {
  const dlg = document.querySelector('[data-quick-view-root] dialog[open]');
  const r = (e) => e ? { sw: e.scrollWidth, cw: e.clientWidth, ok: e.scrollWidth <= e.clientWidth } : null;
  const sc = [...dlg.querySelectorAll('*')].filter((e) => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight);
  const dr = dlg.getBoundingClientRect().right;
  const over = [...dlg.querySelectorAll('*')].filter((e) => e.getBoundingClientRect().right > dr + 1 && e.getClientRects().length).slice(0, 6).map((e) => e.tagName + '.' + String(e.className).slice(0, 50) + ' r=' + Math.round(e.getBoundingClientRect().right));
  return { doc: r(document.documentElement), dialog: r(dlg), scrollers: sc.map((e) => ({ c: String(e.className).slice(0, 40), ...r(e) })), overflowing: over, vw: innerWidth };
});
const desc = () => { const e = document.activeElement; if (!e) return null; return { tag: e.tagName, cls: String(e.className).slice(0, 40), name: (e.getAttribute('aria-label') || e.textContent || e.value || '').trim().slice(0, 30), type: e.type, inDlg: !!e.closest('[data-quick-view-root] dialog[open]') }; };
const targets = (page) => page.evaluate(() => {
  const dlg = document.querySelector('[data-quick-view-root] dialog[open]');
  const out = [];
  dlg.querySelectorAll('.variant-options input[type=radio], .quantity button, [class*=quantity] button, [class*=stepper] button, .product-form button').forEach((e) => {
    const t = e.matches('input[type=radio]') ? (e.labels && e.labels[0]) || e : e;
    const b = t.getBoundingClientRect();
    out.push({ el: e.tagName + '.' + String(e.className).slice(0, 30) + (e.matches('input') ? '[' + (e.value || '') + ']' : ''), viaLabel: t !== e, w: Math.round(b.width * 10) / 10, h: Math.round(b.height * 10) / 10, ok24: b.width >= 24 && b.height >= 24, ok44: b.width >= 44 && b.height >= 44 });
  });
  return out;
});

(async () => {
  const out = process.argv[2];
  const H = process.argv[3] || 'short-sequinned-strappy-dress';
  const res = {};
  for (const [name, vp] of [['1440', { width: 1440, height: 900 }], ['375', { width: 375, height: 700 }]]) {
    const R = res[name] = {};
    const { browser, page } = await openPreview({ path: PATH, viewport: vp });
    try {
      await page.evaluate(() => fetch('/cart/clear.js', { method: 'POST' }));
      await openQV(page, H);
      R.rest = await axe(page);
      R.overflowRest = await overflow(page);
      R.targets = await targets(page);
      // Tab loop
      await page.evaluate(() => { const d = document.querySelector('[data-quick-view-root] dialog[open]'); d.querySelector('button, a, input')?.focus(); });
      const seq = [];
      for (let i = 0; i < 45; i++) { await page.keyboard.press('Tab'); const d = await page.evaluate(desc); seq.push(d); if (i > 2 && JSON.stringify(d) === JSON.stringify(seq[0])) break; }
      R.tab = { len: seq.length, escaped: seq.some((s) => s && !s.inDlg), seq: seq.map((s) => s && (s.tag + ':' + s.name + (s.inDlg ? '' : ' [OUT]'))) };
      await settle(page, '[data-quick-view-root]');
      R.afterTab = await axe(page);
      // variant change
      const picked = await page.evaluate(() => {
        const rs = [...document.querySelectorAll('[data-quick-view-content] input[type=radio]')].filter((r) => !r.checked && !r.disabled);
        const r = rs[rs.length ? 0 : 0]; if (!r) return null; r.dataset.qaPick = '1'; return r.name + '=' + r.value;
      });
      R.picked = picked;
      await page.locator('[data-qa-pick]').first().evaluate((e) => (e.labels && e.labels[0] ? e.labels[0] : e).scrollIntoView({ block: 'center' }));
      await page.locator('[data-qa-pick]').first().evaluate((e) => (e.labels && e.labels[0] ? e.labels[0] : e).click());
      await page.waitForFunction(() => !document.querySelector('[data-quick-view-content] [aria-busy=true], [data-quick-view-root] [aria-busy=true]'), null, { timeout: 8000 }).catch(() => { R.busyTimeout = true; });
      await settle(page, '[data-quick-view-root]'); await sleep(500);
      R.afterVariant = await axe(page);
      R.live = await page.evaluate(() => [...document.querySelectorAll('[data-quick-view-root] [role=status],[data-quick-view-root] [aria-live],[data-quick-view-root] [role=alert]')].map((e) => e.getAttribute('role') + '/' + e.getAttribute('aria-live') + ': ' + e.textContent.trim().slice(0, 60)));
      // error
      const aborted = [];
      await page.route('**/*', (route) => { const u = route.request().url(); if (/section_id=|sections=|[?&]view=/.test(u) && !/qa-quick-view/.test(u)) { aborted.push(u.slice(-90)); return route.fulfill({ status: 500, body: 'err' }); } return route.continue(); });
      await page.evaluate(() => { const rs = [...document.querySelectorAll('[data-quick-view-content] input[type=radio]')].filter((r) => !r.checked && !r.disabled); const r = rs[rs.length - 1]; if (r) { r.dataset.qaPick2 = '1'; (r.labels && r.labels[0] ? r.labels[0] : r).scrollIntoView({ block: 'center' }); (r.labels && r.labels[0] ? r.labels[0] : r).click(); } });
      await sleep(1500); await settle(page, '[data-quick-view-root]');
      R.errorRequests = aborted;
      R.errorText = await page.evaluate(() => [...document.querySelectorAll('[data-quick-view-root] [role=alert],[data-quick-view-root] [role=status],[data-quick-view-root] [class*=error]')].map((e) => e.className + ': ' + e.textContent.trim().slice(0, 80)));
      R.afterError = await axe(page);
      await page.unroute('**/*');
    } catch (e) { R.error = String((e && e.message) || e); }
    finally { await browser.close(); }
  }
  // zoom 400% equivalent
  const { browser, page } = await openPreview({ path: PATH, viewport: { width: 320, height: 256 } });
  const Z = res.zoom400 = {};
  try {
    await openQV(page, H);
    Z.overflow = await overflow(page);
    Z.axe = await axe(page);
    Z.cartCount = await page.evaluate(() => fetch('/cart/clear.js', { method: 'POST' }).then((r) => r.json()).then((c) => c.item_count));
  } catch (e) { Z.error = String((e && e.message) || e); }
  finally { await browser.close(); }
  fs.mkdirSync(require('path').dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(res, null, 1));
  console.log(JSON.stringify(res, null, 1));
})();
