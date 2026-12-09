/**
 * product-card-c1.cjs — PRD-08 C1 nghiem thu tich hop.
 *  i1 (chromium 1440): gio trong -> Add x2, so drawer (data-key, [data-quantity-field]) vs /cart.js luc mo va sau 1 s; anh drawer vao outDir.
 *  i2 (firefox 1440): (a) anh 2 hover/focus-within + reducedMotion, (b) carousel >=3 anh (the chua cham): mui ten, slide lười, khong autoplay, (c) console/4xx.
 * Chay tu tools/: export STORE_PASSWORD=... QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1; node qa/product-card-c1.cjs <i1|i2> <out.json> [outDir]
 */
const fs = require('fs');
const path = require('path');
const { openPreview } = require('./preview.cjs');
const mode = process.argv[2] || 'i1';
const outFile = process.argv[3];
const outDir = process.argv[4] || path.dirname(outFile || '.');
const PATH = '/?view=qa-product-card';
const watch = (page, out) => {
  out.console = []; out.failed = [];
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) out.console.push(m.type() + ': ' + m.text().slice(0, 200)); });
  page.on('pageerror', (e) => out.console.push('pageerror: ' + String(e).slice(0, 200)));
  page.on('response', (r) => { if (r.status() >= 400) out.failed.push(r.status() + ' ' + r.url()); });
};
const noPopup = (page) => page.evaluate(() => { const n = document.querySelector('#NewsletterPopup, newsletter-popup'); if (n) n.remove(); });

async function i1() {
  const out = { ac: 'C1-I1', engine: 'chromium', rounds: [] };
  const { browser, context, page } = await openPreview({ path: PATH, browserName: 'chromium', viewport: { width: 1440, height: 900 } });
  try {
    watch(page, out);
    const origin = new URL(page.url()).origin;
    await noPopup(page);
    await context.request.post(origin + '/cart/clear.js');
    out.cartStart = (await (await context.request.get(origin + '/cart.js')).json()).item_count;
    const form = page.locator('form[data-product-card-form]').first();
    const btn = form.locator('button[type=submit]');
    const card = page.locator('.product-card:has(form[data-product-card-form])').first();
    out.variantId = await form.locator('[name=id]').inputValue();
    const snap = () => page.evaluate(() => ({
      lines: document.querySelectorAll('cart-drawer [data-key]').length,
      qty: [...document.querySelectorAll('cart-drawer [data-quantity-field]')].map((i) => Number(i.value)),
      text: (document.querySelector('cart-drawer dialog') || {}).innerText ? document.querySelector('cart-drawer dialog').innerText.replace(/\s+/g, ' ').slice(0, 300) : null,
    }));
    const cart = async () => { const c = await (await context.request.get(origin + '/cart.js')).json(); return { item_count: c.item_count, lines: c.items.length, qty: c.items.map((i) => i.quantity) }; };
    for (const n of [1, 2]) {
      const r = { round: n };
      await card.scrollIntoViewIfNeeded(); await card.hover();
      await btn.click();
      await page.locator('cart-drawer dialog[open]').waitFor({ timeout: 5000 });
      r.drawerAtOpen = await snap();
      r.cartAtOpen = await cart();
      await page.screenshot({ path: path.join(outDir, `c1-i1-round${n}-open.png`) });
      await page.waitForTimeout(1000); // AC: "sau 1 s"
      r.drawerAfter1s = await snap();
      r.cartAfter1s = await cart();
      await page.screenshot({ path: path.join(outDir, `c1-i1-round${n}-1s.png`) });
      const match = (d, c) => d.lines === c.lines && d.qty.join() === c.qty.join();
      r.matchAtOpen = match(r.drawerAtOpen, r.cartAtOpen); r.matchAfter1s = match(r.drawerAfter1s, r.cartAfter1s);
      out.rounds.push(r);
      await page.keyboard.press('Escape');
      await page.locator('cart-drawer dialog[open]').waitFor({ state: 'detached', timeout: 3000 }).catch(() => {});
    }
  } catch (e) { out.error = String(e).slice(0, 400); }
  await browser.close();
  return out;
}

async function i2() {
  const out = { ac: 'C1-I2', engine: 'firefox' };
  const { browser, page } = await openPreview({ path: PATH, browserName: 'firefox', viewport: { width: 1440, height: 900 } });
  try {
    watch(page, out);
    await noPopup(page);
    const cards = await page.evaluate(() => [...document.querySelectorAll('[data-product-card]')].map((c, i) => ({
      i, secondary: !!c.querySelector('.product-card__image--secondary'), slides: c.querySelectorAll('.carousel__slide').length,
      slideImgs: c.querySelectorAll('.carousel__slide img').length, carousel: !!c.querySelector('.product-card__carousel'),
    })));
    out.cards = cards;
    const op = (c) => c.evaluate((el) => {
      const cs = (e) => e && getComputedStyle(e);
      const s = el.querySelector('.product-card__image--secondary'); const p = el.querySelector('.product-card__image--primary') || el.querySelector('.product-card__image');
      return { primary: cs(p) && cs(p).opacity, secondary: cs(s) && cs(s).opacity, secTransition: cs(s) && cs(s).transitionDuration };
    });
    const secOp = (i, v) => page.waitForFunction(([k, val]) => getComputedStyle(document.querySelectorAll('[data-product-card]')[k].querySelector('.product-card__image--secondary')).opacity === val, [i, v], { timeout: 3000 }).catch(() => {});
    // (a): the 0
    const sec = cards.find((c) => c.secondary);
    out.a = { cardIndex: sec ? sec.i : null, selector: '[data-product-card] .product-card__image--secondary / --primary' };
    if (sec) {
      const card = page.locator('[data-product-card]').nth(sec.i);
      await card.scrollIntoViewIfNeeded(); await page.mouse.move(0, 0);
      out.a.idle = await op(card);
      await card.hover(); await secOp(sec.i, '1'); out.a.hover = await op(card);
      await page.mouse.move(0, 0); await secOp(sec.i, '0'); out.a.idleAgain = await op(card);
      await card.locator('a').first().focus(); await secOp(sec.i, '1'); out.a.focus = await op(card);
      out.a.focusedTag = await page.evaluate(() => document.activeElement.tagName + '.' + document.activeElement.className);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      out.a.reduced = await op(card);
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.evaluate(() => document.activeElement && document.activeElement.blur()); await page.mouse.move(0, 0);
    }
    // (b): the chua cham, nhieu slide nhat
    const multi = cards.filter((c) => c.slides >= 3 && c.carousel && c.i !== (sec ? sec.i : -1)).sort((a, b) => b.slides - a.slides)[0];
    out.b = { cardIndex: multi ? multi.i : null };
    if (!multi) out.b.note = 'fixture thieu the co >= 3 anh (carousel)';
    else {
      const card = page.locator('[data-product-card]').nth(multi.i);
      await card.scrollIntoViewIfNeeded(); await page.mouse.move(0, 0);
      const imgs = () => card.locator('.carousel__slide img').count();
      const tmpls = () => card.locator('.carousel__slide > template').count();
      const ctl = () => card.locator('.carousel__controls').evaluate((e) => ({ opacity: getComputedStyle(e).opacity, pe: getComputedStyle(e).pointerEvents }));
      const ctlOp = (v) => page.waitForFunction(([k, val]) => getComputedStyle(document.querySelectorAll('[data-product-card]')[k].querySelector('.carousel__controls')).opacity === val, [multi.i, v], { timeout: 3000 }).catch(() => {});
      const settle = () => page.waitForFunction((k) => { const t = document.querySelectorAll('[data-product-card]')[k].querySelector('.carousel__slide').parentElement; const v = t.scrollTop; if (window.__lv === v) window.__n = (window.__n || 0) + 1; else { window.__n = 0; window.__lv = v; } return window.__n >= 8; }, multi.i, { polling: 100, timeout: 6000 }).catch(() => {});
      const pos = () => card.locator('.carousel__slide').first().evaluate((s) => { const t = s.parentElement; return { scrollTop: Math.round(t.scrollTop), scrollLeft: Math.round(t.scrollLeft), clientH: t.clientHeight, scrollH: t.scrollHeight }; });
      out.b.slidesBefore = await card.locator('.carousel__slide').count(); out.b.imgsBefore = await imgs(); out.b.templatesBefore = await tmpls();
      out.b.controlsIdle = await ctl();
      await card.hover();
      await page.waitForFunction((k) => document.querySelectorAll('[data-product-card]')[k].hasAttribute('data-slides-ready'), multi.i, { timeout: 3000 }).catch(() => {});
      out.b.slidesAfter = await card.locator('.carousel__slide').count(); out.b.imgsAfter = await imgs(); out.b.templatesAfter = await tmpls();
      await ctlOp('1'); out.b.controlsHover = await ctl();
      await settle(); out.b.posBefore = await pos();
      await card.locator('.carousel__next').click();
      await page.waitForFunction((k) => document.querySelectorAll('[data-product-card]')[k].querySelector('.carousel__slide').parentElement.scrollTop > 5, multi.i, { timeout: 4000 }).catch(() => {});
      await settle(); out.b.posAfterNext = await pos();
      out.b.nextMoved = out.b.posAfterNext.scrollTop !== out.b.posBefore.scrollTop || out.b.posAfterNext.scrollLeft !== out.b.posBefore.scrollLeft;
      await page.mouse.move(0, 0); await page.evaluate(() => document.activeElement && document.activeElement.blur());
      await settle(); out.b.posRest = await pos();
      await page.waitForTimeout(4000); // AC: 4 s khong tuong tac
      out.b.posRest4s = await pos();
      out.b.autoplay = out.b.posRest.scrollTop !== out.b.posRest4s.scrollTop || out.b.posRest.scrollLeft !== out.b.posRest4s.scrollLeft;
      out.b.controlsIdleAfter = await ctl();
      await card.locator('a').first().focus(); await ctlOp('1'); out.b.controlsFocus = await ctl();
    }
  } catch (e) { out.error = String(e).slice(0, 400); }
  await browser.close();
  return out;
}

(async () => {
  const out = mode === 'i1' ? await i1() : await i2();
  if (outFile) fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
})();
