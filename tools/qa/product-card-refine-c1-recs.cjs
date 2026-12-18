/**
 * product-card-refine-c1-recs.cjs — PRD-08d C1: the trong product-recommendations
 * (swatch +N, sizes-many, axe 1440/375, click +N, console).
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... node qa/product-card-refine-c1-recs.cjs <outDir> [path1,path2,...]
 * Mac dinh thu /products/qa-over-250, qa-ten-sizes, qa-six-sizes. Ghi <outDir>/c1-recs.json.
 */
const { openPreview, settle } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const fs = require('fs');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const [outDir, list] = process.argv.slice(2);
const paths = (list || '/products/qa-over-250,/products/qa-ten-sizes,/products/qa-six-sizes').split(',');

async function load(page) {
  try { await page.waitForSelector('[data-product-recommendations] [data-product-card]', { timeout: 8000 }); return 'native'; } catch (e) { /* inject */ }
  const r = await page.evaluate(async () => {
    const out = [];
    for (const sec of document.querySelectorAll('[data-product-recommendations]')) {
      const wrapId = sec.closest('.shopify-section').id;
      const res = await fetch(sec.dataset.url);
      const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
      const src = doc.getElementById(wrapId) || doc.querySelector('.shopify-section');
      const wrap = document.getElementById(wrapId);
      wrap.innerHTML = src ? src.innerHTML : '';
      const s = wrap.querySelector('[data-product-recommendations]');
      if (s) s.hidden = false;
      out.push(res.status);
    }
    return out;
  });
  return 'injected ' + JSON.stringify(r);
}

function dom(page) {
  return page.evaluate(() => {
    const sec = document.querySelector('[data-product-recommendations]');
    if (!sec) return null;
    const cards = [...sec.querySelectorAll('[data-product-card]')];
    return {
      cards: cards.length,
      more: [...sec.querySelectorAll('a.product-card__swatch-more')].map((a) => ({ href: a.getAttribute('href'), qv: a.hasAttribute('data-quick-view'), text: a.textContent.trim() })),
      sizes: cards.map((c) => {
        const f = c.querySelector('form.product-card__sizes');
        const root = c.matches('.product-card') ? c : c.querySelector('.product-card') || c;
        return { many: root.classList.contains('product-card--sizes-many'), form: !!f, display: f ? getComputedStyle(f).display : null, options: f ? f.querySelectorAll('input,button').length : 0 };
      }),
    };
  });
}

const slim = (r) => r.violations.map((v) => ({
  id: v.id, impact: v.impact,
  nodes: v.nodes.map((n) => ({ t: n.target, rel: [...(n.any || []), ...(n.all || []), ...(n.none || [])].flatMap((c) => (c.relatedNodes || []).map((x) => x.target.join(' '))) })),
}));

async function axName(page, el) {
  const cdp = await page.context().newCDPSession(page);
  const h = await el.evaluateHandle((e) => e);
  const { nodes } = await cdp.send('Accessibility.getPartialAXTree', { objectId: h._objectId || h._guid, fetchRelatives: false }).catch(() => ({ nodes: [] }));
  return nodes && nodes[0] && nodes[0].name ? nodes[0].name.value : null;
}

(async () => {
  const res = {};
  for (const p of paths) {
    const errs = [];
    const { browser, page } = await openPreview({ path: p, browserName: 'chromium', viewport: { width: 1440, height: 900 } });
    page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    page.on('pageerror', (e) => errs.push('pageerror ' + e.message));
    const entry = { how: await load(page) };
    await page.waitForTimeout(600);
    entry.d1440 = await dom(page);
    if (entry.d1440 && entry.d1440.cards) {
      await page.evaluate(() => document.querySelector('[data-product-recommendations]').scrollIntoView({ block: 'center' }));
      await settle(page);
      const links = await page.$$('[data-product-recommendations] a.product-card__swatch-more');
      entry.ax = [];
      for (const l of links) entry.ax.push(await l.evaluate((e) => e.getAttribute('aria-label') || e.textContent.trim()));
      entry.axe1440 = slim(await new AxeBuilder({ page }).withTags(TAGS).analyze());
      await page.screenshot({ path: outDir + '/' + p.split('/').pop() + '-1440.png' });
      if (links.length) {
        await links[0].scrollIntoViewIfNeeded();
        await settle(page);
        const href = await links[0].getAttribute('href');
        await Promise.all([page.waitForURL('**/products/**', { timeout: 8000 }).catch(() => {}), links[0].click()]);
        entry.click = { href, pathname: new URL(page.url()).pathname, dialogOpen: await page.evaluate(() => !!document.querySelector('dialog[open]')) };
      }
    }
    await browser.close();
    if (entry.d1440 && entry.d1440.cards) {
      const m = await openPreview({ path: p, browserName: 'chromium', viewport: { width: 375, height: 812 }, contextOptions: { isMobile: true, hasTouch: true } });
      m.page.on('console', (x) => { if (x.type() === 'error') errs.push('375: ' + x.text()); });
      entry.how375 = await load(m.page);
      await m.page.waitForTimeout(600);
      entry.d375 = await dom(m.page);
      await m.page.evaluate(() => document.querySelector('[data-product-recommendations]').scrollIntoView({ block: 'center' }));
      await settle(m.page);
      entry.axe375 = slim(await new AxeBuilder({ page: m.page }).withTags(TAGS).analyze());
      await m.browser.close();
    }
    entry.errors = errs;
    res[p] = entry;
    console.log(p, JSON.stringify({ how: entry.how, cards: entry.d1440 && entry.d1440.cards, more: entry.d1440 && entry.d1440.more.length, manyCards: entry.d1440 && entry.d1440.sizes.filter((s) => s.many).length, axe1440: entry.axe1440 && entry.axe1440.length, axe375: entry.axe375 && entry.axe375.length, errors: errs.length }));
  }
  fs.writeFileSync(outDir + '/c1-recs.json', JSON.stringify(res, null, 1));
})().catch((e) => { console.error(e); process.exit(1); });
