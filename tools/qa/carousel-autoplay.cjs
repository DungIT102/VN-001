/**
 * carousel-autoplay.cjs — Carousel Task.04: autoplay, pause/play, hover, focus, tab hidden, ra viewport,
 * reduced-motion, designMode, block/section select, 2 instance, thay outerHTML.
 * Chay tu tools/:  STORE_PASSWORD=... node qa/carousel-autoplay.cjs "/?view=qa-carousel" [chromium|firefox|webkit]
 * Dung carousel-slider co data-autoplay dau tien (A) va thu hai (B) tren trang. In JSON {pass,fail,detail}. Mat ~100 s.
 */
const { openPreview } = require('./preview.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const SNAP = (el) => ({
  paused: el.hasAttribute('data-paused'),
  live: el.querySelector('.carousel__track').getAttribute('aria-live'),
  label: el.querySelector('.carousel__pause').getAttribute('aria-label'),
  idx: el.index,
});

(async () => {
  const [path = '/?view=qa-carousel', browserName = 'chromium'] = process.argv.slice(2);
  const out = { pass: [], fail: [], detail: {} };
  const ok = (name, cond, info) => { (cond ? out.pass : out.fail).push(name); if (info !== undefined) out.detail[name] = info; };
  const errors = [];

  async function open(contextOptions, init) {
    const r = await openPreview({ path, browserName, viewport: { width: 1440, height: 900 }, contextOptions });
    r.page.on('pageerror', (e) => errors.push(String(e)));
    // Thanh thong bao that o header cung tu chay: go no de carousel dau tien la cua trang thu (2026-12-24)
    await r.page.context().addInitScript(() => document.addEventListener('DOMContentLoaded', () => document.querySelectorAll('[id*="announcement-bar-carousel"]').forEach((bar) => bar.remove())));
    if (init) await r.page.context().addInitScript(init);
    await r.page.reload({ waitUntil: 'load' });
    await r.page.waitForSelector('carousel-slider[data-autoplay] .carousel__pause');
    return r;
  }
  // gan bo ghi thoi diem doi slide vao window.__log[i]
  const track = (page) => page.evaluate(() => {
    window.__log = [];
    document.querySelectorAll('carousel-slider[data-autoplay]').forEach((el, i) => {
      let last = el.index; setInterval(() => { if (el.index !== last) { last = el.index; window.__log.push({ i, t: performance.now(), idx: last }); } }, 40);
    });
  });
  const log = (page, i) => page.evaluate((i) => window.__log.filter((e) => e.i === i).map((e) => Math.round(e.t)), i);
  const snap = (page, i) => page.evaluate(([i, f]) => (new Function('el', 'return (' + f + ')(el)'))(document.querySelectorAll('carousel-slider[data-autoplay]')[i]), [i, SNAP.toString()]);
  const A = (page) => page.locator('carousel-slider[data-autoplay]').nth(0);
  const B = (page) => page.locator('carousel-slider[data-autoplay]').nth(1);
  const center = async (page, loc) => { await loc.scrollIntoViewIfNeeded(); await loc.evaluate((e) => e.scrollIntoView({ block: 'center' })); };

  // ---- Chromium 1440 chinh
  let { browser, page } = await open({});
  await page.mouse.move(2, 2);
  const nAuto = await page.locator('carousel-slider[data-autoplay]').count();
  out.detail.autoplayCount = nAuto;
  await center(page, A(page));
  await page.mouse.move(2, 2);
  await sleep(500);
  await track(page);
  let s = await snap(page, 0);
  ok('N1 initial live=off label=Pause not paused', s.live === 'off' && !s.paused && /pause/i.test(s.label), s);
  await sleep(12000);
  let l = await log(page, 0);
  const gaps = l.slice(1).map((t, k) => t - l[k]);
  ok('N1 autoplay 5s +-0.3 (>=2 chuyen trong 12s)', l.length >= 2 && gaps.every((g) => Math.abs(g - 5000) < 300), { l, gaps });

  // pause
  await A(page).locator('.carousel__pause').click();
  s = await snap(page, 0);
  ok('N1 pause: data-paused, Play, polite', s.paused && /play/i.test(s.label) && s.live === 'polite', s);
  const before = (await log(page, 0)).length;
  await page.mouse.move(2, 2); await page.evaluate(() => document.activeElement.blur());
  await sleep(7000);
  ok('N1 pause: 0 chuyen trong 7s (ca khi het hover/focus)', (await log(page, 0)).length === before, s);
  // play khi focus trong + hover
  await A(page).locator('.carousel__pause').click();
  const t0 = await page.evaluate(() => performance.now());
  s = await snap(page, 0);
  ok('N1 play: Pause label, live off (du hover+focus tren nut)', !s.paused && /pause/i.test(s.label) && s.live === 'off', s);
  await sleep(5600);
  l = await log(page, 0);
  const first = l.find((t) => t > t0);
  ok('N2 Play khi focus trong -> chuyen sau <= interval+0.3s', first !== undefined && first - t0 <= 5300 && first - t0 >= 4700, first && first - t0);
  // roi roi vao lai -> dung lai
  await page.mouse.move(2, 2); await page.evaluate(() => document.activeElement.blur()); await sleep(100);
  s = await snap(page, 0);
  ok('N2 sau khi roi: chay', s.live === 'off', s);
  await A(page).locator('.carousel__pause').focus();
  s = await snap(page, 0);
  ok('N2 focus vao lai: dung (polite), nhan van Pause', s.live === 'polite' && /pause/i.test(s.label) && !s.paused, s);

  // hover chuot
  await page.evaluate(() => document.activeElement.blur());
  await page.mouse.move(2, 2); await sleep(100);
  const box = await A(page).locator('.carousel__track').boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  s = await snap(page, 0);
  const n1 = (await log(page, 0)).length;
  await sleep(6500);
  ok('N2 hover: polite + 0 chuyen 6.5s', s.live === 'polite' && (await log(page, 0)).length === n1, s);
  await page.mouse.move(2, 2); s = await snap(page, 0);
  ok('N2 het hover: off', s.live === 'off', s);
  const n2 = (await log(page, 0)).length; await sleep(5600);
  ok('N2 het hover: chay lai', (await log(page, 0)).length > n2);

  // focus trong
  await A(page).locator('.carousel__track').focus();
  s = await snap(page, 0); const n3 = (await log(page, 0)).length; await sleep(6000);
  ok('N2 focus trong: polite + 0 chuyen', s.live === 'polite' && (await log(page, 0)).length === n3, s);
  await page.evaluate(() => document.activeElement.blur()); await sleep(100);
  s = await snap(page, 0); ok('N2 het focus: off', s.live === 'off', s);

  // tab hidden
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  s = await snap(page, 0); const n4 = (await log(page, 0)).length; await sleep(6000);
  ok('N2 tab hidden: polite + 0 chuyen', s.live === 'polite' && (await log(page, 0)).length === n4, s);
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
  s = await snap(page, 0); ok('N2 tab visible lai: off', s.live === 'off', s);

  // ra viewport
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.evaluate(() => { const a = document.querySelector('carousel-slider[data-autoplay]'); a.__vis = a.getBoundingClientRect().bottom < 0 || a.getBoundingClientRect().top > innerHeight; });
  const offscreen = await page.evaluate(() => document.querySelector('carousel-slider[data-autoplay]').__vis);
  await sleep(300);
  s = await snap(page, 0);
  if (offscreen) {
    const n5 = (await log(page, 0)).length; await sleep(6000);
    ok('N2 ngoai viewport: polite + 0 chuyen', s.live === 'polite' && (await log(page, 0)).length === n5, s);
  } else out.detail.offscreen = 'A van trong viewport khi cuon xuong cuoi: CHUA KIEM';
  await center(page, A(page)); await sleep(300);
  s = await snap(page, 0); ok('N2 vao lai viewport: off', s.live === 'off', s);

  // block:select / section:select / deselect
  const sel = await page.evaluate(() => {
    const a = document.querySelector('carousel-slider[data-autoplay]');
    const slide = a.querySelectorAll('.carousel__slide')[2];
    slide.dispatchEvent(new CustomEvent('shopify:block:select', { bubbles: true, detail: { blockId: slide.dataset.blockId } }));
    return { live: a.querySelector('.carousel__track').getAttribute('aria-live'), idx: a.index };
  });
  ok('N3 block:select -> slide 3 + dung', sel.idx === 2 && sel.live === 'polite', sel);
  const sel2 = await page.evaluate(() => {
    const a = document.querySelector('carousel-slider[data-autoplay]');
    const sec = a.closest('.shopify-section') || a.parentElement;
    sec.dispatchEvent(new CustomEvent('shopify:block:deselect', { bubbles: true, detail: { blockId: 'x' } }));
    const a1 = a.querySelector('.carousel__track').getAttribute('aria-live');
    sec.dispatchEvent(new CustomEvent('shopify:section:select', { bubbles: true, detail: { sectionId: 'x' } }));
    const a2 = a.querySelector('.carousel__track').getAttribute('aria-live');
    sec.dispatchEvent(new CustomEvent('shopify:section:deselect', { bubbles: true, detail: { sectionId: 'x' } }));
    return { afterBlockDeselect: a1, afterSectionSelect: a2, afterSectionDeselect: a.querySelector('.carousel__track').getAttribute('aria-live') };
  });
  ok('N3 block:deselect chay lai; section:select dung; section:deselect chay lai', sel2.afterBlockDeselect === 'off' && sel2.afterSectionSelect === 'polite' && sel2.afterSectionDeselect === 'off', sel2);

  // T04 status region: dang dung -> ghi; dang tu chay -> khong ghi; bo data-autoplay van nhay khi block:select
  const st = await page.evaluate(async () => {
    const a = document.querySelector('carousel-slider[data-autoplay]');
    const status = a.querySelector('[data-carousel-status]');
    const next = a.querySelector('.carousel__next');
    next.click(); await new Promise((r) => setTimeout(r, 300)); // dang dung (sel) -> ghi
    const stopped = { text: status.textContent, expect: a.dataset.labelSlide.replace('[i]', a.index + 1) };
    // deselect de chay lai, cho timer tu chuyen: status khong doi
    a.dispatchEvent(new CustomEvent('shopify:block:deselect', { bubbles: true }));
    const before = status.textContent, idx0 = a.index;
    await new Promise((r) => setTimeout(r, 6000));
    return { stopped, running: { moved: a.index !== idx0, before, after: status.textContent } };
  });
  ok('T04-N3 status ghi khi dung (sau Next)', st.stopped.text === st.stopped.expect && st.stopped.text !== '', st.stopped);
  ok('T04-N3 status khong doi khi tu chay', st.running.moved && st.running.before === st.running.after, st.running);
  const plain = await page.evaluate(() => {
    // can >= 3 slide: lay carousel khong autoplay co du slide, neu khong co thi nhan ban mot hero roi bo data-autoplay
    let c = [...document.querySelectorAll('carousel-slider:not([data-autoplay])')].find((x) => x.querySelectorAll('.carousel__slide').length >= 3);
    if (!c) {
      const src = document.querySelector('#qa-car-hero-bottom');
      if (!src) return null;
      c = src.cloneNode(true);
      c.id = 'qa-car-plain';
      c.removeAttribute('data-autoplay');
      c.querySelectorAll('[id]').forEach((n) => { n.id = 'plain-' + n.id; });
      src.parentNode.appendChild(c);
    }
    c.scrollIntoView({ block: 'center' });
    const slide = c.querySelectorAll('.carousel__slide')[2];
    slide.dispatchEvent(new CustomEvent('shopify:block:select', { bubbles: true }));
    return { idx: c.index };
  });
  if (plain) ok('T04-N3 carousel khong autoplay nhay khi block:select', plain.idx === 2, plain);
  else out.detail.plain = 'khong co carousel khong autoplay tren trang: CHUA KIEM';

  // 2 instance doc lap
  if (nAuto >= 2) {
    await page.evaluate(() => document.querySelectorAll('carousel-slider[data-autoplay]')[1].scrollIntoView({ block: 'center' }));
    await page.mouse.move(2, 2); await sleep(500);
    // dat A ngoai viewport khong the cung luc; thay vao do: pause A bang nut roi dem B
    await page.evaluate(() => document.querySelectorAll('carousel-slider[data-autoplay]')[0].querySelector('.carousel__pause').click());
    const a0 = (await log(page, 0)).length, b0 = (await log(page, 1)).length;
    await sleep(11500);
    const sA = await snap(page, 0), sB = await snap(page, 1);
    ok('N4 2 instance: pause A, B van chay', (await log(page, 0)).length === a0 && (await log(page, 1)).length - b0 >= 2 && sA.paused && !sB.paused, { a: (await log(page, 0)).length - a0, b: (await log(page, 1)).length - b0, sA, sB });
  }

  // thay outerHTML
  const rep = await page.evaluate(async () => {
    const a = document.querySelectorAll('carousel-slider[data-autoplay]')[1] || document.querySelector('carousel-slider[data-autoplay]');
    a.scrollIntoView({ block: 'center' });
    const html = a.outerHTML; const parent = a.parentElement;
    let n = 0;
    a.outerHTML = html; // thay tai cho
    const fresh = parent.querySelector('carousel-slider[data-autoplay]');
    const target = document.getElementById(a.id);
    let last = target.index; setInterval(() => { if (target.index !== last) { last = target.index; n++; } }, 40);
    await new Promise((r) => setTimeout(r, 11500));
    return { n, oldDetached: !a.isConnected, newTrack: target.querySelector('.carousel__track').getAttribute('aria-live') };
  });
  ok('N4 thay outerHTML: ban moi chay (>=2 chuyen/11.5s), 0 loi', rep.n >= 2 && errors.length === 0, { rep, errors });
  await browser.close();

  // ---- reduced motion
  ({ browser, page } = await open({ reducedMotion: 'reduce' }));
  await center(page, A(page)); await page.mouse.move(2, 2); await sleep(300); await track(page);
  s = await snap(page, 0); await sleep(7000);
  ok('N3 reducedMotion: data-paused, Play, polite, 0 chuyen', s.paused && s.live === 'polite' && /play/i.test(s.label) && (await log(page, 0)).length === 0, s);
  await A(page).locator('.carousel__pause').click(); await page.mouse.move(2, 2);
  const tp = await page.evaluate(() => performance.now()); await sleep(5600);
  ok('N3 reducedMotion + Play thu cong: chay', (await log(page, 0)).some((t) => t > tp), await snap(page, 0));
  await browser.close();

  // ---- designMode
  ({ browser, page } = await open({}, () => { window.Shopify = Object.assign(window.Shopify || {}, { designMode: true }); }));
  await center(page, A(page)); await page.mouse.move(2, 2); await sleep(300); await track(page);
  s = await snap(page, 0); await sleep(7000);
  ok('N3 designMode: data-paused, Play, polite, 0 chuyen', s.paused && s.live === 'polite' && (await log(page, 0)).length === 0, s);
  await browser.close();

  ok('console: 0 pageerror', errors.length === 0, errors);
  console.log(JSON.stringify(out, null, 1));
})().catch((e) => { console.error(e); process.exit(1); });
