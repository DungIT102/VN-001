/**
 * product-card-t06a.cjs — PRD-08 Task.06a AC-T06a-N1: slide 3..5 trong <template>, chen o lan hover/focus dau.
 * Chay tu tools/: export STORE_PASSWORD=... && MSYS_NO_PATHCONV=1 QA_BASE=http://127.0.0.1:9239 node qa/product-card-t06a.cjs <out.json>
 * Cac ve: a cau truc, b chen (1440 chuot / 375 Tab), c next x4 + naturalWidth, d hover lan 2, e the cung san pham (id_prefix dup),
 * f Section Rendering API + CDP listener, g JS tat. Chi Chromium.
 */
const fs = require('fs');
const { openPreview } = require('./preview.cjs');
const PATH = '/?view=qa-product-card';
const outFile = process.argv[2] || 'product-card-t06a.json';
const out = { console: [], a: {}, b1440: {}, b375: {}, c: {}, d: {}, e: {}, f: {}, g: {} };

const cardInfo = () => [...document.querySelectorAll('[data-product-card]')].map((c, i) => {
  const slides = [...c.querySelectorAll('.carousel__slide')];
  return {
    i, ready: c.hasAttribute('data-slides-ready'), slides: slides.length,
    perSlide: slides.map((s) => ({ img: s.querySelectorAll('img').length, tpl: s.querySelectorAll(':scope > template').length, alts: [...s.querySelectorAll('img')].map((x) => x.getAttribute('alt')) })),
    totalImgs: c.querySelectorAll('img').length,
  };
});
const cleanup = (page) => page.evaluate(() => { const n = document.querySelector('#NewsletterPopup, newsletter-popup'); if (n) n.remove(); });
const open = async (opts) => {
  const r = await openPreview({ path: PATH, browserName: 'chromium', ...opts });
  r.page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) out.console.push(m.type() + ': ' + m.text().slice(0, 200)); });
  r.page.on('pageerror', (e) => out.console.push('pageerror: ' + String(e).slice(0, 200)));
  return r;
};
const listeners = async (page) => {
  const cdp = await page.context().newCDPSession(page);
  const scripts = {};
  cdp.on('Debugger.scriptParsed', (s) => { scripts[s.scriptId] = s.url; });
  await cdp.send('Debugger.enable');
  const { result } = await cdp.send('Runtime.evaluate', { expression: 'document' });
  const { listeners: ls } = await cdp.send('DOMDebugger.getEventListeners', { objectId: result.objectId });
  const res = ls.filter((l) => ['pointerenter', 'focusin'].includes(l.type)).map((l) => ({ type: l.type, capture: l.useCapture, url: (scripts[l.scriptId] || '?').split('/').pop().split('?')[0] }));
  await cdp.detach();
  return res;
};
const withTpl = (infos) => infos.filter((c) => c.perSlide.some((s) => s.tpl));

(async () => {
  // ---- 1440 chuot: a, b, e, d, c ----
  {
    const { browser, page } = await open({ viewport: { width: 1440, height: 900 } });
    try {
      await cleanup(page);
      const before = await page.evaluate(cardInfo);
      out.a = { cards: before.length, summary: before.map((c) => ({ i: c.i, slides: c.slides, tpl: c.perSlide.map((s) => s.tpl).join(''), img: c.perSlide.map((s) => s.img).join(''), total: c.totalImgs, ready: c.ready })) };
      const idx = before.filter((c) => c.perSlide.some((s) => s.tpl)).map((c) => c.i);
      out.a.cardsWithTemplates = idx;
      const A = idx[0], B = idx[1], dup = before.length - 1;
      out.a.dupIndex = dup;
      const cards = page.locator('[data-product-card]');
      // e: hover the A, check dup (cung san pham, id_prefix khac) va B khong bi chen
      await cards.nth(A).scrollIntoViewIfNeeded();
      await cards.nth(A).hover();
      await page.waitForFunction((i) => document.querySelectorAll('[data-product-card]')[i].hasAttribute('data-slides-ready'), A);
      let after = await page.evaluate(cardInfo);
      out.b1440 = { card: A, ready: after[A].ready, perSlide: after[A].perSlide, total: after[A].totalImgs };
      out.e.afterHoverA = { dupReady: after[dup].ready, dupTpl: after[dup].perSlide.map((s) => s.tpl), dupSameProduct: null, otherBReady: B !== undefined ? after[B].ready : null, otherBtpl: B !== undefined ? after[B].perSlide.map((s) => s.tpl) : null };
      out.e.sameProduct = await page.evaluate(([a, d]) => { const cs = document.querySelectorAll('[data-product-card]'); const hs = (c) => (c.querySelector('a[href*="/products/"]') || {}).getAttribute && c.querySelector('a[href*="/products/"]').getAttribute('href'); return [hs(cs[a]), hs(cs[d])]; }, [A, dup]);
      // dup rieng
      await cards.nth(dup).scrollIntoViewIfNeeded();
      await cards.nth(dup).hover();
      await page.waitForFunction((i) => document.querySelectorAll('[data-product-card]')[i].hasAttribute('data-slides-ready'), dup);
      after = await page.evaluate(cardInfo);
      out.e.afterHoverDup = { dupReady: after[dup].ready, dupPerSlide: after[dup].perSlide.map((s) => [s.img, s.tpl]) };
      // d: hover lan 2 card A (roi chuot ra, vao lai)
      const snapImgs = after.map((c) => c.totalImgs);
      await cards.nth(A).scrollIntoViewIfNeeded();
      await page.mouse.move(2, 2);
      await cards.nth(A).hover();
      await page.mouse.move(2, 2);
      await cards.nth(A).hover();
      const after2 = await page.evaluate(cardInfo);
      out.d = { before: snapImgs.slice(0, 4), after: after2.map((c) => c.totalImgs).slice(0, 4), same: JSON.stringify(snapImgs) === JSON.stringify(after2.map((c) => c.totalImgs)) };
      // c: next x4 tren card A
      await cards.nth(A).hover();
      const next = cards.nth(A).locator('.carousel__next');
      const steps = [];
      for (let k = 1; k <= 4; k++) {
        await next.click();
        await page.waitForTimeout(0).catch(() => {});
        steps.push(k);
      }
      // cho slide 5 tai xong
      await page.waitForFunction((i) => { const s = document.querySelectorAll('[data-product-card]')[i].querySelectorAll('.carousel__slide'); const im = s[s.length - 1] && s[s.length - 1].querySelector('img'); return im && im.complete; }, A, { timeout: 10000 }).catch(() => {});
      out.c = await page.evaluate((i) => {
        const c = document.querySelectorAll('[data-product-card]')[i];
        const slides = [...c.querySelectorAll('.carousel__slide')];
        return { slides: slides.length, nw: slides.map((s) => [...s.querySelectorAll('img')].map((im) => ({ nw: im.naturalWidth, complete: im.complete }))), lastIdx: slides.length - 1,
          scrollLeft: (c.querySelector('.carousel__track') || {}).scrollLeft, ariaDisabledNext: (c.querySelector('.carousel__next') || {}).disabled ?? null };
      }, A);
      out.c.clicks = steps.length;
    } catch (e) { out.b1440.error = String(e).slice(0, 400); }
    await browser.close();
  }

  // ---- 375 Tab ----
  {
    const { browser, page } = await open({ viewport: { width: 375, height: 812 }, contextOptions: { isMobile: true, hasTouch: true } });
    try {
      await cleanup(page);
      const before = await page.evaluate(cardInfo);
      out.a.m375 = before.slice(0, 3).map((c) => ({ i: c.i, slides: c.slides, tpl: c.perSlide.map((s) => s.tpl).join(''), img: c.perSlide.map((s) => s.img).join('') }));
      const A = before.find((c) => c.perSlide.some((s) => s.tpl)).i;
      await page.evaluate((i) => { document.querySelectorAll('[data-product-card]')[i].scrollIntoView(); }, A);
      await page.evaluate(() => document.activeElement && document.activeElement.blur());
      // dat focus ngay truoc the (liên ket cuoi truoc the) roi Tab
      let hit = false, tabs = 0;
      await page.evaluate((i) => { const c = document.querySelectorAll('[data-product-card]')[i]; const t = document.createElement('button'); t.id = 'qa-before'; t.textContent = 'qa'; c.parentElement.insertBefore(t, c); t.focus(); }, A);
      const mid = await page.evaluate(cardInfo);
      out.b375.beforeTab = { ready: mid[A].ready, tpl: mid[A].perSlide.map((s) => s.tpl) };
      while (!hit && tabs < 8) {
        await page.keyboard.press('Tab'); tabs++;
        hit = await page.evaluate((i) => document.querySelectorAll('[data-product-card]')[i].contains(document.activeElement), A);
      }
      const after = await page.evaluate(cardInfo);
      out.b375 = { ...out.b375, tabs, card: A, ready: after[A].ready, perSlide: after[A].perSlide, otherReady: after.filter((c) => c.i !== A && c.ready).map((c) => c.i) };
    } catch (e) { out.b375.error = String(e).slice(0, 400); }
    await browser.close();
  }

  // ---- f: Section Rendering API ----
  {
    const { browser, page } = await open({ viewport: { width: 1440, height: 900 } });
    try {
      await cleanup(page);
      out.f.listenersBefore = await listeners(page);
      const sectionId = await page.evaluate(() => { const s = document.querySelector('[data-product-card]').closest('.shopify-section'); return s && s.id.replace('shopify-section-', ''); });
      out.f.sectionId = sectionId;
      const origin = new URL(page.url()).origin;
      const html = await page.evaluate(async ([sid]) => { const r = await fetch('/?view=qa-product-card&sections=' + sid); const j = await r.json(); return { status: r.status, html: j[sid] }; }, [sectionId]);
      out.f.fetchStatus = html.status; out.f.htmlLen = (html.html || '').length;
      await page.evaluate(([sid, h]) => { const el = document.getElementById('shopify-section-' + sid); const d = document.createElement('div'); d.innerHTML = h; const n = d.querySelector('.shopify-section') || d.firstElementChild; el.outerHTML = n.outerHTML; }, [sectionId, html.html]);
      const fresh = await page.evaluate(cardInfo);
      out.f.freshTplCards = fresh.filter((c) => c.perSlide.some((s) => s.tpl)).length;
      const cards = page.locator('[data-product-card]');
      const A = fresh.find((c) => c.perSlide.some((s) => s.tpl)).i;
      await cards.nth(A).scrollIntoViewIfNeeded();
      await cards.nth(A).hover();
      await page.waitForFunction((i) => document.querySelectorAll('[data-product-card]')[i].hasAttribute('data-slides-ready'), A);
      const after = await page.evaluate(cardInfo);
      out.f.afterHover = { card: A, perSlide: after[A].perSlide.map((s) => [s.img, s.tpl, s.alts.join('|')]) };
      out.f.listenersAfter = await listeners(page);
    } catch (e) { out.f.error = String(e).slice(0, 400); }
    await browser.close();
  }

  // ---- g: JS tat ----
  {
    const { browser, page } = await open({ viewport: { width: 1440, height: 900 }, contextOptions: { javaScriptEnabled: false } });
    try {
      out.g.url = page.url();
      out.g.data = await page.evaluate(() => {
        const cs = [...document.querySelectorAll('[data-product-card]')];
        const vis = (e) => { const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0; };
        return cs.slice(0, 3).map((c) => {
          const sl = [...c.querySelectorAll('.carousel__slide')];
          return { slides: sl.length, imgPerSlide: sl.map((s) => s.querySelectorAll('img').length), tpl: sl.map((s) => s.querySelectorAll(':scope > template').length), visibleArrows: [...c.querySelectorAll('.carousel__prev, .carousel__next, .carousel__controls button')].filter(vis).length };
        });
      }).catch(async () => 'evaluate unavailable');
    } catch (e) { out.g.error = String(e).slice(0, 400); }
    if (typeof out.g.data === 'string' || !out.g.data) {
      // JS tat: evaluate co the bi chan -> doc HTML tu content()
      const html = await (async () => { try { return await out.page?.content(); } catch { return null; } })();
    }
    await browser.close();
  }
  fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
})().catch((e) => { out.fatal = String(e).slice(0, 500); fs.writeFileSync(outFile, JSON.stringify(out, null, 1)); console.log(JSON.stringify(out, null, 1)); process.exit(1); });
