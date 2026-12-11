/**
 * FIX-15 T01 AC-A1: axe (nghỉ, Tab vào nhóm swatch, mũi tên), Tab dừng ở radio checked, ariaSnapshot, vòng focus.
 * Chạy từ tools/: STORE_PASSWORD=… QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/pch-swatch-default-a11y-fix15.cjs <outDir> [path=/collections/qa-test]
 */
const { openPreview, settle } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const fs = require('fs');
const [, , outDir, path = '/collections/qa-test'] = process.argv;
fs.mkdirSync(outDir, { recursive: true });
const HIDE = '[class*="shopify-pc"],[class*="cookie" i],[id*="cookie" i],[class*="consent" i],#shopify-pc__banner,newsletter-popup{display:none!important}';
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const axe = async (page) => {
  const r = await new AxeBuilder({ page }).include('[data-product-card].qa-target').withTags(TAGS).analyze();
  return { n: r.violations.length, violations: r.violations.map((v) => ({ id: v.id, impact: v.impact, sel: v.nodes.slice(0, 3).map((n) => n.target.join(' ')), html: v.nodes[0].html.slice(0, 160) })) };
};
const center = (page) => page.evaluate(() => document.querySelector('.qa-target').scrollIntoView({ block: 'center' }));
const active = (page) => page.evaluate(() => { const a = document.activeElement; const inCard = !!(a && a.closest('.qa-target')); return { tag: a && a.tagName, cls: a && a.className, value: a && a.value, checked: a && a.checked, type: a && a.type, inCard, fv: a && a.matches(':focus-visible') }; });
const checkedVals = (page) => page.evaluate(() => [...document.querySelectorAll('.qa-target .product-card__swatch-input:checked')].map((x) => x.value));
const lum = (c) => { const v = c.map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
(async () => {
  const res = {};
  for (const vp of [{ width: 1440, height: 900, name: '1440' }, { width: 375, height: 812, name: '375', mobile: true }]) {
    for (const handle of ['qa-ten-sizes', 'qa-over-250']) {
      const key = vp.name + '-' + handle;
      const { browser, page } = await openPreview({ path, viewport: { width: vp.width, height: vp.height }, contextOptions: vp.mobile ? { isMobile: true, hasTouch: true } : {} });
      await page.addStyleTag({ content: HIDE }).catch(() => {});
      await page.evaluate(() => document.querySelectorAll('newsletter-popup').forEach((e) => e.remove()));
      const r = (res[key] = {});
      r.found = await page.evaluate((h) => { document.querySelectorAll('.qa-target').forEach((e) => e.classList.remove('qa-target')); const c = [...document.querySelectorAll('[data-product-card]')].find((x) => x.querySelector('a[href*="/products/' + h + '"]')); if (!c) return false; c.classList.add('qa-target'); return true; }, handle);
      if (!r.found) { await browser.close(); continue; }
      await center(page); await settle(page); await settle(page, '[data-product-card]');
      const card = page.locator('[data-product-card].qa-target');
      r.initialChecked = await checkedVals(page);
      r.rest = await axe(page);
      const group = card.locator('.product-card__swatches, [role="radiogroup"], fieldset').first();
      r.groupHtmlTag = await group.evaluate((e) => e.tagName + ' role=' + e.getAttribute('role') + ' aria-label=' + e.getAttribute('aria-label')).catch(() => null);
      r.aria = await group.ariaSnapshot().catch((e) => 'ERR ' + e.message);
      // Tab từ phần tử trước nhóm
      await page.evaluate(() => { const c = document.querySelector('.qa-target'); const first = c.querySelector('.product-card__swatch-input'); const f = [...c.querySelectorAll('a[href],button:not([disabled]),input:not([disabled])')]; const prev = f.filter((x) => x !== first && (x.compareDocumentPosition(first) & Node.DOCUMENT_POSITION_FOLLOWING) && !x.classList.contains('product-card__swatch-input') && x.getClientRects().length && getComputedStyle(x).visibility!=='hidden').pop(); (prev || first).focus(); });
      r.tabTrail = [];
      for (let k = 0; k < 4; k++) {
        await page.keyboard.press('Tab');
        const a = await active(page); r.tabTrail.push(a);
        if (a.cls && String(a.cls).includes('swatch-input')) break;
      }
      await center(page); await settle(page, '[data-product-card]');
      r.tabInto = { active: r.tabTrail[r.tabTrail.length - 1], checked: await checkedVals(page), axe: await axe(page) };
      r.focusRing = await page.evaluate(() => {
        const i = document.activeElement; const lab = i.closest('.product-card__swatches, [role="radiogroup"], fieldset, div') && document.querySelector('.qa-target label[for="' + i.id + '"]');
        const ps = (e, p) => { const s = getComputedStyle(e, p); return { outline: s.outlineStyle + ' ' + s.outlineWidth + ' ' + s.outlineColor + ' off ' + s.outlineOffset, shadow: s.boxShadow, border: s.borderTopWidth + ' ' + s.borderTopColor }; };
        const card = document.querySelector('.qa-target');
        return { input: ps(i), label: lab && ps(lab), labelRect: lab && lab.getBoundingClientRect().toJSON(), cardBg: getComputedStyle(card).backgroundColor, labelBg: lab && getComputedStyle(lab).backgroundColor, labelFocusMatch: lab && lab.previousElementSibling === i };
      });
      const lbl = card.locator('label[for="' + (await page.evaluate(() => document.activeElement.id)) + '"]');
      if (await lbl.count()) await page.screenshot({ path: outDir + '/' + key + '-tab-focus.png', clip: await card.boundingBox() });
      // mũi tên
      r.arrows = [];
      for (const k of ['ArrowDown', 'ArrowRight', 'ArrowUp']) {
        await page.keyboard.press(k); await settle(page, '[data-product-card]');
        await center(page); await settle(page, '[data-product-card]');
        r.arrows.push({ key: k, active: await active(page), checked: await checkedVals(page), axe: await axe(page) });
      }
      await page.screenshot({ path: outDir + '/' + key + '-after-arrows.png', clip: await card.boundingBox() });
      await browser.close();
    }
  }
  fs.writeFileSync(outDir + '/a1-result.json', JSON.stringify(res, null, 1));
  console.log(JSON.stringify(res, (k, v) => (k === 'aria' ? String(v).slice(0, 400) : v), 1));
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
