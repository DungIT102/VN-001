/* J-N1, J-N2, J-N3 on the static page of product-model-static.cjs (its helpers are reused, its own run is cut off).
   node arrows.cjs <chromium|firefox|webkit> <n1,n2,n3>   JS_DIR=<dir> serves the scripts of that directory instead */
const fs = require('fs');
const Module = require('module');
const FILE = 'C:/Users/Le Dung/Desktop/VN-003/tools/qa/product-model-static.cjs';
const source = fs.readFileSync(FILE, 'utf8');
const body = `
let modelAt = null; // slide that holds the model, or null for the page as it is
async function openAt(at, grid) {
  const env = await setup({ grid });
  if (at !== 1) await env.page.evaluate((n) => { const track = document.querySelector('.carousel__track'); const slides = [...track.children]; const own = slides[1]; const rest = slides.filter((s) => s !== own); rest.splice(n, 0, own); track.append(...rest); const root = document.querySelector('carousel-slider'); const parent = root.parentElement; root.remove(); parent.append(root); }, at);
  await env.page.waitForTimeout(300);
  await show(env.page, at);
  const ok = await openModel(env.page);
  await env.page.waitForTimeout(600);
  return { ...env, ok };
}
const spot = (page) => page.evaluate(() => { const c = document.querySelector('carousel-slider'); return [c.index, Math.round(c.track.scrollLeft)]; });
const orbit = (page) => page.evaluate((s) => { const v = document.querySelector(s + ' model-viewer'); if (!v) return null; const o = v.getCameraOrbit(); return [o.theta, o.phi].map((n) => +n.toFixed(3)); }, M(101));
const toHost = (page) => page.evaluate((s) => { const v = document.querySelector(s + ' model-viewer'); if (!v) return; v.tabIndex = 0; v.focus({ preventScroll: true }); }, M(101));
const KEYS = ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'];
const mine = {
  async n1() {
    for (const at of [0, 1, 3]) {
      const { page, context, errors, ok } = await openAt(at);
      const inner = await who(page);
      await toHost(page);
      const host = await who(page);
      const from = await spot(page);
      for (const key of KEYS) {
        await toHost(page);
        await page.keyboard.press(key); await page.keyboard.press(key); await page.waitForTimeout(900);
        const now = await spot(page);
        check('J-N1 slide ' + (at + 1) + ' host ' + key, ok && await state(page) === 'open' && String(now) === String(from), { inner, host, from, now, state: await state(page), focus: await who(page) });
      }
      if (await state(page) === 'open') {
        await page.evaluate((s) => document.querySelector(s + ' [data-model-close]').focus(), M(101));
        await page.keyboard.press('ArrowRight'); await page.waitForTimeout(900);
        check('J-N1 slide ' + (at + 1) + ' close button ArrowRight', await state(page) === 'open' && String(await spot(page)) === String(from), [await spot(page), await who(page)]);
      }
      check('J-N1 slide ' + (at + 1) + ' 0 pageerror', !errors.length, errors);
      await context.close();
    }
    const { page, context } = await openAt(1);
    for (let i = 0; i < 3 && !(await who(page)).includes('>>inner'); i += 1) { await page.keyboard.press('Tab'); await page.waitForTimeout(300); }
    await page.waitForTimeout(2000);
    for (const [key, axis] of [['ArrowRight', 0], ['ArrowLeft', 0], ['ArrowUp', 1], ['ArrowDown', 1]]) {
      const from = await orbit(page); await page.keyboard.press(key); await page.waitForTimeout(900); const to = await orbit(page);
      check('J-N1 inner control ' + key + ' still turns the model', !!to && from[axis] !== to[axis] && (await spot(page))[0] === 1, [from, to, await who(page)]);
    }
    await context.close();
  },
  async n2() {
    const leave = { 'dot, element.click()': (p) => p.evaluate(() => document.querySelectorAll('.carousel__dot')[2].click()), 'next, element.click()': (p) => p.evaluate(() => document.querySelector('.carousel__next').click()), 'dot, mouse': (p) => p.locator('.carousel__dot').nth(2).click() };
    for (const [name, act] of Object.entries(leave)) for (const spotName of ['inner', 'host', 'close button']) {
      const { page, context, errors } = await openAt(1);
      if (spotName === 'host') await toHost(page);
      if (spotName === 'close button') await page.evaluate((s) => document.querySelector(s + ' [data-model-close]').focus(), M(101));
      const from = await who(page); const top = await page.evaluate(() => scrollY);
      await act(page); await page.waitForTimeout(1500);
      const now = await who(page);
      check('J-N2 ' + name + ', focus on ' + spotName, await state(page) === 'none' && await viewers(page) === 0 && now !== 'body' && await page.evaluate(() => scrollY) === top && (await spot(page))[0] === 2 && !errors.length, { from, now, spot: await spot(page), errors });
      await context.close();
    }
    const { page, context, errors } = await openAt(1);
    await page.locator('#after').focus();
    await page.evaluate(() => document.querySelectorAll('.carousel__dot')[2].click()); await page.waitForTimeout(1500);
    check('J-N2 focus elsewhere: not pulled', await state(page) === 'none' && await who(page) === 'button#after', await who(page));
    for (const how of ['Escape', 'X']) {
      await show(page, 1); await openModel(page); await page.waitForTimeout(400);
      if (how === 'X') await page.locator(M(101) + ' [data-model-close]').click(); else await page.keyboard.press('Escape');
      check('J-N2 ' + how + ' gives focus back to the open button', (await who(page)).includes('View in 3D') && await state(page) === 'none', await who(page));
    }
    check('J-N2 0 pageerror', !errors.length, errors);
    await context.close();
  },
  async n3() {
    // playing: indexes of the slides whose video plays; focused: index holding focus, or null
    for (const [name, playing, focused, want] of [['two play, second focused', [0, 2], 2, 2], ['two play, first focused', [0, 2], 0, 0], ['two play, no focus', [0, 2], null, 0], ['only the second plays, no focus', [2], null, 2], ['first plays, a paused one focused', [0], 2, 2], ['none', [], null, 0]]) {
      const { page, context, errors } = await setup({ grid: true });
      const isReady = await page.evaluate(async ([playing, focused]) => {
        const slides = [...document.querySelectorAll('.carousel__slide')];
        // A silent 20 s wav plays in every browser without a file
        const wav = () => { const n = 160000; const b = new DataView(new ArrayBuffer(44 + n)); const put = (o, x) => [...x].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0))); put(0, 'RIFF'); b.setUint32(4, 36 + n, true); put(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 8000, true); b.setUint32(28, 8000, true); b.setUint16(32, 1, true); b.setUint16(34, 8, true); put(36, 'data'); b.setUint32(40, n, true); new Uint8Array(b.buffer, 44).fill(128); return URL.createObjectURL(new Blob([b.buffer], { type: 'audio/wav' })); };
        for (const i of [0, 2]) {
          const video = Object.assign(document.createElement('video'), { controls: true, muted: true, playsInline: true, src: wav() });
          video.style.cssText = 'width:100%;height:300px'; slides[i].replaceChildren(video);
          if (playing.includes(i)) await video.play().catch(() => { let isPaused = false; Object.defineProperty(video, 'paused', { get: () => isPaused }); video.pause = () => { isPaused = true; }; window.isSimulated = true; }); // Playwright WebKit on Windows plays no media
        }
        if (focused !== null) slides[focused].firstElementChild.focus();
        return document.querySelector('carousel-slider').isStatic;
      }, [playing, focused]);
      await page.setViewportSize({ width: 600, height: 900 }); await page.waitForTimeout(1200);
      const got = await page.evaluate(() => { const c = document.querySelector('carousel-slider'); return { simulated: !!window.isSimulated, index: c.index, scroll: Math.round(c.track.scrollLeft / c.track.clientWidth), playing: [0, 2].filter((i) => !c.slides[i].firstElementChild.paused), focus: c.slides.findIndex((s) => s.contains(document.activeElement)) }; });
      const keeps = !playing.includes(want) || got.playing.includes(want);
      check('J-N3 ' + name, isReady && got.index === want && got.scroll === want && keeps && (focused === null || got.focus === focused) && !errors.length, { want, got, errors });
      await context.close();
    }
  }
};
Object.assign(tests, mine);
`;
const marker = 'let browser;\n';
const text = source.replace(/\r\n/g, '\n');
if (!text.includes(marker)) throw new Error('marker not found');
const mod = new Module(FILE, module);
mod.filename = FILE;
mod.paths = Module._nodeModulePaths(FILE);
mod._compile(text.replace(marker, () => body + marker), FILE);
