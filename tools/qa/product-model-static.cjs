/* PRD-29 T03-04, static page (no storefront): real product-model*.js, loader, carousel-slider.js and snippet CSS of the draft
   theme, real viewer from Shopify's CDN.
   node product-model-static.cjs [chromium|firefox|webkit] [idle,early,open,close,slide,keys,swap,fail,slow,ar,grid,recolor,box,xr,late,mid,enter,two,single,shared,
   tab,inert,leave]
   exit 0 pass, 1 fail. THEME=<theme folder>/ picks the code under test (default: the main folder).
   late: slide left before product-model.js arrives. mid: it arrives during the scroll away. enter: during the scroll in.
   two: a second model pressed meanwhile. single: no carousel around the model. shared: two models of the static grid.
   tab, inert, leave (FIX-66): image, model 101, iframe, model 102; slides out of view hold no Tab stop, focus never drops to the body.
   MUTANT=seenonly|closealways|flip|noguard|steal  breaks product-model.js on purpose (in memory only): the run must FAIL. */
const fs = require('fs');
const pw = require('C:/Users/Le Dung/Desktop/VN-003/tools/node_modules/@playwright/test');
const THEME = process.env.THEME || 'C:/Users/Le Dung/Desktop/VN-003/';
const FEATURE = 'C:/Users/Le Dung/Desktop/VN-003/tools/qa/.state/m3d/src-load_feature-ed94c51f.js';
const XR = FEATURE.replace('src-load_feature-ed94c51f.js', 'src-xr.js');
const BASE = 'http://localhost:4999';
const browserName = process.argv[2] || 'chromium';
const ALL = 'idle,early,open,close,slide,keys,swap,fail,slow,ar,grid,recolor,box,xr,late,mid,enter,two,single,shared,tab,inert,leave';
const parts = (process.argv[3] || ALL).split(',');
const GLB = 'https://cdn.shopify.com/3d/models/o/00cdf8a78c9f464c/WaterBottle.glb';
const USDZ = 'https://cdn.shopify.com/3d/models/o/f42a29a3f5aea1b8/WaterBottle.usdz';
const RE = { viewer: /model-viewer\/v[\d.]+\/model-viewer\.js/, vendors: /vendors~mv\.js/, ui: /model-viewer-ui\.en\.js/, glb: /\.glb/, module: /product-model\.js/ };
const PIX = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='500' height='600'%3E%3Crect width='500' height='600' fill='%23cde'/%3E%3C/svg%3E";
const FIRST_REPORT = '(wasSeen ?? Boolean(this.carouselElsewhere))';
const MUTANTS = {
  seenonly: ['product-model.js', FIRST_REPORT, 'wasSeen'],
  closealways: ['product-model.js', FIRST_REPORT, '(wasSeen ?? true)'],
  flip: ['product-model.js', 'current && !current.contains(this) ? carousel : null', 'current && current.contains(this) ? carousel : null'],
  noguard: ['product-model.js', 'carousel?.slides?.length > 1', 'carousel?.slides.length > 1'],
  steal: ['product-model.js', 'if (active && !active.contains(this) && !this.contains(active)) return;', '']
};
const mutant = MUTANTS[process.env.MUTANT];
if (process.env.MUTANT && !mutant) throw new Error('unknown mutant: ' + process.env.MUTANT);
const assetPath = (name) => {
  const own = process.env.JS_DIR && process.env.JS_DIR + '/' + name;
  return name === 'load_feature.js' ? FEATURE : name === 'xr.js' ? XR : own && fs.existsSync(own) ? own : THEME + 'assets/' + name;
};
const source = (name) => {
  const body = fs.readFileSync(assetPath(name));
  if (!mutant || mutant[0] !== name) return body;
  const pieces = body.toString('utf8').replace(/\r\n/g, '\n').split(mutant[1]);
  if (pieces.length !== 2) throw new Error(`mutant target found ${pieces.length - 1} times: ${process.env.MUTANT}`);
  return pieces.join(mutant[2]);
};
if (mutant) source(mutant[0]); // a stale target stops the run here, not inside a request
const css = (file) => fs.readFileSync(THEME + file, 'utf8').split(/{%-? stylesheet -?%}/)[1].split(/{%-? endstylesheet/)[0];
const TOKENS = ':root{--stf-size-44:2.75rem;--stf-size-64:4rem;--stf-space-24:1.5rem;--stf-space-12:.75rem;--stf-space-8:.5rem;--stf-space-4:.25rem;--stf-border-bold:2px;--stf-radius-full:999px;--stf-z-raised:1;--stf-color-on-media:#fff;--stf-color-scrim:rgba(0,0,0,.7);--stf-scheme-bg-secondary:#eee;--stf-duration-base:300ms}';
const model = (id) => `<product-model class="sn-product-model" data-media-id="${id}" data-src="//localhost:4999/product-model.js?v=1"><img src="${PIX}" width="500" height="600" alt="Bottle" class="product-media__image"><button type="button" class="sn-product-model__open" data-model-open aria-label="View in 3D: Bottle ${id}">o</button><button type="button" class="sn-product-model__close" data-model-close aria-label="Close 3D view">x</button><p class="sn-product-model__error body-sm" data-model-error>The 3D view could not be loaded.</p><template><model-viewer touch-action="pan-y" src="${GLB}?m=${id}" camera-controls="true" style="--poster-color: transparent;" data-shopify-feature="1.12" data-shopify-media-id="${id}" alt="Bottle ${id}"></model-viewer></template></product-model>`;
// Stands in for the YouTube player: two Tab stops
const FRAME = '<iframe id="player" title="Video" width="400" height="400" srcdoc="<button>Play</button><button>Mute</button>"></iframe>';
const slide = (id, type, i) => `<div class="carousel__slide product-media__slide" role="group" aria-roledescription="slide" aria-label="${i} of 4" data-media-id="${id}" data-media-type="${type}">${type === 'model' ? model(id) : type === 'frame' ? FRAME : `<img src="${PIX}" width="500" height="600" alt="" class="product-media__image">`}</div>`;
const media = (grid, middle = 'image') => {
  const models = [101, 102].map((id) => ({ id, media_type: 'model', sources: [{ format: 'usdz', url: USDZ + '?m=' + id }, { format: 'glb', url: GLB + '?m=' + id }] }));
  const slides = slide(1, 'image', 1) + slide(101, 'model', 2) + slide(2, middle, 3) + slide(102, 'model', 4);
  return `<div class="product-media" data-media-key="x"><div class="product-media__frame${grid ? ' product-media__frame--grid' : ''}"><carousel-slider id="c" class="carousel carousel--hero carousel--controls-bottom${grid ? ' carousel--static-wide' : ''}" role="group" aria-label="Media" data-label-slide="Slide [i]"${grid ? ' data-static-wide' : ''}><div class="carousel__controls"><button type="button" class="carousel__button carousel__prev" aria-label="Previous">p</button><div class="carousel__dots">${[1, 2, 3, 4].map((i) => `<button type="button" class="carousel__dot" aria-label="Go to slide ${i}"></button>`).join('')}</div><button type="button" class="carousel__button carousel__next" aria-label="Next">n</button></div><div class="visually-hidden" role="status" data-carousel-status></div><div class="carousel__track" id="c-track" role="group" aria-label="Media" tabindex="0" aria-live="polite">${slides}</div></carousel-slider></div><product-model-ar class="sn-product-model-ar" data-src="//localhost:4999/product-model-ar.js?v=1" data-title="QA &quot;3D&quot;" data-models="${JSON.stringify(models).replace(/"/g, '&quot;')}"><button type="button" class="button" data-model-ar hidden>View in your space</button></product-model-ar></div>`;
};
const html = (grid, gallery = media(grid)) => `<!doctype html><html lang="en"><head><title>t</title><script>window.Shopify={modules:true}</script><link rel="stylesheet" href="/base.css"><style>${TOKENS}body{margin:0}main{width:${grid ? '900px' : '480px'};max-width:100%}${css('snippets/carousel.liquid')}${css('blocks/_product-media.liquid')}${css('snippets/product-model.liquid')}.product-media__frame--grid .carousel__track{grid-template-columns:1fr 1fr}</style><script defer src="/load_feature.js"></script></head><body><main><button type="button" id="before">Before</button>${gallery}<button type="button" id="after">After</button></main><div style="height:3000px"></div><script type="module" src="/carousel-slider.js"></script><script type="module" src="/main-product-loader.js"></script></body></html>`;

let failed = 0;
const check = (name, ok, detail = '') => { if (!ok) failed += 1; console.log(`${ok ? 'PASS' : 'FAIL'} [${browserName}] ${name}`, detail === '' ? '' : JSON.stringify(detail)); };
const M = (id) => `product-model[data-media-id="${id}"]`;
const who = (page) => page.evaluate(() => { const a = document.activeElement; return a.localName + (a.id ? '#' + a.id : '') + (a.shadowRoot?.activeElement ? '>>inner' : '') + (a.getAttribute('aria-label') ? ':' + a.getAttribute('aria-label') : ''); });
const state = (page, id = 101) => page.evaluate((s) => document.querySelector(s).dataset.state ?? 'none', M(id));
const waitState = (page, want, id = 101, timeout = 30000) => page.waitForFunction(([s, w]) => (document.querySelector(s).dataset.state ?? 'none') === w, [M(id), want], { timeout }).then(() => true, () => false);
const viewers = (page) => page.evaluate(() => document.querySelectorAll('model-viewer, .shopify-model-viewer-ui').length);
const index = (page) => page.evaluate(() => document.querySelector('carousel-slider').index);

async function setup({ grid = false, viewport = { width: 1000, height: 900 }, context: options = {}, init, gallery, hasCarousel = true } = {}) {
  const context = await browser.newContext({ viewport, ...options });
  if (init) await context.addInitScript(init);
  const requests = [];
  context.on('request', (r) => requests.push(r.url()));
  await context.route(BASE + '/**', (route) => {
    const name = new URL(route.request().url()).pathname.slice(1);
    if (!name) return route.fulfill({ contentType: 'text/html', body: html(grid, gallery) });
    if (!hasCarousel && name === 'carousel-slider.js') return route.abort();
    return fs.existsSync(assetPath(name)) ? route.fulfill({ contentType: name.endsWith('.css') ? 'text/css' : 'text/javascript', body: source(name) }) : route.fulfill({ status: 404, body: '' });
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 200)));
  await page.goto(BASE + '/', { waitUntil: 'load' });
  if (hasCarousel) await page.waitForFunction(() => document.querySelector('carousel-slider').go);
  return { context, page, errors, requests };
}
const show = async (page, i) => { await page.evaluate((n) => document.querySelector('carousel-slider').go(n, 'instant'), i); await page.waitForTimeout(400); };
const press = (page, id = 101) => page.locator(`${M(id)} [data-model-open]`).click();
const openModel = async (page, id = 101) => { await press(page, id); return waitState(page, 'open', id); };

const tests = {
  async first() {
    for (const wait of [0, 600, 4000]) {
      const { page, context } = await setup(); await show(page, 1); await openModel(page); await page.waitForTimeout(wait);
      const deep = () => page.evaluate(() => { const a = document.activeElement; const i = a.shadowRoot?.activeElement; return a.localName + (i ? '>>' + i.localName + '.' + i.className + '#' + i.id + ' ' + getComputedStyle(i).opacity : '') + ' ' + (a.getAttribute('aria-label') ?? ''); });
      const list = [await deep()]; for (let i = 0; i < 4; i += 1) { await page.keyboard.press('Tab'); list.push(await deep()); }
      console.log('INFO [' + browserName + '] Tab, ' + wait + ' ms after open', JSON.stringify(list)); await context.close();
    }
  },
  async idle() {
    const { page, requests } = await setup();
    await show(page, 1); await page.waitForTimeout(3000);
    check('J1 not pressed: 0 request', !requests.some((u) => /product-model\.js|model-viewer|\.glb|shopify-xr/.test(u)), requests.map((u) => u.slice(-40)));
  },
  async early() {
    const { page, context, errors, requests } = await setup();
    await context.route(RE.module, async (route) => { await new Promise((r) => setTimeout(r, 1500)); await route.fallback(); });
    await show(page, 1);
    for (let i = 0; i < 3; i += 1) await press(page);
    check('J1 module late: loading at once', await state(page) === 'loading');
    check('J1 module late: opens', await waitState(page, 'open'));
    check('J1 module late: once', await viewers(page) === 2 && requests.filter((u) => RE.glb.test(u)).length === 1 && !errors.length, [await viewers(page), errors]);
  },
  async open() {
    const { page, errors } = await setup();
    await show(page, 1);
    await page.evaluate((s) => { window.log = []; const el = document.querySelector(s); const img = el.querySelector('img'); new MutationObserver(() => window.log.push([el.dataset.state, !!el.querySelector('model-viewer'), el.querySelector('model-viewer')?.loaded, getComputedStyle(img).visibility])).observe(el, { attributes: true, attributeFilter: ['data-state'] }); }, M(101));
    check('J1 opens', await openModel(page));
    const log = await page.evaluate(() => window.log);
    check('J1 loading then open, at "load"', log[0][0] === 'loading' && log[0][3] === 'visible' && log.at(-1)[0] === 'open' && log.at(-1)[2] === true, log);
    check('J1 focus in the model', (await who(page)).startsWith('model-viewer'), await who(page));
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${__dirname}/open-${browserName}.png` });
    const box = await page.locator('.shopify-model-viewer-ui').boundingBox();
    check('viewer fills the frame', box.width > 400 && box.height > 400, box);
    check('0 pageerror', !errors.length, errors);
  },
  async close() {
    const { page, errors } = await setup();
    // Something else that listens to Escape: a dialog around the gallery
    await page.evaluate(() => { const d = document.createElement('dialog'); d.id = 'd'; const m = document.querySelector('.product-media'); m.replaceWith(d); d.append(m); d.showModal(); d.style.width = '500px'; });
    await show(page, 1);
    for (let i = 0; i < 5; i += 1) {
      const ok = await openModel(page);
      if (i % 2) await page.keyboard.press('Escape'); else await page.locator(`${M(101)} [data-model-close]`).click();
      const got = [ok, await state(page), await viewers(page), await who(page), await page.evaluate(() => document.getElementById('d').open)];
      check(`J2 round ${i + 1} ${i % 2 ? 'Esc' : 'button'}`, got[0] && got[1] === 'none' && got[2] === 0 && got[3].includes('View in 3D') && got[4], got);
    }
    await press(page); await page.keyboard.press('Escape'); await page.waitForTimeout(3000);
    check('J2 Esc while loading cancels', await state(page) === 'none' && await viewers(page) === 0 && await page.evaluate(() => document.getElementById('d').open), await state(page));
    check('J2 0 pageerror', !errors.length, errors);
  },
  async slide() {
    const { page, errors } = await setup();
    await show(page, 1); await openModel(page);
    await page.mouse.wheel(0, 1500); await page.waitForTimeout(600);
    check('page scroll keeps it open', await state(page) === 'open');
    await page.evaluate(() => scrollTo(0, 0));
    await page.locator('.carousel__dot').nth(2).click(); await page.waitForTimeout(1500);
    check('J2 slide change removes the viewer, no focus pull', await state(page) === 'none' && await viewers(page) === 0 && !(await who(page)).includes('3D'), [await state(page), await viewers(page), await who(page)]);
    await show(page, 1); await press(page); await page.locator('.carousel__dot').nth(2).click(); await page.waitForTimeout(4000);
    check('J2 slide change while loading', await state(page) === 'none' && await viewers(page) === 0);
    await show(page, 3); check('J2 second model opens', await openModel(page, 102));
    check('J2 0 pageerror', !errors.length, errors);
  },
  async swap() {
    for (const phase of (process.env.PHASE || 'open,loading,removed,moved,movedgrid').split(',')) {
      const { page, errors, context } = await setup({ grid: phase === 'movedgrid' });
      if (phase !== 'movedgrid') await show(page, 1);
      if (phase === 'open' || phase === 'removed') await openModel(page);
      else {
        await context.route(RE.glb, async (route) => { await new Promise((r) => setTimeout(r, 5000)); await route.continue().catch(() => {}); });
        await press(page); await page.waitForSelector(`${M(101)} model-viewer`, { state: 'attached' });
      }
      check(`(swap at ${phase}: state)`, await state(page) === (phase === 'open' || phase === 'removed' ? 'open' : 'loading'));
      await page.evaluate(([phase, text]) => {
        const old = document.querySelector('.product-media'); window.old = old; window.atMove = old.querySelector('product-model').dataset.state;
        if (phase === 'removed') old.remove();
        else if (phase.startsWith('moved')) document.querySelector('main').append(old);
        else old.replaceWith(document.importNode(new DOMParser().parseFromString(text, 'text/html').querySelector('.product-media'), true));
      }, [phase, media(false)]);
      await page.waitForTimeout(3000);
      const left = await page.evaluate(() => window.old.querySelectorAll('model-viewer').length);
      // Moving the gallery puts its track back at the first slide: a model on slide 2 is out of sight then, and must not open there (B-N2)
      if (phase === 'moved') {
        await page.waitForTimeout(4000);
        const index = await page.evaluate(() => document.querySelector('carousel-slider').index);
        check('J9 moved while loading, slide out of sight: closed', index === 0 && await state(page) === 'none' && await viewers(page) === 0 && !(await who(page)).startsWith('model-viewer'), [index, await state(page), await who(page)]);
        await show(page, 1);
        check('J9 moved while loading, slide out of sight: opens when pressed again', await openModel(page), await state(page));
      } else if (phase === 'movedgrid') check('J9 moved while loading, still in view: loads again', await waitState(page, 'open'), [await page.evaluate(() => window.atMove), await state(page)]);
      else check(`J2 ${phase} then swapped: old viewer gone`, left === 0 && await viewers(page) === 0, [left, await viewers(page)]);
      if (phase === 'open' || phase === 'loading') { await show(page, 1); check(`J2 ${phase}: new gallery opens`, await openModel(page)); }
      check(`J2 ${phase} 0 pageerror`, !errors.length, errors);
      await context.close();
    }
  },
  async keys() {
    const { page } = await setup();
    // When the viewer disappears, the reason: every state, the slide and the failed requests, with their time
    await page.evaluate((s) => { window.trail = []; const el = document.querySelector(s); new MutationObserver(() => window.trail.push([Math.round(performance.now()), el.dataset.state ?? 'none', document.querySelector('carousel-slider').index])).observe(el, { attributes: true, attributeFilter: ['data-state'] }); }, M(101));
    const lost = []; page.on('requestfailed', (r) => lost.push(r.url().slice(-50) + ' ' + r.failure()?.errorText));
    const report = async () => console.log('INFO keys trail', JSON.stringify([await page.evaluate(() => window.trail), lost]));
    // Tab to the button of the second model would change slide and so close this one: measured apart, out of the way here
    await page.evaluate((s) => { document.querySelector(s).hidden = true; document.querySelector(s).style.display = 'none'; }, M(102));
    await show(page, 1); const isOpen = await openModel(page); await page.waitForTimeout(2500);
    check('keys: opened and still open', isOpen && await state(page) === 'open'); await report();
    const theta = () => page.evaluate((s) => { const o = document.querySelector(s + ' model-viewer').getCameraOrbit(); return [o.theta, o.phi].map((n) => +n.toFixed(3)); }, M(101));
    const first = [await who(page)];
    for (const [key, axis] of [['ArrowRight', 0], ['ArrowLeft', 0], ['ArrowUp', 1], ['ArrowDown', 1]]) {
      const from = await theta(); await page.keyboard.press(key); await page.waitForTimeout(900); const to = await theta();
      check(`J4 ${key} turns the model, slide stays`, from[axis] !== to[axis] && await index(page) === 1, [from, to, await who(page)]);
    }
    const walk = async (key, stop) => { const list = []; for (let i = 0; i < 14; i += 1) { await page.keyboard.press(key); list.push(await who(page)); if (stop.test(list.at(-1))) break; } return list; };
    const tabindex = () => page.evaluate((s) => document.querySelector(s + ' model-viewer').getAttribute('tabindex'), M(101));
    const forward = await walk('Tab', /#after/); check('J4 Tab gets out', /#after/.test(forward.at(-1)), [first, forward, 'tabindex ' + await tabindex()]);
    const back = await walk('Shift+Tab', /#before/); check('J4 Shift+Tab gets out; one stop in the model', /#before/.test(back.at(-1)) && back.filter((w) => w.startsWith('model-viewer')).length === 1, back);
    const again = await walk('Tab', /#after/); check('J4 Tab from outside: one stop in the model', again.filter((w) => w.startsWith('model-viewer')).length === 1, again);
    await page.locator(`${M(101)} [data-model-close]`).click(); await openModel(page); await page.waitForTimeout(500);
    await page.keyboard.press('Tab'); const next = [await who(page)]; await page.keyboard.press('Tab'); next.push(await who(page)); console.log('INFO first Tabs right after opening', JSON.stringify(next)); await page.locator(M(101) + ' [data-model-close]').click(); await openModel(page); await page.waitForTimeout(500);
    const direct = await walk('Shift+Tab', /#before/); check('J4 Shift+Tab right after opening gets out', /#before/.test(direct.at(-1)), direct);
    // The visitor left while loading
    await show(page, 1); await page.locator(`${M(101)} [data-model-close]`).click(); await press(page); await page.locator('#after').focus(); await waitState(page, 'open');
    check('J2 visitor left while loading: focus not taken', await who(page) === 'button#after', await who(page));
  },
  async fail() {
    const cases = [['viewer blocked', RE.viewer, 'abort', 0, 2000, 'open'], ['viewer hangs, still hanging', RE.viewer, 'hang', 9500, 11500, 'any'], ['viewer hangs, then dies', RE.viewer, 'hang', 9500, 11500, 'open'], ['vendors blocked', RE.vendors, 'abort', 9500, 11500, 'any'], ['glb 404', RE.glb, '404', 0, 6000, 'open'], ['glb hangs', RE.glb, 'hang', 9500, 14000, 'open'], ['ui blocked', RE.ui, 'abort', 0, 8000, 'opens'], ['module blocked', RE.module, 'abort', 0, 2000, 'open']];
    for (const [name, re, how, min, max, retry] of cases) {
      const { page, context, errors, requests } = await setup();
      const held = [];
      const handler = (route) => (how === 'abort' ? route.abort() : how === '404' ? route.fulfill({ status: 404, body: '' }) : void held.push(route));
      await context.route(re, handler);
      await show(page, 1);
      const start = Date.now(); await press(page);
      if (retry === 'opens') { check(`J3 ${name}: still opens`, await waitState(page, 'open') && (await who(page)).startsWith('model-viewer'), Date.now() - start); await context.close(); continue; }
      const isError = await waitState(page, 'error'); const took = Date.now() - start;
      const look = await page.evaluate((s) => { const el = document.querySelector(s); return [getComputedStyle(el.querySelector('[data-model-error]')).display, getComputedStyle(el.querySelector('img')).visibility]; }, M(101));
      check(`J3 ${name}: error, cover, focus on the button`, isError && took >= min && took <= max && look[0] !== 'none' && look[1] === 'visible' && await viewers(page) === 0 && (browserName === 'webkit' || (await who(page)).includes('View in 3D')), [took, look, await who(page), errors.splice(0)]);
      await context.unroute(re, handler);
      if (name.endsWith('dies')) { await Promise.all(held.map((route) => route.abort())); await page.waitForTimeout(300); }
      const again = Date.now(); await press(page);
      const result = await Promise.race([waitState(page, 'open').then((ok) => ok && 'open'), waitState(page, 'error').then((ok) => ok && 'error')]);
      check(`J3 ${name}: pressed again`, retry === 'any' || result === 'open', [result, Date.now() - again, errors, 'requests ' + requests.filter((u) => re.test(u)).length]);
      await context.close();
    }
  },
  async slow() {
    // The viewer script answers after the timeout, when a second press has already asked for it again
    const { page, context, errors } = await setup();
    await context.route(RE.viewer, async (route) => { await new Promise((r) => setTimeout(r, 11500)); await route.continue().catch(() => {}); });
    await show(page, 1); await press(page); await waitState(page, 'error'); await press(page);
    check('slow script: second press ends open or error', await Promise.race([waitState(page, 'open'), waitState(page, 'error')]), await state(page));
    await page.waitForTimeout(14000);
    check('slow script: 0 pageerror', !errors.length, [await state(page), errors]);
    await context.close();
    // The model file keeps sending progress for longer than the timeout
    const second = await setup();
    await second.context.route(RE.glb, () => undefined);
    await show(second.page, 1); await press(second.page);
    await second.page.waitForSelector(`${M(101)} model-viewer`, { state: 'attached' });
    for (let i = 0; i < 4; i += 1) { await second.page.waitForTimeout(4000); await second.page.evaluate((s) => document.querySelector(s + ' model-viewer').dispatchEvent(new CustomEvent('progress', { detail: { totalProgress: 0.2 } })), M(101)); }
    check('J3 progress every 4 s for 16 s: still loading', await state(second.page) === 'loading');
    const from = Date.now(); await waitState(second.page, 'error'); const took = Date.now() - from;
    check('J3 error 10 s after the last progress', took > 9000 && took < 11500, took);
  },
  async ar() {
    const ANDROID = { userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36' };
    const init = () => { window.launched = []; document.addEventListener('shopify_xr_initialized', () => { window.xrAt = [performance.now(), performance.getEntriesByType('navigation')[0].loadEventEnd]; window.ShopifyXR.launchXR = (o) => window.launched.push(o); }); };
    const desktop = await setup({ init }); await desktop.page.waitForTimeout(3000);
    check('J5 desktop: hidden, 0 shopify-xr', await desktop.page.locator('[data-model-ar]').isHidden() && !desktop.requests.some((u) => u.includes('shopify-xr')));
    const { page, errors } = await setup({ init, context: ANDROID });
    const shown = await page.locator('[data-model-ar]').waitFor({ state: 'visible', timeout: 15000 }).then(() => true, () => false);
    check('J5 Android: shown, after load', shown, await page.evaluate(() => window.xrAt));
    if (shown) { for (const i of [0, 1, 3]) { await show(page, i); await page.locator('[data-model-ar]').click(); } }
    const launched = await page.evaluate(() => window.launched);
    check('J5 launchXR: image -> first model, then the current one', JSON.stringify(launched.map((l) => l.model3dId)) === '[101,101,102]' && launched[0].title === 'QA "3D"' && !errors.length, [launched, errors]);
    const blocked = await browser.newContext({ ...ANDROID }); await blocked.close();
    const third = await setup({ context: ANDROID, init: () => { const add = document.addEventListener; document.addEventListener = function a(t, ...r) { return t === 'shopify_xr_initialized' ? undefined : add.call(this, t, ...r); }; } });
    await third.page.waitForTimeout(3000);
    check('J5 library never ready: hidden, 0 pageerror', await third.page.locator('[data-model-ar]').isHidden() && !third.errors.length, third.errors);
  },
  async grid() {
    const { page } = await setup({ grid: true });
    check('grid is static', await page.evaluate(() => document.querySelector('carousel-slider').isStatic));
    check('grid: opens', await openModel(page)); await page.mouse.wheel(0, 1800); await page.waitForTimeout(700); await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(300);
    check('grid: page scroll keeps it open', await state(page) === 'open');
    check('grid: two models at once', await openModel(page, 102) && await state(page) === 'open');
  }
};
Object.assign(tests, {
  // The model file fails, the visitor changes colour (new element, same media), the network is back, one press
  async recolor() {
    for (const how of ['404', 'hang']) {
      const { page, context, errors, requests } = await setup();
      const handler = (route) => (how === '404' ? route.fulfill({ status: 404, body: '' }) : undefined);
      await context.route(RE.glb, handler);
      await show(page, 1); await press(page);
      check(`recolor ${how}: (first press fails)`, await waitState(page, 'error'));
      await context.unroute(RE.glb, handler);
      await page.evaluate((text) => document.querySelector('.product-media').replaceWith(document.importNode(new DOMParser().parseFromString(text, 'text/html').querySelector('.product-media'), true)), media(false));
      await show(page, 1);
      const start = Date.now(); await press(page);
      const result = await Promise.race([waitState(page, 'open').then((ok) => ok && 'open'), waitState(page, 'error').then((ok) => ok && 'error')]);
      check(`recolor ${how}: one press on the new element opens`, result === 'open', [result, Date.now() - start, requests.filter((u) => RE.glb.test(u)).map((u) => u.split('.glb')[1])]);
      await show(page, 3); await press(page, 102); await waitState(page, 'open', 102);
      check(`recolor ${how}: other model keeps its address`, requests.filter((u) => u.includes('m=102')).every((u) => !u.includes('retry')) && !errors.length, errors);
      await context.close();
    }
  },
  async box() {
    for (const how of ['ui', 'no ui']) {
      const { page, context } = await setup();
      if (how === 'no ui') await context.route(RE.ui, (route) => route.abort());
      await show(page, 1);
      await page.evaluate((s) => { window.seen = []; const el = document.querySelector(s); const look = () => { const box = el.querySelector(':scope > :is(.shopify-model-viewer-ui, model-viewer)'); if (box && el.dataset.state === 'loading') window.seen.push(+getComputedStyle(box).opacity); requestAnimationFrame(look); }; look(); }, M(101));
      const ok = await openModel(page);
      const got = await page.evaluate((s) => { const el = document.querySelector(s); return [Array.from(el.querySelectorAll('[data-model-viewer]'), (n) => n.localName + '.' + n.className + (n.parentElement === el ? '' : ' (inner)')), el.hasAttribute('aria-busy'), Math.max(...window.seen), window.seen.length]; }, M(101));
      check(`box ${how}: data-model-viewer on the direct child only, no aria-busy`, ok && got[0].length === 1 && got[0][0].startsWith(how === 'ui' ? 'div.shopify-model-viewer-ui' : 'model-viewer') && !got[1], got);
      check(`box ${how}: never visible while loading`, got[2] === 0, got);
      await context.close();
    }
  },
  // window.ShopifyXR is there before product-model-ar.js runs; relList "ar" is faked to get past the first gate on a desktop
  async xr() {
    const UA = (v) => ({ userAgent: `Mozilla/5.0 (Linux; Android ${v}; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36` });
    const fakeAr = () => { const real = DOMTokenList.prototype.supports; DOMTokenList.prototype.supports = function supports(t) { return t === 'ar' || real.call(this, t); }; };
    for (const [name, options, extra, isShown] of [['Android 14', UA(14), null, true], ['Android 6', UA(6), null, false], ['desktop', {}, null, false], ['desktop, relList says ar', {}, fakeAr, false]]) {
      const context = await browser.newContext(options);
      await context.addInitScript(() => { window.launched = []; });
      if (extra) await context.addInitScript(extra);
      const requests = []; const errors = [];
      context.on('request', (r) => requests.push(r.url()));
      await context.route(BASE + '/**', (route) => {
        const file = new URL(route.request().url()).pathname.slice(1);
        if (!file) return route.fulfill({ contentType: 'text/html', body: html(false).replace('<script defer src="/load_feature.js"></script>', '<script src="/xr.js"></script><script defer src="/load_feature.js"></script>') });
        // The AR module comes late, once the library has already told it is ready
        const send = () => route.fulfill({ contentType: file.endsWith('.css') ? 'text/css' : 'text/javascript', body: source(file) });
        return file === 'product-model-ar.js' ? new Promise((r) => setTimeout(r, 1500)).then(send) : send();
      });
      const page = await context.newPage(); page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(BASE + '/', { waitUntil: 'load' });
      const before = await page.evaluate(() => typeof window.ShopifyXR?.addModels + ' ' + !!customElements.get('product-model-ar'));
      await page.waitForTimeout(4000);
      const seen = await page.locator('[data-model-ar]').isVisible();
      check(`xr there first, ${name}: button ${isShown ? 'shown' : 'hidden'}, not requested again`, before === 'function false' && seen === isShown && !requests.some((u) => /shopify-xr/.test(u)) && !errors.length && await page.locator('[data-shopify-xr]').count() === 0, [before, seen, errors, requests.filter((u) => /shopify-xr/.test(u))]);
      if (isShown && seen) {
        await page.evaluate(() => { window.ShopifyXR.launchXR = (o) => window.launched.push(o.model3dId); });
        await page.locator('[data-model-ar]').click();
        check(`xr there first, ${name}: one launch`, JSON.stringify(await page.evaluate(() => window.launched)) === '[101]');
      }
      await context.close();
    }
  }
});

/* ---- product-model.js still on its way when the visitor moves on (PRD-29 E1-E5) ---- */
const MODULE_DELAY = 1500;
const SLIDE_SETTLE = 900; // longer than a smooth scroll of one slide
const AFTER_MODULE = 4000; // enough for the viewer to load and open, if it wrongly does
const FIRST_MODEL = 1; // slide index of 101
const NEXT_IMAGE = 2;
const SECOND_MODEL = 3; // slide index of 102
const LEAVE = {
  dot: (page) => page.locator('.carousel__dot').nth(NEXT_IMAGE).click(),
  next: (page) => page.locator('.carousel__next').click(),
  scroll: (page) => page.evaluate(() => { const track = document.querySelector('.carousel__track'); track.scrollBy({ left: track.clientWidth, behavior: 'smooth' }); })
};
// product-model.js waits until the returned function is called
const holdModule = async (context) => {
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  await context.route(RE.module, async (route) => { await gate; await route.fallback(); });
  return release;
};
const look = (page) => page.evaluate(() => {
  const carousel = document.querySelector('carousel-slider');
  const active = document.activeElement;
  const shown = carousel?.slides?.[carousel.index];
  return {
    index: carousel?.index,
    offset: shown && Math.round(Math.abs(shown.getBoundingClientRect().left - carousel.track.getBoundingClientRect().left)),
    states: Array.from(document.querySelectorAll('product-model'), (model) => model.dataset.state ?? 'none').join(),
    viewers: document.querySelectorAll('product-model model-viewer').length,
    viewerFocus: active.closest('model-viewer, .shopify-model-viewer-ui')?.closest('product-model').dataset.mediaId ?? 'none',
    focus: active.localName + ':' + (active.getAttribute('aria-label') ?? active.id),
    isDefined: !!customElements.get('product-model')
  };
});
const isGone = (got) => got.states === 'none,none' && got.viewers === 0 && got.viewerFocus === 'none' && got.index === NEXT_IMAGE && got.offset <= 1;

Object.assign(tests, {
  async late() {
    for (const [way, leave] of Object.entries(LEAVE)) {
      const { page, context, errors } = await setup();
      const release = await holdModule(context);
      await show(page, FIRST_MODEL);
      const start = Date.now(); await press(page); await leave(page); await page.waitForTimeout(SLIDE_SETTLE);
      const before = await look(page);
      check(`E1 ${way}: (slide left, module not there yet)`, before.states === 'loading,none' && !before.isDefined && before.index === NEXT_IMAGE && before.offset <= 1, before);
      await page.waitForTimeout(Math.max(0, MODULE_DELAY - (Date.now() - start))); release();
      await page.waitForTimeout(AFTER_MODULE);
      const after = await look(page);
      check(`E1 ${way}: stays closed, no viewer, focus not in it, slide kept`, after.isDefined && isGone(after) && !errors.length, [after, errors]);
      await show(page, FIRST_MODEL);
      check(`E1 ${way}: back, opens`, await openModel(page) && !errors.length, [await look(page), errors]);
      await context.close();
    }
  },
  async mid() {
    for (const way of ['dot', 'scroll']) {
      const arrivals = [];
      for (const part of [0.02, 0.3, 0.6]) {
        const { page, context, errors } = await setup();
        const release = await holdModule(context);
        await show(page, FIRST_MODEL); await press(page);
        // How much of the way is already scrolled when the element is defined
        await page.evaluate(() => {
          const track = document.querySelector('.carousel__track'); const from = track.scrollLeft;
          window.progress = () => (track.scrollLeft - from) / track.clientWidth;
          customElements.whenDefined('product-model').then(() => { window.arrival = window.progress(); });
        });
        const reached = page.waitForFunction((p) => window.progress() >= p, part).then(release);
        await LEAVE[way](page); await reached; await page.waitForTimeout(AFTER_MODULE);
        const after = await look(page); const arrival = await page.evaluate(() => window.arrival ?? -1); arrivals.push(+arrival.toFixed(2));
        check(`E2 ${way}, module at ${Math.round(arrival * 100)}% of the way: stays closed`, isGone(after) && !errors.length, [after, errors]);
        await show(page, FIRST_MODEL);
        check(`E2 ${way}: back, opens`, await openModel(page) && !errors.length, errors);
        await context.close();
      }
      check(`E2 ${way}: (at least one arrival during the scroll)`, arrivals.some((a) => a > 0.01 && a < 0.99), arrivals);
    }
  },
  async enter() {
    const { page, context, errors } = await setup();
    await show(page, FIRST_MODEL); await openModel(page); await page.locator(`${M(101)} [data-model-close]`).click(); // the module is there
    await show(page, SECOND_MODEL);
    const firstRatio = await page.evaluate(([selector, index]) => new Promise((resolve) => {
      const model = document.querySelector(selector); const carousel = document.querySelector('carousel-slider');
      model.dataset.state = 'loading';
      carousel.go(index);
      carousel.slides[index].append(model); // connects again, like an upgrade: it opens itself
      new IntersectionObserver((entries, observer) => { observer.disconnect(); resolve(entries[0].intersectionRatio); }, { root: carousel.track }).observe(model);
    }), [M(101), FIRST_MODEL]);
    check('E3 (first report: slide not in view yet)', firstRatio === 0, firstRatio);
    const isOpen = await waitState(page, 'open', 101, 15000); await page.waitForTimeout(SLIDE_SETTLE);
    const got = await look(page);
    check('E3 slide on its way in: not closed, opens', isOpen && got.states === 'open,none' && got.viewers === 1 && got.index === FIRST_MODEL && got.offset <= 1 && !errors.length, [got, errors]);
    await context.close();
  },
  async two() {
    const { page, context, errors } = await setup();
    const release = await holdModule(context);
    await show(page, FIRST_MODEL); const start = Date.now(); await press(page);
    await page.locator('.carousel__dot').nth(SECOND_MODEL).click(); await page.waitForTimeout(SLIDE_SETTLE); await press(page, 102);
    const before = await look(page);
    check('E4 (both pressed, module not there yet)', before.states === 'loading,loading' && !before.isDefined, before);
    await page.waitForTimeout(Math.max(0, MODULE_DELAY - (Date.now() - start))); release();
    const isOpen = await waitState(page, 'open', 102); await page.waitForTimeout(AFTER_MODULE);
    const got = await look(page);
    check('E4 only the second opens, focus in it', isOpen && got.states === 'none,open' && got.viewers === 1 && got.viewerFocus === '102' && got.index === SECOND_MODEL && got.offset <= 1 && !errors.length, [got, errors]);
    await context.close();
  },
  async single() {
    const frame = (content) => `<div class="product-media"><div class="product-media__frame">${content}</div></div>`;
    const oneSlide = `<carousel-slider class="carousel carousel--hero" role="group" aria-label="Media" data-label-slide="Slide [i]"><div class="carousel__track" role="group" aria-label="Media" aria-live="polite">${slide(101, 'model', 1)}</div></carousel-slider>`;
    const BLOCKED = 'carousel script blocked'; // the tag is there, its "slides" is not
    const cases = {
      'no slide, no carousel': { gallery: frame(`<div>${model(101)}</div>`), hasCarousel: false },
      'slide without carousel': { gallery: frame(`<div>${slide(101, 'model', 1)}</div>`), hasCarousel: false },
      'carousel of one slide': { gallery: frame(oneSlide) },
      [BLOCKED]: { hasCarousel: false }
    };
    for (const [name, options] of Object.entries(cases)) {
      const { page, context, errors } = await setup(options);
      if (name === BLOCKED) {
        await page.evaluate((index) => { const track = document.querySelector('.carousel__track'); track.scrollTo({ left: track.clientWidth * index, behavior: 'instant' }); }, FIRST_MODEL);
        await page.waitForTimeout(400);
      }
      const isOpen = await openModel(page); await page.waitForTimeout(1500);
      const got = await look(page);
      check(`E5 ${name}: opens and stays open, focus in it, 0 pageerror`, isOpen && got.states.startsWith('open') && got.viewers === 1 && got.viewerFocus === '101' && !errors.length, [got, errors]);
      await context.close();
    }
  },
  async shared() {
    const { page, context, errors } = await setup({ grid: true });
    await context.route(/\.glb\?m=101/, async (route) => { await new Promise((r) => setTimeout(r, 6000)); await route.continue().catch(() => {}); });
    await press(page, 101); await press(page, 102);
    const isSecondOpen = await waitState(page, 'open', 102); await page.waitForTimeout(300);
    const before = await look(page);
    check('E5 grid: (second open and in use, first still loading)', isSecondOpen && before.states === 'loading,open' && before.viewerFocus === '102', before);
    const isFirstOpen = await waitState(page, 'open', 101); await page.waitForTimeout(700);
    const got = await look(page);
    check('E5 grid: both open, the late one does not take the focus', isFirstOpen && got.states === 'open,open' && got.viewers === 2 && got.viewerFocus === '102' && !errors.length, [got, errors]);
    await context.close();
  }
});

/* ---- FIX-66: slides out of view and Tab ---- */
const TAB = browserName === 'webkit' ? 'Alt+Tab' : 'Tab'; // plain Tab skips buttons in Safari
const TAB_LIMIT = 20;
const FRAME_SLIDE = 2;
const withFrame = (options = {}) => setup({ ...options, gallery: media(!!options.grid, 'frame') });
const spotOf = (page) => page.evaluate(() => {
  const active = document.activeElement; const carousel = document.querySelector('carousel-slider');
  return {
    index: carousel.index,
    states: Array.from(document.querySelectorAll('product-model'), (el) => el.dataset.state ?? 'none').join(),
    inert: Array.from(document.querySelectorAll('.carousel__slide'), (el) => +el.hasAttribute('inert')).join(''),
    at: Array.from(document.querySelectorAll('.carousel__slide')).findIndex((el) => el.contains(active)),
    focus: active.id || active.getAttribute('aria-label') || active.localName
  };
});
Object.assign(tests, {
  async tab() {
    for (const [name, at, id] of [['first model', FIRST_MODEL, 101], ['second model', SECOND_MODEL, 102], ['iframe', FRAME_SLIDE, null]]) {
      for (const key of [TAB, 'Shift+' + TAB]) {
        const { page, context, errors } = await withFrame();
        await show(page, at); if (id) await openModel(page, id);
        await page.waitForTimeout(1500);
        const want = await spotOf(page);
        const isForward = key === TAB; const end = isForward ? 'after' : 'before'; const steps = [];
        await page.locator(isForward ? '#before' : '#after').focus();
        while (steps.length < TAB_LIMIT && steps.at(-1)?.focus !== end) { await page.keyboard.press(key); await page.waitForTimeout(350); steps.push(await spotOf(page)); }
        const isKept = steps.every((s) => s.index === at && s.states === want.states && (s.at === -1 || s.at === at));
        check(`F1 ${name}, ${key}: slide and model kept, its controls reached, gets out`, isKept && want.index === at && (!id || want.states.includes('open')) && steps.some((s) => s.at === at) && steps.at(-1).focus === end && !errors.length, steps.map((s) => [s.index, s.states, s.focus].join(' ')));
        await context.close();
      }
    }
  },
  async inert() {
    const { page, context, errors } = await withFrame({ grid: true });
    const at = async (width) => { await page.setViewportSize({ width, height: 900 }); await page.waitForTimeout(700); return spotOf(page); };
    const seen = { grid: (await spotOf(page)).inert, phone: (await at(600)).inert };
    await show(page, FIRST_MODEL); seen.model = (await spotOf(page)).inert;
    await show(page, FRAME_SLIDE); seen.frame = (await spotOf(page)).inert;
    seen.gridAgain = (await at(1000)).inert; seen.phoneAgain = (await at(600)).inert;
    check('F2 grid 0 inert, carousel all but the current, image never', Object.values(seen).join() === '0000,0111,0011,0101,0000,0101', seen);
    const removed = await page.evaluate(() => { const c = document.querySelector('carousel-slider'); window.home = c.parentElement; window.kept = c; c.remove(); return c.querySelectorAll('[inert]').length; });
    await page.evaluate(() => window.home.append(window.kept)); await page.waitForTimeout(500);
    const back = await spotOf(page);
    check('F2 removed: 0 inert, put back: right again', removed === 0 && back.inert === '0111', [removed, back]);
    await at(1000); await openModel(page, 102); const before = await spotOf(page); const after = await at(600);
    check('F2 model in use in the grid, then carousel: focus not on the body', before.states === 'none,open' && after.focus !== 'body' && !errors.length, [before, after, errors]);
    await context.close();
  },
  async leave() {
    const go = (page, i) => page.evaluate((n) => { document.querySelector('carousel-slider').go(n); }, i);
    const run = async (name, act, isRight) => {
      const { page, context, errors } = await withFrame();
      await show(page, FIRST_MODEL); await act(page, context);
      const now = await spotOf(page); await page.waitForTimeout(2500); const later = await spotOf(page);
      check('F3 ' + name, isRight(now) && isRight(later) && !errors.length, [now, later, errors]);
      await context.close();
    };
    const control = (page, name) => page.locator(`${M(101)} [data-model-${name}]`);
    // Long enough for the scroll to end and the model to see that it is out of view
    const isGoneWith = (focus) => (s) => s.index === FRAME_SLIDE && s.focus === focus && s.states === 'none,none' && s.inert === '0101';
    const isInModel = (s) => s.index === FIRST_MODEL && s.states === 'open,none' && s.at === FIRST_MODEL && s.inert === '0011';
    const leaveBy = async (page, focus) => { await openModel(page); if (focus) await focus(); await go(page, FRAME_SLIDE); };
    await run('focus in the model: to the track', async (page) => { await leaveBy(page); const at = await spotOf(page); check('F3 (at once, in the same step)', at.focus === 'c-track', at); await page.waitForTimeout(1200); }, isGoneWith('c-track'));
    await run('focus on the close button: to the track', async (page) => { await leaveBy(page, () => control(page, 'close').focus()); await page.waitForTimeout(1200); }, isGoneWith('c-track'));
    await run('arrow on the open button: to the track', async (page) => { await control(page, 'open').focus(); await page.keyboard.press('ArrowRight'); }, isGoneWith('c-track'));
    await run('focus on a dot: stays', async (page) => { await openModel(page); await page.locator('.carousel__dot').nth(FRAME_SLIDE).focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(1200); }, isGoneWith('Go to slide 3'));
    await run('focus outside: stays', async (page) => { await leaveBy(page, () => page.locator('#after').focus()); await page.waitForTimeout(1200); }, isGoneWith('after'));
    await run('left while the model file loads: to the track, stays closed', async (page, context) => {
      await context.route(RE.glb, async (route) => { await new Promise((r) => setTimeout(r, 1500)); await route.continue().catch(() => {}); });
      await control(page, 'open').focus(); await page.keyboard.press('Enter');
      await page.waitForSelector(`${M(101)} model-viewer`, { state: 'attached' }); await go(page, FRAME_SLIDE); await page.waitForTimeout(1200);
    }, isGoneWith('c-track'));
    await run('pressed while the slide is on its way in: opens', async (page) => {
      await show(page, SECOND_MODEL); await go(page, FIRST_MODEL);
      await control(page, 'open').focus(); await page.keyboard.press('Enter'); await waitState(page, 'open');
    }, isInModel);
    if (browserName === 'chromium') await run('full screen and back: model kept', async (page) => {
      await openModel(page); await page.evaluate((s) => document.querySelector(s + ' [data-model-viewer]').requestFullscreen(), M(101)); await page.waitForTimeout(800);
      const full = await spotOf(page); check('F3 (in full screen)', isInModel(full) && await page.evaluate(() => !!document.fullscreenElement), full);
      await page.evaluate(() => document.exitFullscreen()); await page.waitForTimeout(500);
    }, isInModel);
    const { page, context, errors } = await withFrame({ hasCarousel: false });
    await page.evaluate((i) => { const track = document.querySelector('.carousel__track'); track.scrollTo({ left: track.clientWidth * i, behavior: 'instant' }); }, FIRST_MODEL);
    await openModel(page); await page.addScriptTag({ content: source('carousel-slider.js').toString('utf8') }); await page.waitForTimeout(1500);
    const got = await spotOf(page);
    check('F3 carousel script arrives after the model opened: model kept, focus in it', isInModel(got) && !errors.length, [got, errors]);
    await context.close();
  }
});

let browser;
(async () => {
  browser = await pw[browserName].launch();
  for (const part of parts) if (!tests[part]) check(part + ': unknown part', false); else await tests[part]().catch((e) => check(part + ' ran', false, String(e).slice(0, 400)));
  await browser.close();
  console.log(failed ? `FAILED ${failed}` : 'ALL PASS', browserName, process.env.MUTANT || '');
  process.exit(failed ? 1 : 0);
})();
