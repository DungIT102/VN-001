/**
 * product-buy-buttons-t07-a11y.cjs - PRD-17c AC-T07-A1: axe (mọi mức, wcag2a..22aa + best-practice) vùng mua + cả trang
 * ở nghỉ / Tab / Sold out × 1440/375, Tab order, vùng chạm, reflow 320x568 và 320x256 (≈ 400%), AX snapshot vùng mua.
 * Chạy từ tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/product-buy-buttons-t07-a11y.cjs <out.json>
 */
const fs = require('fs');
const { openPreview, settle } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const REGION = '[data-product-region="buy"]';
const PAGES = { rest: '/products/qa-three-options', soldout: '/products/qa-sold-out', fixture: '/products/qa-three-options?view=qa-product-buy-buttons' };

const sum = (r) => ({ n: r.violations.length, v: r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.slice(0, 4).map((n) => n.target.join(' ') + ' | ' + n.html.slice(0, 140) + ' | ' + (n.failureSummary || '').slice(0, 160)) })) });
async function axe(page) {
  await page.evaluate((s) => document.querySelector(s)?.scrollIntoView({ block: 'center' }), REGION);
  await settle(page, 'body');
  const region = sum(await new AxeBuilder({ page }).include(REGION).withTags(TAGS).analyze());
  const whole = sum(await new AxeBuilder({ page }).withTags(TAGS).analyze());
  return { region, whole };
}
const clean = (page) => page.evaluate(() => document.querySelectorAll('newsletter-popup, [data-cookie-banner],#shopify-pc__banner').forEach((e) => e.remove()));
const targets = (page) => page.evaluate((S) => [...document.querySelectorAll(S + ' button, ' + S + ' input, ' + S + ' a, ' + S + ' textarea, ' + S + ' select')].filter((e) => e.getClientRects().length).map((e) => { const b = e.getBoundingClientRect(); return { el: e.tagName + (e.name ? '[' + e.name + ']' : '') + '.' + String(e.className).slice(0, 40), name: (e.getAttribute('aria-label') || e.textContent || e.value || '').trim().slice(0, 30), w: Math.round(b.width * 10) / 10, h: Math.round(b.height * 10) / 10, ok24: b.width >= 24 && b.height >= 24, ok44: b.width >= 44 && b.height >= 44, ariaDisabled: e.getAttribute('aria-disabled'), disabled: e.disabled }; }), REGION);
const scroll = (page) => page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, vw: innerWidth, ok: document.documentElement.scrollWidth <= innerWidth, over: [...document.querySelectorAll('[data-product-region="buy"] *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 1 && e.getClientRects().length).slice(0, 5).map((e) => e.tagName + '.' + String(e.className).slice(0, 40)) }));

async function tabRun(page) {
  const order = [];
  await page.evaluate((S) => { const f = document.querySelector(S).querySelector('button, input, a, textarea'); f && f.focus(); }, REGION);
  for (let i = 0; i < 14; i++) {
    const d = await page.evaluate((S) => { const e = document.activeElement; if (!e || e === document.body) return null; const cs = getComputedStyle(e); return { in: !!e.closest(S), tag: e.tagName, name: (e.getAttribute('aria-label') || e.textContent || e.value || '').trim().slice(0, 30), type: e.type, ad: e.getAttribute('aria-disabled'), fv: e.matches(':focus-visible'), outline: cs.outlineStyle + ' ' + cs.outlineWidth + ' ' + cs.outlineColor, shadow: cs.boxShadow.slice(0, 60) }; }, REGION);
    if (!d || (!d.in && i > 0)) { order.push({ left: d }); break; }
    order.push(d); await page.keyboard.press('Tab'); await settle(page, REGION);
  }
  return order;
}

(async () => {
  const out = process.argv[2];
  const res = {};
  const run = async (key, path, vp, fn) => {
    const { browser, page, status } = await openPreview({ path, viewport: vp });
    try { await clean(page); res[key] = { status, url: page.url(), ...(await fn(page)) }; } catch (e) { res[key] = { error: String(e.message || e).slice(0, 300) }; } finally { await browser.close(); }
    fs.writeFileSync(out, JSON.stringify(res, null, 1));
  };
  for (const [vn, vp] of [['1440', { width: 1440, height: 900 }], ['375', { width: 375, height: 700 }]]) {
    await run('rest-' + vn, PAGES.rest, vp, async (page) => {
      const o = { axeRest: await axe(page), targets: await targets(page), scroll: await scroll(page) };
      o.tab = await tabRun(page); await page.evaluate((S) => document.querySelector(S + ' [type=submit], ' + S + ' button[name=add]')?.focus(), REGION);
      o.axeTab = await axe(page);
      o.ax = await page.locator(REGION).ariaSnapshot();
      return o;
    });
    await run('soldout-' + vn, PAGES.soldout, vp, async (page) => ({ axe: await axe(page), targets: await targets(page), tab: await tabRun(page), ax: await page.locator(REGION).ariaSnapshot(), scroll: await scroll(page) }));
  }
  for (const [vn, vp] of [['320x568', { width: 320, height: 568 }], ['320x256', { width: 320, height: 256 }]]) {
    for (const k of ['rest', 'soldout']) await run(k + '-' + vn, PAGES[k], vp, async (page) => ({ scroll: await scroll(page), axe: await axe(page) }));
  }
  console.log('done', Object.keys(res).map((k) => k + ':' + (res[k].error ? 'ERR' : 'ok')).join(' '));
})().catch((e) => { console.error(e.message); process.exit(1); });
