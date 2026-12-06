/**
 * carousel-matrix.cjs — Carousel Task.03 functional QA, 4 cau hinh x viewport (1440 | 375 touch) x engine.
 * Chay tu tools/:  STORE_PASSWORD=... node qa/carousel-matrix.cjs "/?view=qa-carousel" [chromium|firefox|webkit] [1440|375]
 * Moi cau hinh: next xN+1 (vong), prev tu 0, cham cuoi, nhay cham 0->2, phim dung truc / sai truc, phim trong <input> chen vao slide,
 * phim khi focus ngoai, vuot touch (375, CDP chi Chromium; engine khac: cuon tay bang scrollBy instant), N3 resize, N4 outerHTML x3 + CDP listener.
 * In JSON {pass,fail,detail}. Khong ghi mat khau vao file.
 */
const { openPreview } = require('./preview.cjs');
const CONFIGS = ['qa-car-bar', 'qa-car-hero-end', 'qa-car-hero-start', 'qa-car-hero-bottom'];

(async () => {
  const [path = '/?view=qa-carousel', browserName = 'chromium', vp = '1440'] = process.argv.slice(2);
  const mobile = vp === '375';
  const { browser, page } = await openPreview({
    path, browserName,
    viewport: mobile ? { width: 375, height: 800 } : { width: 1440, height: 900 },
    contextOptions: mobile ? { hasTouch: true, isMobile: browserName !== 'firefox' } : {},
  });
  const errors = [];
  page.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && errors.push(m.type() + ': ' + m.text()));
  page.on('pageerror', (e) => errors.push('pageerror: ' + e));
  // T04: autoplay would move carousels that are in view while another one is tested: designMode keeps them still
  await page.context().addInitScript(() => { window.Shopify = Object.assign(window.Shopify || {}, { designMode: true }); });
  await page.reload({ waitUntil: 'load' });
  await page.locator('carousel-slider .carousel__track').first().waitFor();

  const checks = [];
  const ok = (name, cond, info) => checks.push({ name, ok: !!cond, info });
  // current slide by scroll position (independent of dots) + dots state
  const state = (id) => page.evaluate((id) => {
    const el = document.getElementById(id), t = el.querySelector('.carousel__track');
    const vertical = getComputedStyle(t).scrollSnapType.startsWith('y');
    const slides = [...el.querySelectorAll('.carousel__slide')];
    const pos = vertical ? t.scrollTop : t.scrollLeft;
    let best = 0, d = 1e9;
    slides.forEach((s, i) => { const o = Math.abs((vertical ? s.offsetTop - t.offsetTop : s.offsetLeft - t.offsetLeft) - pos); if (o < d) { d = o; best = i; } });
    const dots = [...el.querySelectorAll('.carousel__dot')].map((x) => x.getAttribute('aria-current'));
    return { vertical, n: slides.length, at: best, left: Math.round(t.scrollLeft), top: Math.round(t.scrollTop), cur: dots.indexOf('true'), trues: dots.filter((x) => x === 'true').length, dots: dots.length };
  }, id);
  // want = slide index expected: wait until scroll reaches that slide (poll, 6 s); no want: negative check, wait 700 ms then read
  const settled = async (id, want) => {
    if (want === undefined) { await page.waitForTimeout(700); return state(id); }
    await page.waitForFunction(([id, want]) => {
      const el = document.getElementById(id), t = el.querySelector('.carousel__track');
      const v = getComputedStyle(t).scrollSnapType.startsWith('y');
      const sl = el.querySelectorAll('.carousel__slide')[want];
      const target = v ? sl.offsetTop - t.offsetTop : sl.offsetLeft - t.offsetLeft;
      return Math.abs((v ? t.scrollTop : t.scrollLeft) - target) <= 2;
    }, [id, want], { polling: 100, timeout: 6000 }).catch(() => {});
    await page.waitForTimeout(250); // let IntersectionObserver deliver
    return state(id);
  };
  const click = async (id, sel, want) => { await page.locator(`#${id} ${sel}`).click(); return settled(id, want); };

  for (const id of CONFIGS) {
    const s0 = await state(id);
    const hasDots = s0.dots > 0;
    const n = s0.n;
    const expAxis = (!mobile && id.includes('hero-') && !id.includes('bottom')) ? 'y' : 'x';
    ok(`${id} axis`, (s0.vertical ? 'y' : 'x') === expAxis, `vertical=${s0.vertical}`);
    // next x(n+1)
    const seq = [];
    for (let i = 1; i <= n + 1; i++) {
      const s = await click(id, '.carousel__next', i % n);
      seq.push(s.at + (hasDots ? `/${s.cur}x${s.trues}` : ''));
      ok(`${id} next#${i}`, s.at === i % n && (!hasDots || (s.cur === i % n && s.trues === 1)), JSON.stringify(s));
    }
    let s = await click(id, '.carousel__prev', 0); // at 1 -> 0
    s = await click(id, '.carousel__prev', n - 1); // 0 -> last (wrap)
    ok(`${id} prev wrap`, s.at === n - 1 && (!hasDots || (s.cur === n - 1 && s.trues === 1)), JSON.stringify(s));
    if (hasDots) {
      await click(id, '.carousel__dot:nth-of-type(1)', 0);
      s = await click(id, '.carousel__dot:nth-of-type(3)', 2);
      ok(`${id} dot jump 1->3`, s.at === 2 && s.cur === 2 && s.trues === 1, JSON.stringify(s));
    }
    // keys: focus track
    await page.locator(`#${id} .carousel__track`).focus();
    if (hasDots) await click(id, '.carousel__dot:nth-of-type(1)', 0); else await click(id, '.carousel__next', 0); // bar: 3 slides, at 2 -> 0
    const b = await state(id);
    await page.locator(`#${id} .carousel__track`).focus();
    const fwd = s0.vertical ? 'ArrowDown' : 'ArrowRight', wrong = s0.vertical ? 'ArrowRight' : 'ArrowDown';
    await page.keyboard.press(wrong); let k = await settled(id);
    ok(`${id} wrong-axis key no move`, k.at === b.at, `${b.at}->${k.at}`);
    await page.keyboard.press(fwd); k = await settled(id, (b.at + 1) % n);
    ok(`${id} ${fwd} moves +1`, k.at === (b.at + 1) % n, `${b.at}->${k.at}`);
    await page.keyboard.press(s0.vertical ? 'ArrowUp' : 'ArrowLeft'); k = await settled(id, b.at);
    ok(`${id} back key -1`, k.at === b.at, `->${k.at}`);
    // input inside slide (injected input may overflow the slide and scroll the cross axis natively: judge by slide index + defaultPrevented, then remove it)
    await page.evaluate((id) => { window.__kd = []; const el = document.getElementById(id);
      window.__kdh = (e) => window.__kd.push([e.key, e.defaultPrevented]); el.addEventListener('keydown', window.__kdh);
      const sl = el.querySelector('.carousel__slide'); const i = document.createElement('input'); i.id = id + '-inp'; i.setAttribute('aria-label', 'x'); sl.appendChild(i); }, id);
    await page.locator(`#${id}-inp`).focus();
    const bi = await state(id);
    for (const key of ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp']) await page.keyboard.press(key);
    await page.waitForTimeout(600); // negative check: confirm nothing moves
    const ai = await state(id);
    const kd = await page.evaluate(() => window.__kd);
    ok(`${id} input keys 0 move`, ai.at === bi.at && kd.length === 4 && kd.every((x) => x[1] === false), `at ${bi.at}->${ai.at} keydowns=${JSON.stringify(kd)}`);
    await page.evaluate((id) => { document.getElementById(id + '-inp').remove(); document.getElementById(id).removeEventListener('keydown', window.__kdh); }, id);
    await page.locator(`#${id} .carousel__track`).evaluate((t) => { t.scrollTop = t.scrollTop; });
    // focus outside the carousel (button injected before it)
    await page.evaluate((id) => { const bt = document.createElement('button'); bt.id = 'qa-outside-btn'; bt.textContent = 'o'; document.getElementById(id).before(bt); bt.focus(); }, id);
    const bo = await state(id);
    await page.keyboard.press(fwd); await page.waitForTimeout(600);
    const ao = await state(id);
    ok(`${id} outside key 0 move`, ao.at === bo.at && ao.left === bo.left && ao.top === bo.top, `${bo.at}->${ao.at}`);
    await page.evaluate(() => document.getElementById('qa-outside-btn').remove());
    out_seq[id] = seq;
  }

  // N3 resize (only at 1440 run): 1440 -> 375 -> 1440
  if (!mobile) {
    for (const id of ['qa-car-hero-end', 'qa-car-hero-start']) {
      await page.locator(`#${id} .carousel__dot:nth-of-type(1)`).click(); await settled(id, 0);
      let s = await click(id, '.carousel__next', 1);
      ok(`${id} N3 >=48em top changes, left 0`, s.top > 0 && s.left === 0, JSON.stringify(s));
    }
    await page.setViewportSize({ width: 375, height: 800 });
    for (const id of ['qa-car-hero-end', 'qa-car-hero-start']) {
      await page.locator(`#${id} .carousel__dot:nth-of-type(1)`).click(); await settled(id, 0);
      let s = await click(id, '.carousel__next', 1);
      ok(`${id} N3 <48em horizontal after resize`, s.left > 0 && s.top === 0 && !s.vertical, JSON.stringify(s));
      await page.focus(`#${id} .carousel__track`);
      await page.keyboard.press('ArrowRight'); const k = await settled(id, (s.at + 1) % s.n);
      ok(`${id} N3 key ArrowRight after resize`, k.at === (s.at + 1) % s.n, `${s.at}->${k.at}`);
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const id of ['qa-car-hero-end']) {
      await page.locator(`#${id} .carousel__dot:nth-of-type(1)`).click(); await settled(id, 0);
      const s = await click(id, '.carousel__next', 1);
      ok(`${id} N3 back to vertical`, s.top > 0 && s.left === 0, JSON.stringify(s));
    }
  }

  // touch swipe (375)
  if (mobile) {
    for (const id of ['qa-car-hero-end', 'qa-car-hero-bottom']) {
      await page.locator(`#${id} .carousel__dot:nth-of-type(1)`).click(); await settled(id, 0);
      await page.locator(`#${id} .carousel__track`).scrollIntoViewIfNeeded();
      const box = await page.locator(`#${id} .carousel__track`).boundingBox();
      const y = Math.min(box.y + box.height / 2, 780), x0 = box.x + box.width * 0.85, x1 = box.x + box.width * 0.15;
      let method = 'scrollBy';
      if (browserName === 'chromium') {
        method = 'cdp-touch';
        const cdp = await page.context().newCDPSession(page);
        const pt = (x) => [{ x, y }];
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(x0) });
        for (let i = 1; i <= 10; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt(x0 + (x1 - x0) * i / 10) });
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      } else {
        await page.evaluate((id) => { const t = document.querySelector('#' + id + ' .carousel__track'); t.scrollTo({ left: t.clientWidth * 1.0, behavior: 'smooth' }); }, id);
      }
      await page.waitForFunction((id) => document.querySelector('#' + id + ' .carousel__dot:nth-of-type(2)').getAttribute('aria-current') === 'true', id, { timeout: 5000 }).catch(() => {});
      const s = await settled(id, 1);
      ok(`${id} swipe(${method}) moves to slide 2, dot updates`, s.left > 0 && s.at === 1 && s.cur === 1 && s.trues === 1, JSON.stringify(s));
      // swipe, then next continues from the swiped index
      const s2 = await click(id, '.carousel__next', 2);
      ok(`${id} next after swipe -> slide 3`, s2.at === 2 && s2.cur === 2, JSON.stringify(s2));
    }
  }

  // N4: 2 instances independent + outerHTML swap x3 + CDP listeners
  if (!mobile || true) {
    await page.locator('#qa-car-two-a .carousel__dot:nth-of-type(1)').click(); await settled('qa-car-two-a', 0);
    const bB = await state('qa-car-two-b');
    await click('qa-car-two-a', '.carousel__next', 1);
    const aB = await state('qa-car-two-b');
    ok('N4 two instances independent', aB.at === bB.at && aB.left === bB.left && aB.top === bB.top, `b ${bB.at}->${aB.at}`);
    // key on A must not move B
    await page.focus('#qa-car-two-a .carousel__track'); const b2 = await state('qa-car-two-b');
    await page.keyboard.press('ArrowRight'); await settled('qa-car-two-a', 0);
    const a2 = await state('qa-car-two-b'); ok('N4 key on A leaves B', a2.at === b2.at, '');

    const dupIds = await page.evaluate(() => { const ids = [...document.querySelectorAll('[id]')].map((e) => e.id); return ids.filter((x, i) => ids.indexOf(x) !== i); });
    ok('N4 no duplicate ids', dupIds.length === 0, dupIds.join(','));

    let cdp = null, base = null, after = null;
    const count = async () => {
      let t = 0;
      for (const expr of ['document', 'window']) {
        const { result } = await cdp.send('Runtime.evaluate', { expression: expr });
        const r = await cdp.send('DOMDebugger.getEventListeners', { objectId: result.objectId });
        t += r.listeners.length;
      }
      return t;
    };
    if (browserName === 'chromium') { cdp = await page.context().newCDPSession(page); base = await count(); }
    const sectionSel = '#qa-car-two-a';
    for (let i = 0; i < 3; i++) {
      await page.evaluate(() => { const s = document.getElementById('qa-car-two-a').closest('.shopify-section'); s.dispatchEvent(new CustomEvent('shopify:section:unload', { bubbles: true })); s.outerHTML = s.outerHTML; });
      await page.locator(sectionSel + ' .carousel__next').waitFor();
      await page.evaluate(() => { document.getElementById('qa-car-two-a').closest('.shopify-section').dispatchEvent(new CustomEvent('shopify:section:load', { bubbles: true })); });
    }
    if (cdp) { after = await count(); ok('N4 document/window listeners not growing', after <= base, `base=${base} after=${after}`); }
    await page.locator('#qa-car-two-a .carousel__dot:nth-of-type(1)').click(); await settled('qa-car-two-a', 0);
    let s = await click('qa-car-two-a', '.carousel__next', 1);
    ok('N4 swapped instance next works', s.at === 1 && s.cur === 1 && s.trues === 1, JSON.stringify(s));
    s = await click('qa-car-two-a', '.carousel__next', 0);
    ok('N4 swapped instance wraps', s.at === 0 && s.cur === 0, JSON.stringify(s));
    // one swap must not double-step (listener duplication): single click = +1
    await page.focus('#qa-car-two-a .carousel__track'); await page.keyboard.press('ArrowRight'); s = await settled('qa-car-two-a', 1);
    ok('N4 swapped key single step', s.at === 1, JSON.stringify(s));
    const bOther = await state('qa-car-two-b'); ok('N4 other instance still intact', bOther.at === bB.at, '');
    // disconnected listener: detached node should no longer react
    out.cdp = { base, after };
  }

  const theme = errors.filter((e) => !/shopify|monorail|shop\.app|web-pixels|sandbox|checkout|cdn\.shopify|trekkie|perf-kit|favicon|Failed to load resource/i.test(e));
  out.passN = checks.filter((c) => c.ok).length; out.failN = checks.filter((c) => !c.ok).length;
  out.fails = checks.filter((c) => !c.ok);
  out.seq = out_seq; out.consoleAll = errors; out.consoleTheme = theme;
  console.log(JSON.stringify({ browserName, vp, ...out }, null, 1));
  await browser.close();
})().catch((e) => { console.error(e.stack || e.message); process.exit(1); });
var out = {}, out_seq = {};
