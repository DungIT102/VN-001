/**
 * product-card-t06a-fix1.cjs — PRD-08 T06a FIX1: (a) product-card.js nap cho moi the co template slide + chen slide the options (1440 hover / 375 Tab);
 * (N2) thoi gian tu hover dau toi anh 2 opacity 1 + naturalWidth>0 (the 1 eager, the hang duoi lazy).
 * export STORE_PASSWORD=... && MSYS_NO_PATHCONV=1 QA_BASE=http://127.0.0.1:9239 node qa/product-card-t06a-fix1.cjs <out.json>
 */
const fs = require('fs');
const { openPreview } = require('./preview.cjs');
const PATH = '/?view=qa-product-card';
const out = { console: [], a: {}, n2: {} };
const outFile = process.argv[2] || 'product-card-t06a-fix1.json';
const open = async (opts) => {
  const r = await openPreview({ path: PATH, browserName: 'chromium', ...opts });
  r.page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) out.console.push(m.type() + ': ' + m.text().slice(0, 200)); });
  await r.page.evaluate(() => { const n = document.querySelector('#NewsletterPopup, newsletter-popup'); if (n) n.remove(); });
  return r;
};
const inspect = (page, idx) => page.evaluate((i) => {
  const c = document.querySelectorAll('[data-product-card]')[i];
  const sl = [...c.querySelectorAll('.carousel__slide')];
  return { ready: c.hasAttribute('data-slides-ready'), slides: sl.length,
    s345: sl.slice(2).map((s) => ({ img: s.querySelectorAll('img').length, alts: [...s.querySelectorAll('img')].map((x) => x.getAttribute('alt')), tpl: s.querySelectorAll('template').length })) };
}, idx);
(async () => {
  let r = await open({ viewport: { width: 1440, height: 900 } });
  const page = r.page;
  out.a.scriptTags = await page.evaluate(() => [...document.querySelectorAll('script[src]')].map((s) => s.src.split('?')[0].split('/').pop()).filter((s) => /product-card/.test(s)));
  const cards = await page.evaluate(() => [...document.querySelectorAll('[data-product-card]')].map((c, i) => ({ i, tplSlides: c.querySelectorAll('.carousel__slide > template').length, opt: !!c.closest('[data-qa-options-carousel]'), handle: (c.closest('[data-qa-product]') || {}).dataset?.qaProduct })));
  out.a.cards = cards;
  out.a.cardsWithTemplate = cards.filter((c) => c.tplSlides).length;
  const targets = [...new Set([...cards.filter((c) => c.opt).map((c) => c.i), 10, 11])];
  out.a.targets = targets;
  out.a.h1440 = {};
  for (const i of targets) {
    const c = page.locator('[data-product-card]').nth(i);
    const before = await inspect(page, i);
    await c.scrollIntoViewIfNeeded(); await c.hover();
    await page.waitForFunction((k) => document.querySelectorAll('[data-product-card]')[k].hasAttribute('data-slides-ready'), i, { timeout: 3000 }).catch(() => {});
    out.a.h1440[i] = { before, after: await inspect(page, i) };
  }
  await r.browser.close();
  r = await open({ viewport: { width: 375, height: 800 }, hasTouch: true, isMobile: true });
  const p2 = r.page; out.a.t375 = {};
  const optIdx = cards.filter((c) => c.opt).map((c) => c.i);
  for (const i of optIdx) {
    const before = await inspect(p2, i);
    await p2.evaluate(() => { document.activeElement && document.activeElement.blur(); window.scrollTo(0, 0); });
    let found = false;
    for (let k = 0; k < 400 && !found; k++) {
      await p2.keyboard.press('Tab');
      found = await p2.evaluate((n) => { const c = document.querySelectorAll('[data-product-card]')[n]; return c.contains(document.activeElement); }, i);
    }
    await p2.waitForFunction((k) => document.querySelectorAll('[data-product-card]')[k].hasAttribute('data-slides-ready'), i, { timeout: 3000 }).catch(() => {});
    out.a.t375[i] = { tabbedIn: found, before, after: await inspect(p2, i) };
  }
  await r.browser.close();
  out.n2 = { network: 'khong throttle, proxy local', runs: [] };
  for (const idx of [0, 8]) {
    r = await open({ viewport: { width: 1440, height: 900 } });
    const pg = r.page;
    const c = pg.locator('[data-product-card]').nth(idx);
    await c.scrollIntoViewIfNeeded();
    await pg.evaluate((n) => {
      const card = document.querySelectorAll('[data-product-card]')[n];
      const im = card.querySelector('.product-card__image--secondary');
      window.__m = new Promise((res) => {
        card.addEventListener('pointerenter', () => {
          const t0 = performance.now(); let tOp = null, tNw = null;
          (function tick() {
            const now = performance.now() - t0;
            if (tOp === null && parseFloat(getComputedStyle(im).opacity) >= 0.999) tOp = now;
            if (tNw === null && im.naturalWidth > 0) tNw = now;
            if (tOp !== null && tNw !== null) return res({ opacity1: tOp, naturalWidth: tNw, both: Math.max(tOp, tNw), nw: im.naturalWidth });
            if (now > 3000) return res({ timeout: true, opacity1: tOp, naturalWidth: tNw });
            requestAnimationFrame(tick);
          })();
        }, { once: true });
      });
      window.__pre = { nw: im.naturalWidth, complete: im.complete, op: getComputedStyle(im).opacity, loading: im.getAttribute('loading') };
    }, idx);
    const box = await c.boundingBox();
    await pg.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    const m = await pg.evaluate(() => window.__m); m.pre = await pg.evaluate(() => window.__pre); m.card = idx;
    out.n2.runs.push(m);
    await r.browser.close();
  }
  out.console = [...new Set(out.console)];
  fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
  console.log(JSON.stringify({ a: { scripts: out.a.scriptTags, withTpl: out.a.cardsWithTemplate, targets: out.a.targets }, n2: out.n2, console: out.console }));
  const sum = (o) => Object.entries(o).map(([i, v]) => i + ' tabbed=' + v.tabbedIn + ' ready=' + v.after.ready + ' ' + JSON.stringify(v.after.s345) + ' beforeTpl=' + JSON.stringify(v.before.s345.map((s) => s.tpl)));
  console.log(sum(out.a.h1440).join('\n')); console.log(sum(out.a.t375).join('\n'));
})();
