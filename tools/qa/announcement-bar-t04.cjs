// GHI CHU: chuot dua ve (5, 890) (ngoai moi thanh). Truoc day (2, 2) nam tren bar1 (thanh dau trang) -> f.hover=true -> autoplay bar1 bi dung, bao sai.
// PRD-03 Task.04 functional QA cho section announcement-bar (N1, N2, can giua doc).
// Chay tu tools/: STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/announcement-bar-t04.cjs "/?view=qa-announcement-bar" [chromium|firefox|webkit] [parts=all|n1|n2|center]
// Fixture: thanh carousel thu 1 (bar 1) = 3 slide, slide 2 chu dai, interval 5s; thanh carousel thu 2 (bar 2) = 5 slide, interval 3s.
// In JSON {pass,fail,detail}. Autoplay mat ~60 s. Chromium dem listener document/window qua CDP.
const { openPreview } = require('./preview.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const [path = '/?view=qa-announcement-bar', browserName = 'chromium', parts = 'all'] = process.argv.slice(2);
  const want = (p) => parts === 'all' || parts === p;
  const out = { engine: browserName, pass: [], fail: [], detail: {} };
  const ok = (n, c, i) => { (c ? out.pass : out.fail).push(n); if (i !== undefined) out.detail[n] = i; };
  const errors = [];
  const hook = (page) => { page.setDefaultTimeout(5000); page.on('pageerror', (e) => errors.push('pageerror: ' + e)); page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errors.push(m.type() + ': ' + m.text()); }); };
  const open = async (ctx = {}) => { const r = await openPreview({ path, browserName, viewport: { width: 1440, height: 900 }, contextOptions: ctx }); hook(r.page); await r.page.waitForSelector('.announcement-bar carousel-slider'); return r; };
  // i=1 -> thanh carousel dau, i=2 -> thanh carousel thu hai (bo qua thanh don)
  const bar = (page, i) => page.locator('.announcement-bar:has(carousel-slider)').nth(i - 1);
  const idx = (page, i) => bar(page, i).locator('carousel-slider').evaluate((e) => e.index);

  let { browser, page } = await open();
  out.detail.step0 = await page.evaluate(() => { const s = document.querySelector('.announcement-bar__slide'); const c = getComputedStyle(s); return { alignContent: c.alignContent, display: c.display }; });
  ok('B0 align-content=center', out.detail.step0.alignContent === 'center', out.detail.step0);
  out.detail.bars = await page.evaluate(() => [null, ...[...document.querySelectorAll('.announcement-bar')].filter((b) => b.querySelector('carousel-slider')).map((b) => ({ slides: b.querySelectorAll('.announcement-bar__slide').length, dlg: b.querySelector('dialog').id, interval: b.querySelector('carousel-slider').dataset.interval }))]);

  if (want('n1')) {
    const goto = async (i, k) => {
      const b = bar(page, i); await b.scrollIntoViewIfNeeded(); await page.mouse.move(5, 890);
      for (let g = 0; g < 8 && (await idx(page, i)) !== k; g++) { await b.locator('.carousel__next').click(); await sleep(450); }
      await page.mouse.move(720, 450);
      return (await idx(page, i)) === k;
    };
    const chev = (i, k) => bar(page, i).locator('.announcement-bar__slide').nth(k).locator('.announcement-bar__more');
    const state = (pg) => pg.evaluate(() => ({ open: [...document.querySelectorAll('.announcement-bar dialog')].filter((d) => d.open).map((d) => d.id), ae: document.activeElement && (document.activeElement.closest('.announcement-bar__slide') ? 'slide:' + document.activeElement.closest('.announcement-bar__slide').dataset.blockId + ':' + document.activeElement.className : document.activeElement.tagName + '.' + document.activeElement.className) }));
    for (const i of [1, 2]) {
      const dlgId = out.detail.bars[i].dlg;
      for (const k of [0, 2]) {
        for (const how of ['mouse', 'enter', 'space']) {
          for (const closeBy of ['esc', 'button']) {
            const name = `N1 bar${i} slide${k + 1} ${how}/${closeBy}`;
            try {
              const reached = await goto(i, k);
              const c = chev(i, k);
              if (how === 'mouse') await c.click(); else { await c.focus(); await page.keyboard.press(how === 'enter' ? 'Enter' : 'Space'); }
              await page.locator('#' + dlgId).waitFor({ state: 'visible', timeout: 3000 });
              const st = await state(page);
              const items = await page.locator('#' + dlgId + ' .announcement-bar__list-item').evaluateAll((l) => l.map((x) => (x.querySelector('.announcement-bar__list-heading') || {}).textContent));
              const expected = await bar(page, i).locator('.announcement-bar__slide .announcement-bar__heading').evaluateAll((l) => l.map((x) => x.textContent));
              const mark = await c.evaluate((e) => e.closest('.announcement-bar__slide').dataset.blockId);
              if (closeBy === 'esc') await page.keyboard.press('Escape'); else await page.locator('#' + dlgId + ' .overlay-dialog__close').click();
              await page.locator('#' + dlgId).waitFor({ state: 'hidden', timeout: 3000 });
              const after = await state(page);
              const same = await c.evaluate((e) => e === document.activeElement);
              ok(name, reached && st.open.length === 1 && st.open[0] === dlgId && JSON.stringify(items) === JSON.stringify(expected) && same && after.open.length === 0, { items, expected, openCount: st.open, focusAfter: after.ae, mark, focusOnClickedChevron: same });
            } catch (e) { ok(name, false, String(e).slice(0, 300)); await page.keyboard.press('Escape').catch(() => {}); }
          }
        }
      }
    }
    try {
      await goto(1, 0); await chev(1, 0).click(); await sleep(300);
      const s2 = await state(page); ok('N1 2 instance: chi dialog bar1 mo', s2.open.length === 1 && s2.open[0] === out.detail.bars[1].dlg, s2);
      await page.keyboard.press('Escape');
    } catch (e) { ok('N1 2 instance', false, String(e).slice(0, 300)); }
    out.detail.dupIds = await page.evaluate(() => { const ids = [...document.querySelectorAll('[id]')].map((e) => e.id); return ids.filter((x, i) => ids.indexOf(x) !== i); });
    ok('N1 id khong trung', out.detail.dupIds.length === 0, out.detail.dupIds);
    ok('N1 moi bar dung <=1 dialog', await page.evaluate(() => [...document.querySelectorAll('.announcement-bar')].every((b) => b.querySelectorAll('dialog').length <= 1)));
  }

  if (want('center')) {
    const bi = 1; const b = bar(page, bi);
    await b.scrollIntoViewIfNeeded(); await page.mouse.move(720, 450);
    const meas = () => b.evaluate((bb) => {
      const tr = bb.querySelector('.carousel__track').getBoundingClientRect();
      return [...bb.querySelectorAll('.announcement-bar__slide')].map((s) => { const r = s.getBoundingClientRect(); const it = s.querySelector('.announcement-bar__item'); const ch = s.querySelector('.announcement-bar__more').getBoundingClientRect(); const range = document.createRange(); range.selectNodeContents(it); const rr = range.getBoundingClientRect(); return { slideH: r.height, slideMid: r.top + r.height / 2, textMid: rr.top + rr.height / 2, textH: rr.height, chevMid: ch.top + ch.height / 2, trackH: tr.height, barH: bb.getBoundingClientRect().height }; });
    });
    const heights = [];
    for (let k = 0; k < 3; k++) {
      for (let g = 0; g < 8 && (await idx(page, bi)) !== k; g++) { await b.locator('.carousel__next').click(); await sleep(450); }
      await sleep(300); const m = await meas(); heights.push(Math.round(m[0].barH * 100) / 100);
      out.detail['centerAtSlide' + (k + 1)] = m.map((x) => ({ dText: +(x.textMid - x.slideMid).toFixed(2), dChev: +(x.chevMid - x.slideMid).toFixed(2), slideH: +x.slideH.toFixed(2), textH: +x.textH.toFixed(2) }));
    }
    out.detail.barHeights = heights;
    ok('C bar height const khi chuyen slide', new Set(heights).size === 1, heights);
    const m = out.detail.centerAtSlide1;
    ok('C tam doc chu = tam slide (+-1px), moi slide', m.every((x) => Math.abs(x.dText) <= 1), m);
    ok('C slide ngan (1,3) thap hon slide dai (2): slide co gian bang track', m[0].textH < m[1].textH, { textH: m.map((x) => x.textH) });
    ok('C chevron cung tam slide (+-1px)', m.every((x) => Math.abs(x.dChev) <= 1), m.map((x) => x.dChev));
  }

  if (want('n2')) {
    const watch = (i) => bar(page, i).locator('carousel-slider').evaluate((el) => { window.__w = []; let l = el.index; clearInterval(window.__wi); window.__wi = setInterval(() => { if (el.index !== l) { l = el.index; window.__w.push({ t: performance.now(), idx: l }); } }, 30); });
    const log = () => page.evaluate(() => window.__w);
    for (const i of [1, 2]) {
      const expMs = parseInt(out.detail.bars[i].interval, 10);
      await bar(page, i).scrollIntoViewIfNeeded(); await page.mouse.move(5, 890); await sleep(600);
      await watch(i); await sleep(expMs * 3 + 1500);
      const l = await log(); const gaps = l.slice(1).map((e, k) => Math.round(e.t - l[k].t));
      ok(`N2 bar${i} autoplay interval ${expMs}ms (+-400)`, l.length >= 2 && gaps.every((g) => Math.abs(g - expMs) < 400), { expMs, idxs: l.map((e) => e.idx), gaps });
      await bar(page, i).locator('.carousel__pause').click(); await page.mouse.move(5, 890);
      const att = await bar(page, i).locator('carousel-slider').evaluate((e) => ({ paused: e.hasAttribute('data-paused'), label: e.querySelector('.carousel__pause').getAttribute('aria-label') }));
      const n0 = (await log()).length; await sleep(expMs * 2 + 1500); const n1 = (await log()).length;
      ok(`N2 bar${i} pause dung autoplay`, att.paused && n1 === n0, { att, n0, n1 });
      await bar(page, i).locator('.carousel__pause').click(); await page.mouse.move(5, 890); await sleep(expMs + 1500);
      ok(`N2 bar${i} play chay lai`, (await log()).length > n1, { n: (await log()).length });
      await page.evaluate(() => clearInterval(window.__wi));
    }
    await bar(page, 1).scrollIntoViewIfNeeded();
    for (const k of [2, 1, 0]) {
      await bar(page, 1).locator('.announcement-bar__slide').nth(k).evaluate((s) => s.dispatchEvent(new CustomEvent('shopify:block:select', { bubbles: true })));
      await sleep(700);
      const r = await bar(page, 1).evaluate((b, k) => { const t = b.querySelector('.carousel__track').getBoundingClientRect(); const s = b.querySelectorAll('.announcement-bar__slide')[k].getBoundingClientRect(); const ov = Math.min(t.right, s.right) - Math.max(t.left, s.left); return { idx: b.querySelector('carousel-slider').index, visibleRatio: +(ov / s.width).toFixed(2), paused: b.querySelector('carousel-slider').hasAttribute('data-paused') }; }, k);
      ok(`N2 block:select slide${k + 1} hien dung`, r.idx === k && r.visibleRatio >= 0.95, r);
    }
    const idxSel = await idx(page, 1); await sleep(7000);
    ok('N2 sau block:select autoplay khong tu doi (sel)', (await idx(page, 1)) === idxSel, idxSel);
    await page.evaluate(() => document.querySelector('.announcement-bar:has(carousel-slider) .announcement-bar__slide').dispatchEvent(new CustomEvent('shopify:block:deselect', { bubbles: true })));
    let session;
    const count = async () => {
      if (browserName !== 'chromium') return null;
      const get = async (expr) => { const { result } = await session.send('Runtime.evaluate', { expression: expr }); const { listeners } = await session.send('DOMDebugger.getEventListeners', { objectId: result.objectId }); return listeners.length; };
      return { document: await get('document'), window: await get('window') };
    };
    if (browserName === 'chromium') session = await page.context().newCDPSession(page);
    const before = await count(); errors.length = 0;
    const secSel = '.shopify-section:has(.announcement-bar carousel-slider)';
    const counts = [];
    for (let n = 0; n < 3; n++) {
      await page.evaluate((sel) => { document.querySelectorAll(sel).forEach((s) => { s.dispatchEvent(new CustomEvent('shopify:section:unload', { bubbles: true })); }); }, secSel);
      await page.evaluate((sel) => { document.querySelectorAll(sel).forEach((s) => { const html = s.outerHTML; s.outerHTML = html; }); }, secSel);
      await sleep(500);
      await page.evaluate((sel) => document.querySelectorAll(sel).forEach((s) => s.dispatchEvent(new CustomEvent('shopify:section:load', { bubbles: true }))), secSel);
      counts.push(await count());
    }
    ok('N2 listener document/window khong tang sau outerHTML x3', browserName !== 'chromium' ? true : counts.every((c) => c.document === before.document && c.window === before.window), { before, counts, note: browserName !== 'chromium' ? 'CDP chi Chromium; engine nay chi kiem hoat dong lai + console' : '' });
    await bar(page, 1).scrollIntoViewIfNeeded(); await page.mouse.move(5, 890);
    const i0 = await idx(page, 1); await bar(page, 1).locator('.carousel__next').click(); await sleep(600);
    ok('N2 sau outerHTML next van chay', (await idx(page, 1)) === (i0 + 1) % 3, { i0, now: await idx(page, 1) });
    await page.evaluate(() => document.activeElement && document.activeElement.blur()); await page.mouse.move(5, 890); await sleep(1000); const a0 = await idx(page, 1); await sleep(6500);
    ok('N2 sau outerHTML autoplay chay lai', (await idx(page, 1)) !== a0, { a0, now: await idx(page, 1) });
    await bar(page, 1).locator('.announcement-bar__slide').nth(0).evaluate((s) => s.dispatchEvent(new CustomEvent('shopify:block:select', { bubbles: true }))); await sleep(600);
    ok('N2 sau outerHTML block:select van dung', (await idx(page, 1)) === 0);
    ok('N2 console 0 loi/canh bao (tu luc bat dau outerHTML)', errors.length === 0, errors.slice());
    await browser.close();
    ({ browser, page } = await open({ reducedMotion: 'reduce' }));
    for (const i of [1, 2]) {
      await bar(page, i).scrollIntoViewIfNeeded(); await page.mouse.move(5, 890); await watch(i);
      const ms = parseInt(out.detail.bars[i].interval, 10); await sleep(ms * 2 + 2500);
      const l = await log(); const att = await bar(page, i).locator('carousel-slider').evaluate((e) => ({ paused: e.hasAttribute('data-paused'), label: e.querySelector('.carousel__pause').getAttribute('aria-label') }));
      ok(`N2 reduced-motion bar${i} 0 tu chay`, l.length === 0 && att.paused, { l, att });
    }
  }
  out.detail.errors = errors;
  console.log(JSON.stringify(out, null, 1));
  await browser.close().catch(() => {});
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
