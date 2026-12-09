/**
 * product-card-t06a-a11y.cjs — PRD-08 Task.06a AC-T06a-A1: a11y sau khi slide 3..5 (template) duoc chen.
 * Chay tu tools/: export STORE_PASSWORD=... && MSYS_NO_PATHCONV=1 QA_BASE=http://127.0.0.1:9239 node qa/product-card-t06a-a11y.cjs <out.json>
 * Ve: axe (moi muc, ca best-practice, pham vi [data-product-card]) truoc / sau tuong tac: 1440 hover the 0-3 + the 13, 375 Tab qua the 0 + 13;
 * Tab that cua the 0 va 13 (baseline = chan product-card.js => khong chen; so voi co chen); ariaSnapshot slide 3..5 truoc/sau; alt anh chen.
 * Chi Chromium. Thu tu the = chi so trong [data-product-card].
 */
const fs = require('fs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const { openPreview } = require('./preview.cjs');
const PATH = '/?view=qa-product-card';
const outFile = process.argv[2] || 'product-card-t06a-a11y.json';
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
const out = { console: [], axe: {}, tab: {}, snap: {}, alts: {}, verdict: {} };

const open = async (opts, block) => {
  const r = await openPreview({ path: PATH, browserName: 'chromium', ...opts });
  if (block) await r.page.route(/product-card\.js/, (rt) => rt.abort());
  r.page.on('pageerror', (e) => out.console.push('pageerror: ' + String(e).slice(0, 200)));
  return r;
};
const prep = async (page, block) => {
  if (block) await page.reload({ waitUntil: 'load' });
  await page.evaluate(() => document.querySelector('#NewsletterPopup, newsletter-popup')?.remove());
  await page.waitForTimeout(500);
};
const runAxe = async (page) => {
  const r = await new AxeBuilder({ page }).include('[data-product-card]').withTags(TAGS).analyze();
  return { violations: r.violations.length, nodes: r.violations.reduce((n, v) => n + v.nodes.length, 0), list: r.violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, sel: v.nodes.slice(0, 3).map((x) => x.target.join(' ')), html: v.nodes[0].html.slice(0, 160) })) };
};
const state = (page) => page.evaluate(() => [...document.querySelectorAll('[data-product-card]')].map((c) => ({ ready: c.hasAttribute('data-slides-ready'), tpl: c.querySelectorAll('.carousel__slide > template').length, imgs: c.querySelectorAll('img').length })));
const desc = () => {
  const a = document.activeElement; if (!a) return null;
  return { tag: a.tagName.toLowerCase(), role: a.getAttribute('role') || '', name: (a.getAttribute('aria-label') || a.textContent || a.getAttribute('title') || '').trim().replace(/\s+/g, ' ').slice(0, 50), cls: String(a.className).slice(0, 40) };
};
// Tab that: dat marker truoc the, Tab toi khi roi the (toi da 9)
const tabCard = async (page, idx) => {
  await page.evaluate((i) => { document.activeElement?.blur(); const c = document.querySelectorAll('[data-product-card]')[i]; c.scrollIntoView({ block: 'center' }); const m = document.createElement('i'); m.tabIndex = -1; m.setAttribute('data-qa-marker', ''); c.parentElement.insertBefore(m, c); m.focus(); }, idx);
  const seq = [];
  for (let k = 0; k < 9; k++) {
    await page.keyboard.press('Tab'); await page.waitForTimeout(120);
    const d = await page.evaluate((i) => { const c = document.querySelectorAll('[data-product-card]')[i]; const a = document.activeElement; return c.contains(a) ? ('x') : null; }, idx);
    if (!d) break;
    seq.push(await page.evaluate(desc));
  }
  await page.evaluate(() => document.querySelectorAll('[data-qa-marker]').forEach((m) => m.remove()));
  return seq;
};
const snaps = async (page, idx) => {
  const c = page.locator('[data-product-card]').nth(idx).locator('.carousel__slide');
  const n = await c.count(); const o = [];
  for (let s = 2; s < n; s++) o.push(await c.nth(s).ariaSnapshot());
  return o;
};
const alts = (page, idx) => page.evaluate((i) => [...document.querySelectorAll('[data-product-card]')[i].querySelectorAll('.carousel__slide')].map((s) => [...s.querySelectorAll('img')].map((x) => x.getAttribute('alt'))), idx);
const ids = (v) => v.map((x) => x.id).join(',');

(async () => {
  // ---- baseline Tab (JS chen bi chan) 1440, the 0 va 13 ----
  let base = {};
  {
    const { browser, page } = await open({ viewport: { width: 1440, height: 900 } }, true);
    try {
      await prep(page, true);
      out.baselineState = (await state(page)).map((s) => s.tpl + '/' + s.ready).join(' ');
      out.axe.baseline1440 = await runAxe(page);
      for (const i of [0, 13]) { base[i] = await tabCard(page, i); out.snap['baseline' + i] = await snaps(page, i); }
      out.tab.baseline = base;
    } finally { await browser.close(); }
  }
  // ---- 1440: hover ----
  {
    const { browser, page } = await open({ viewport: { width: 1440, height: 900 } });
    try {
      await prep(page);
      const total = (await state(page)).length; out.cards = total;
      out.axe.before1440 = await runAxe(page);
      for (const i of [0, 13]) out.snap['before' + i] = await snaps(page, i);
      out.stateBefore1440 = (await state(page)).map((s) => s.tpl + '/' + s.ready).join(' ');
      for (const i of [0, 1, 2, 3, 13]) {
        const c = page.locator('[data-product-card]').nth(i);
        await c.scrollIntoViewIfNeeded(); await c.hover();
        await page.waitForFunction((k) => document.querySelectorAll('[data-product-card]')[k].hasAttribute('data-slides-ready'), i, { timeout: 4000 }).catch(() => {});
      }
      await page.mouse.move(0, 0); await page.waitForTimeout(500);
      out.stateAfterHover1440 = (await state(page)).map((s) => s.tpl + '/' + s.ready).join(' ');
      out.axe.afterHover1440 = await runAxe(page);
      for (const i of [0, 13]) { out.snap['after' + i] = await snaps(page, i); out.alts['c' + i] = await alts(page, i); }
    } finally { await browser.close(); }
  }
  // ---- 1440: Tab that tren trang co chen (focusin chen o lan Tab dau) ----
  {
    const { browser, page } = await open({ viewport: { width: 1440, height: 900 } });
    try {
      await prep(page);
      out.tab.withInsert1440 = {};
      for (const i of [0, 13]) out.tab.withInsert1440[i] = await tabCard(page, i);
      out.stateAfterTab1440 = (await state(page)).map((s) => s.tpl + '/' + s.ready).join(' ');
    } finally { await browser.close(); }
  }
  // ---- 375: Tab the 0 + 13, axe ----
  {
    const { browser, page } = await open({ viewport: { width: 375, height: 812 }, contextOptions: { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } });
    try {
      await prep(page);
      out.axe.before375 = await runAxe(page);
      out.tab.withInsert375 = {};
      for (const i of [0, 13]) out.tab.withInsert375[i] = await tabCard(page, i);
      out.stateAfterTab375 = (await state(page)).map((s) => s.tpl + '/' + s.ready).join(' ');
      out.axe.afterTab375 = await runAxe(page);
      for (const i of [0, 13]) out.alts['c375_' + i] = await alts(page, i);
    } finally { await browser.close(); }
  }
  // ---- verdict ----
  const sig = (s) => s.map((d) => d.tag + '|' + d.role + '|' + d.name).join(' > ');
  const v = out.verdict;
  v.axeCounts = Object.fromEntries(Object.entries(out.axe).map(([k, x]) => [k, x.violations]));
  v.tabEqual = {};
  for (const i of [0, 13]) {
    v.tabEqual[i] = { base: sig(base[i]), n: base[i].length, with1440: sig(out.tab.withInsert1440[i]), n1440: out.tab.withInsert1440[i].length, with375: sig(out.tab.withInsert375[i]), n375: out.tab.withInsert375[i].length, same: sig(base[i]) === sig(out.tab.withInsert1440[i]) && sig(base[i]) === sig(out.tab.withInsert375[i]), le5: Math.max(base[i].length, out.tab.withInsert1440[i].length, out.tab.withInsert375[i].length) <= 5 };
  }
  v.snapEqual = {};
  for (const i of [0, 13]) v.snapEqual[i] = JSON.stringify(out.snap['before' + i]) === JSON.stringify(out.snap['after' + i]);
  v.altsAllEmpty = Object.values(out.alts).every((c) => c.flat().every((a) => a === ''));
  fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
  console.log(JSON.stringify(v, null, 1));
  console.log('state', out.stateBefore1440, '|', out.stateAfterHover1440, '|', out.stateAfterTab375, '| console', out.console.length);
})().catch((e) => { console.error('ERR', e); process.exit(1); });
