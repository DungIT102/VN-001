/**
 * product-info-t07-a11y.cjs - PRD-17b AC-T07-A1: axe (mọi mức) .main-product + cả trang, 1440/375 x scheme-1/2 x {nghỉ, sau đổi biến thể},
 * bàn phím (Tab vào nhóm, mũi tên, Tab ra), reflow 320 và 320x256.
 * Đổi scheme bằng cách thay class color-scheme-N trên .main-product trong DOM (không sửa fixture); áp lại sau khi đổi biến thể.
 * Chạy từ tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 \
 *   node qa/product-info-t07-a11y.cjs <out.json> [path=/products/qa-ten-sizes?view=qa-product-info]
 * (lượt P-multi, P-single: truyền path khác.)
 */
const fs = require('fs');
const { openPreview, settle } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const out = process.argv[2];
const PATH = process.argv[3] || '/products/qa-ten-sizes?view=qa-product-info';
const PICKER = '[data-product-region="picker"]';

const setScheme = (page, n) => page.evaluate((n) => { const m = document.querySelector('.main-product'); m.className = m.className.replace(/\bcolor-scheme-\d+\b/g, '') + ' color-scheme-' + n; return m.className; }, n);
const pack = (r) => ({ n: r.violations.length, v: r.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.slice(0, 4).map((n) => n.target.join(' ') + ' | ' + n.html.slice(0, 140)) })) });
async function axeBoth(page) {
  await page.evaluate(() => document.querySelector('.main-product').scrollIntoView({ block: 'start' }));
  await settle(page, '.main-product');
  const block = pack(await new AxeBuilder({ page }).include('.main-product').withTags(TAGS).analyze());
  const full = pack(await new AxeBuilder({ page }).withTags(TAGS).analyze());
  return { block, page: full };
}
const desc = () => { const e = document.activeElement; if (!e) return null; const l = e.labels && e.labels[0]; return { tag: e.tagName, type: e.type, name: (e.getAttribute('aria-label') || (l && l.textContent) || e.textContent || '').trim().slice(0, 30), fs: (e.closest('fieldset') && e.closest('fieldset').querySelector('legend').firstChild.textContent.trim()) || null, checked: e.checked, fv: e.matches(':focus-visible') }; };
const label = (d) => d && (d.tag + (d.type ? '[' + d.type + ']' : '') + ':' + d.name + (d.fs ? ' {' + d.fs + '}' : '') + (d.fv ? ' fv' : ''));

async function changeVariant(page) {
  const target = await page.evaluate((P) => { const r = [...document.querySelectorAll(P + ' input[type=radio]')].filter((x) => !x.checked && !x.disabled)[0]; return r ? { id: r.id, prev: document.querySelector(P).dataset.variantId } : null; }, PICKER);
  if (!target) return { skipped: 'no alt radio' };
  const sect = page.waitForResponse((r) => r.url().includes('section_id') || r.url().includes('sections='), { timeout: 15000 });
  await page.locator(`label[for="${target.id}"]`).first().click();
  await sect;
  await page.waitForFunction((prev) => { const p = document.querySelector('[data-product-region="picker"]'); return p && p.dataset.variantId !== prev && !document.querySelector('[aria-busy="true"]'); }, target.prev, { timeout: 15000 }).catch(() => {});
  await page.waitForLoadState('networkidle').catch(() => {});
  await settle(page, '.main-product');
  return { changedFrom: target.prev, to: await page.evaluate((P) => document.querySelector(P).dataset.variantId, PICKER) };
}
const dismiss = (page) => page.evaluate(() => { try { localStorage.setItem('stf-newsletter-dismissed', String(Date.now() + 1e10)); } catch (e) {} const d = document.getElementById('NewsletterPopup'); if (d && d.open) d.close(); });

async function keyboard(page) {
  const K = {};
  await page.evaluate((P) => { document.querySelector(P).scrollIntoView({ block: 'center' }); document.activeElement && document.activeElement.blur(); const first = document.querySelector('.main-product'); first.setAttribute('tabindex', '-1'); first.focus({ preventScroll: true }); first.removeAttribute('tabindex'); }, PICKER);
  const seq = []; let leftAfter = 0;
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press('Tab'); const d = await page.evaluate(desc); seq.push(d);
    const inPicker = await page.evaluate((P) => !!document.activeElement.closest(P), PICKER);
    if (!inPicker && seq.some((s) => s && s.fs)) { if (++leftAfter >= 3) break; }
  }
  K.tabSequence = seq.map(label);
  K.tabIntoGroup = seq.filter((s) => s && s.fs).map((s) => ({ group: s.fs, name: s.name, checked: s.checked, fv: s.fv }));
  K.tabIntoCheckedOk = K.tabIntoGroup.length > 0 && K.tabIntoGroup.every((s) => s.checked);
  // mũi tên mỗi fieldset
  const n = await page.evaluate((P) => document.querySelectorAll(P + ' fieldset').length, PICKER);
  K.arrows = [];
  for (let i = 0; i < n; i++) {
    const fsSel = `${PICKER} fieldset:nth-of-type(${i + 1})`;
    const has = await page.evaluate((s) => !!document.querySelector(s), fsSel);
    if (!has) { K.arrows.push({ i, skipped: 'selector' }); continue; }
    await page.evaluate((s) => document.querySelector(s + ' input:checked').focus(), fsSel);
    const before = await page.evaluate((s) => ({ v: document.querySelector(s + ' input:checked').value, vid: document.querySelector('[data-product-region="picker"]').dataset.variantId }), fsSel);
    const resp = page.waitForResponse((r) => r.url().includes('section_id') || r.url().includes('sections='), { timeout: 8000 }).catch(() => null);
    await page.keyboard.press('ArrowRight');
    const rr = await resp;
    await page.waitForFunction((prev) => { const p = document.querySelector('[data-product-region="picker"]'); return p.dataset.variantId !== prev && !document.querySelector('[aria-busy="true"]'); }, before.vid, { timeout: 8000 }).catch(() => {});
    await page.waitForLoadState('networkidle').catch(() => {});
    await settle(page, '.main-product');
    const after = await page.evaluate((s) => { const a = document.activeElement; return { active: a && (a.tagName + ':' + (a.labels && a.labels[0] ? a.labels[0].textContent.trim() : a.id)), inGroup: !!(a && a.closest(s)), body: a === document.body, checked: document.querySelector(s + ' input:checked').value, fv: a.matches(':focus-visible'), vid: document.querySelector('[data-product-region="picker"]').dataset.variantId }; }, fsSel);
    const rec = { group: i + 1, before, after, sectionRequest: !!rr };
    // Tab ra
    await page.keyboard.press('Tab'); rec.tabOut = label(await page.evaluate(desc));
    await page.keyboard.press('Shift+Tab'); rec.backIn = label(await page.evaluate(desc));
    K.arrows.push(rec);
  }
  return K;
}

(async () => {
  const res = { path: PATH, scans: {}, reflow: {} };
  for (const [vname, vp] of [['1440', { width: 1440, height: 900 }], ['375', { width: 375, height: 700 }]]) {
    const { browser, page, status } = await openPreview({ path: PATH, viewport: vp });
    try {
      res.status = status; await dismiss(page);
      await page.evaluate(() => document.querySelectorAll('[data-cookie-banner],#shopify-pc__banner').forEach((e) => e.remove()));
      for (const sc of [1, 2]) {
        await setScheme(page, sc);
        res.scans[`${vname}|scheme-${sc}|rest`] = await axeBoth(page);
      }
      await setScheme(page, 1);
      res.change = await changeVariant(page);
      for (const sc of [1, 2]) {
        const cls = await setScheme(page, sc);
        res.scans[`${vname}|scheme-${sc}|after-change`] = { cls, ...(await axeBoth(page)) };
      }
      await setScheme(page, 1);
      if (vname === '1440') res.keyboard = await keyboard(page);
    } finally { await browser.close(); }
  }
  for (const [name, vp] of [['320x700', { width: 320, height: 700 }], ['320x256', { width: 320, height: 256 }]]) {
    const { browser, page } = await openPreview({ path: PATH, viewport: vp });
    try {
      await dismiss(page); await settle(page, '.main-product');
      res.reflow[name] = await page.evaluate(() => {
        const d = document.documentElement, m = document.querySelector('.main-product');
        const over = [...m.querySelectorAll('*')].filter((e) => e.getClientRects().length && e.getBoundingClientRect().right > innerWidth + 1).slice(0, 6).map((e) => e.tagName + '.' + String(e.className).slice(0, 40) + ' r=' + Math.round(e.getBoundingClientRect().right));
        return { docSW: d.scrollWidth, docCW: d.clientWidth, docOk: d.scrollWidth <= d.clientWidth, blockSW: m.scrollWidth, blockCW: m.clientWidth, blockOk: m.scrollWidth <= m.clientWidth, overflowing: over };
      });
    } finally { await browser.close(); }
  }
  fs.writeFileSync(out, JSON.stringify(res, null, 1));
  const sum = Object.fromEntries(Object.entries(res.scans).map(([k, v]) => [k, `block=${v.block.n} page=${v.page.n}`]));
  console.log(JSON.stringify({ sum, change: res.change, kb: res.keyboard, reflow: res.reflow }, null, 1));
})().catch((e) => { console.error(e.stack || e.message); process.exit(1); });
