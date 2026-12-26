/* PRD-29 Task.03c, static page (no storefront): real quick-view.js, product-model.js, main-product-loader.js, carousel-slider.js,
   overlay-dialog.js in a real <dialog>; product-form.js and the section response are stand-ins; real viewer from Shopify's CDN.
   node quick-view-3d-static.cjs [chromium|firefox|webkit] [idle,early,paths,cover,esc,fail]   exit 0 pass, 1 fail
   MUTANT=keep|nocover|nolisten|noretry|nocatch|eager|nofocus|noesc  breaks the code on purpose (in memory only): the run must FAIL.
   FEATURE=<path> Shopify's load_features script, saved locally. */
const fs = require('fs');
const path = require('path');
const pw = require('C:/Users/Le Dung/Desktop/VN-003/tools/node_modules/@playwright/test');
const THEME = path.resolve(__dirname, '../..') + '/';
const FEATURE = process.env.FEATURE || 'C:/Users/Le Dung/Desktop/VN-003/tools/qa/.state/m3d/src-load_feature-ed94c51f.js';
const BASE = 'http://localhost:4999';
const browserName = process.argv[2] || 'chromium';
const parts = (process.argv[3] || 'idle,early,paths,cover,esc,fail').split(',');
const GLB = 'https://cdn.shopify.com/3d/models/o/00cdf8a78c9f464c/WaterBottle.glb';
const RE = { module: /\/product-model\.js/, viewer: /model-viewer\/v[\d.]+\/model-viewer\.js/, glb: /\.glb/, any: /product-model\.js|model-viewer|\.glb/ };
const PIX = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='500' height='500'%3E%3Crect width='500' height='500' fill='%23cde'/%3E%3C/svg%3E";

const MUTANTS = {
  keep: ['quick-view.js', "content.querySelectorAll('product-model').forEach((model) => model.replaceWith(...model.querySelectorAll(':scope > img')));", ''],
  nocover: ['quick-view.js', "model.replaceWith(...model.querySelectorAll(':scope > img'))", 'model.remove()'],
  nolisten: ['quick-view.js', "content.addEventListener('click', loadModel, { signal: controller.signal });", ''],
  noretry: ['quick-view.js', "url.searchParams.set('quick-view-retry', modelImportFailures);", ';'],
  nocatch: ['quick-view.js', "model.dataset.state = 'error';", ''],
  eager: ['quick-view.js', "const SECTION_ID = 'quick-view';", "import '/product-model.js?v=1';\nconst SECTION_ID = 'quick-view';"],
  // not merely removed: a native dialog gives the focus back by itself, so this one drops it after the close
  nofocus: ['quick-view.js', 'if (link.isConnected) link.focus(', 'if (link.isConnected) link.blur('],
  noesc: ['product-model.js', 'event.preventDefault();\n        event.stopPropagation();\n        this.closeByUser();', 'this.closeByUser();'],
};
const mutant = MUTANTS[process.env.MUTANT];
if (process.env.MUTANT && !mutant) throw new Error('unknown mutant: ' + process.env.MUTANT);
const source = (name) => {
  const text = fs.readFileSync(THEME + 'assets/' + name, 'utf8').replace(/\r\n/g, '\n');
  if (!mutant || mutant[0] !== name) return text;
  const pieces = text.split(mutant[1]);
  if (pieces.length !== 2) throw new Error(`mutant target found ${pieces.length - 1} times: ${process.env.MUTANT}`);
  return pieces.join(mutant[2]);
};
if (mutant) source(mutant[0]); // a stale target stops the run here, not inside a request
const STUB_FORM = `export const fetchHtml = (url) => fetch(url).then((r) => r.text());
export const productSectionUrl = () => '/section';
export const installStyle = () => {};
export const bindProductForm = (content, options) => { window.form = options; };`;

const css = (file) => fs.readFileSync(THEME + file, 'utf8').split(/{%-? stylesheet -?%}/)[1].split(/{%-? endstylesheet/)[0];
const TOKENS = ':root{--stf-size-44:2.75rem;--stf-size-64:4rem;--stf-space-24:1.5rem;--stf-space-4:.25rem;--stf-border-bold:2px;--stf-radius-full:999px;--stf-z-raised:1;--stf-color-on-media:#fff;--stf-color-scrim:rgba(0,0,0,.7);--stf-scheme-text:#000;--stf-duration-base:300ms}';
const model = `<product-model class="sn-product-model" data-media-id="101" data-src="//localhost:4999/product-model.js?v=1"><img src="${PIX}" width="500" height="500" alt="Bottle"><button type="button" class="sn-product-model__open" data-model-open aria-label="View in 3D">o</button><button type="button" class="sn-product-model__close" data-model-close aria-label="Close 3D view">x</button><p class="sn-product-model__error" data-model-error>The 3D view could not be loaded.</p><template><model-viewer touch-action="pan-y" src="${GLB}" camera-controls="true" style="--poster-color: transparent;" data-shopify-feature="1.12" data-shopify-media-id="101" alt="Bottle"></model-viewer></template></product-model>`;
const slide = (id, inner, type = '') => `<div class="carousel__slide" role="group" aria-label="${id}" data-media-id="${id}"${type && ` data-media-type="${type}"`}>${inner}</div>`;
const IMG = `<img src="${PIX}" width="500" height="500" alt="">`;
const SECTION = `<div class="quick-view" data-quick-view-content><carousel-slider class="carousel carousel--hero carousel--controls-bottom" role="group" aria-label="Media" data-label-slide="Slide [i]"><div class="carousel__controls"><button type="button" class="carousel__button carousel__prev" aria-label="Previous">p</button><div class="carousel__dots">${[1, 2, 3].map((i) => `<button type="button" class="carousel__dot" aria-label="Go to slide ${i}"></button>`).join('')}</div><button type="button" class="carousel__button carousel__next" aria-label="Next">n</button></div><div class="visually-hidden" role="status" data-carousel-status></div><div class="carousel__track" role="group" aria-label="Media" tabindex="0" aria-live="polite">${slide(101, model, 'model')}${slide(2, IMG)}${slide(3, IMG)}</div></carousel-slider><h2 id="QuickViewTitle-1">Bottle</h2><button type="button" id="buy">Buy</button></div>`;
// loader: the product page also has main-product-loader.js, which listens for the same press
const html = (loader) => `<!doctype html><html lang="en"><head><title>t</title><script>window.Shopify={modules:true}</script><link rel="stylesheet" href="/base.css"><style>${TOKENS}dialog{width:520px;max-height:90vh}${css('snippets/carousel.liquid')}${css('snippets/product-model.liquid')}</style><script defer src="/load_feature.js"></script><script defer src="/overlay-dialog.js"></script></head><body><a id="link" href="/products/bottle">Quick view</a>
<div data-quick-view-root data-product-form-src="/product-form.js"><dialog id="qv" data-overlay-dialog aria-labelledby="qv-title"><h2 id="qv-title">Quick view</h2><button type="button" id="x" commandfor="qv" command="close">X</button><div role="status" data-quick-view-status></div><div data-quick-view-content></div></dialog></div>
<script type="module" src="/carousel-slider.js"></script>${loader ? '<script type="module" src="/main-product-loader.js"></script>' : ''}<script type="module">import * as quickView from '/quick-view.js'; document.getElementById('link').addEventListener('click', (e) => { e.preventDefault(); quickView.open(e.currentTarget, e.detail); }); window.ready = true;</script></body></html>`;

let failed = 0;
let browser;
const check = (name, ok, detail = '') => { if (!ok) failed += 1; console.log(`${ok ? 'PASS' : 'FAIL'} [${browserName}] ${name}`, detail === '' ? '' : JSON.stringify(detail)); };
const M = 'dialog product-model';

async function setup(loader) {
  const context = await browser.newContext({ viewport: { width: 1000, height: 900 } });
  const requests = [];
  context.on('request', (r) => requests.push(r.url()));
  await context.route(BASE + '/**', (route) => {
    const name = new URL(route.request().url()).pathname.slice(1);
    const send = (body, contentType = 'text/javascript') => route.fulfill({ body, contentType });
    if (!name) return send(html(loader), 'text/html');
    if (name === 'section') return send(SECTION, 'text/html');
    if (name === 'product-form.js') return send(STUB_FORM);
    if (name === 'load_feature.js') return send(fs.readFileSync(FEATURE));
    if (!fs.existsSync(THEME + 'assets/' + name)) return route.fulfill({ status: 404, body: '' });
    return send(source(name), name.endsWith('.css') ? 'text/css' : 'text/javascript');
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 200)));
  await page.goto(BASE + '/');
  await page.waitForFunction(() => window.ready);
  return { context, page, errors, requests };
}
const openDialog = async (page) => { await page.locator('#link').click(); await page.waitForFunction(() => document.getElementById('qv').open && document.querySelector('carousel-slider').go); };
const press = (page) => page.locator(`${M} [data-model-open]`).click();
const snap = (page) => page.evaluate(() => {
  const a = document.activeElement;
  return {
    dialog: document.getElementById('qv').open,
    state: document.querySelector('dialog product-model')?.dataset.state ?? 'none',
    viewers: document.querySelectorAll('model-viewer').length, // the <template> one is inert and not counted
    focus: a.id || a.getAttribute('aria-label') || a.localName,
  };
});
const waitState = (page, want, timeout = 30000) => page.waitForFunction((w) => (document.querySelector('dialog product-model')?.dataset.state ?? 'none') === w, want, { timeout }).then(() => true, () => false);
const openModel = async (page) => { await press(page); return waitState(page, 'open'); };
const delayModule = (context, ms) => context.route(RE.module, async (route) => { await new Promise((r) => setTimeout(r, ms)); await route.fallback().catch(() => {}); });
const count = (requests, re) => requests.filter((u) => re.test(u)).length;

const PATHS = {
  X: (page) => page.locator('#x').click(),
  Esc: async (page) => { await page.locator('#x').focus(); await page.keyboard.press('Escape'); },
  backdrop: (page) => page.mouse.click(5, 5),
  slide: (page) => page.locator('.carousel__dot').nth(1).click(),
  variant: (page) => page.evaluate((markup) => window.form.render(markup), SECTION),
};
const CLOSES_DIALOG = ['X', 'Esc', 'backdrop'];

const tests = {
  async idle() {
    for (const loader of [false, true]) {
      const { page, context, requests, errors } = await setup(loader);
      await openDialog(page); await page.waitForTimeout(2500);
      check(`P1 loader=${loader}: not pressed, 0 request`, count(requests, RE.any) === 0 && !errors.length, requests.filter((u) => RE.any.test(u)));
      await context.close();
    }
  },
  async early() {
    for (const loader of [false, true]) for (const presses of [1, 3]) for (const late of [1500, 0]) {
      const { page, context, requests, errors } = await setup(loader);
      if (late) await delayModule(context, late);
      await openDialog(page);
      for (let i = 0; i < presses; i += 1) await press(page);
      const atOnce = (await snap(page)).state;
      const opened = await waitState(page, 'open'); await page.waitForTimeout(500);
      const got = await snap(page);
      check(`N2 loader=${loader} presses=${presses} module ${late ? 'late' : 'fast'}: one viewer`, opened && got.viewers === 1 && count(requests, RE.module) === 1 && count(requests, RE.glb) === 1 && (!late || atOnce === 'loading') && !errors.length, [atOnce, got, count(requests, RE.module), errors]);
      await context.close();
    }
  },
  async paths() {
    for (const [name, run] of Object.entries(PATHS)) for (const phase of ['open', 'module pending']) {
      const { page, context, errors, requests } = await setup(true);
      if (phase !== 'open') await delayModule(context, 2500);
      await openDialog(page);
      if (phase === 'open') await openModel(page);
      else await press(page);
      await run(page); await page.waitForTimeout(phase === 'open' ? 900 : 4000);
      const got = await snap(page);
      const closes = CLOSES_DIALOG.includes(name);
      check(`N2 ${name} at ${phase}: model gone`, got.viewers === 0 && got.state === 'none' && got.dialog === !closes, got);
      if (closes) check(`A ${name} at ${phase}: focus on the quick view link`, got.focus === 'link', got);
      if (closes) await openDialog(page);
      if (name === 'slide') { await page.locator('.carousel__dot').nth(0).click(); await page.waitForTimeout(900); }
      const again = await openModel(page);
      check(`N2 ${name} at ${phase}: opens again`, again && (await snap(page)).viewers === 1 && !errors.length, [await snap(page), errors, count(requests, RE.module)]);
      await context.close();
    }
  },
  // The dialog fades out after it is closed: its slide must still show the cover, at the same size
  async cover() {
    const measure = (page) => page.evaluate(() => {
      const slide = document.querySelector('dialog .carousel__slide[data-media-id="101"]');
      const image = slide.querySelector('img');
      const size = (element) => { const box = element?.getBoundingClientRect(); return box ? [Math.round(box.width), Math.round(box.height)].join('x') : 'none'; };
      return { covers: slide.querySelectorAll(':scope > img').length, visibility: image ? getComputedStyle(image).visibility : 'none', slide: size(slide), image: size(image) };
    });
    for (const name of CLOSES_DIALOG) for (const phase of ['open', 'module pending']) {
      const { page, context, errors } = await setup(true);
      if (phase !== 'open') await delayModule(context, 1500);
      await openDialog(page);
      const before = await measure(page);
      if (phase === 'open') await openModel(page); else await press(page);
      await PATHS[name](page); await page.waitForTimeout(400);
      const isClosed = !(await snap(page)).dialog;
      // This page has no fade: laid out by hand, the closed dialog is what the visitor sees during it
      await page.evaluate(() => { document.getElementById('qv').style.display = 'block'; });
      const after = await measure(page);
      check(`N2 ${name} at ${phase}: cover left in the slide, same height`, isClosed && after.covers === 1 && after.visibility === 'visible' && after.slide === before.slide && after.image === before.image && !errors.length, [before, after, errors]);
      await context.close();
    }
  },
  async esc() {
    for (const loader of [false, true]) {
      const { page, context, errors } = await setup(loader);
      await openDialog(page);
      await openModel(page); await page.waitForTimeout(1200);
      const inside = (await snap(page)).focus;
      await page.keyboard.press('ArrowRight'); await page.waitForTimeout(400);
      check(`A loader=${loader}: focus in the model, arrow keeps the slide`, /model-viewer|Bottle/i.test(inside) && await page.evaluate(() => document.querySelector('carousel-slider').index) === 0, [inside]);
      await page.keyboard.press('Escape'); await page.waitForTimeout(700);
      const first = await snap(page);
      check(`A loader=${loader}: first Esc closes 3D only, focus on the open button`, first.dialog && first.viewers === 0 && first.state === 'none' && first.focus === 'View in 3D', first);
      await page.keyboard.press('Escape'); await page.waitForTimeout(700);
      const second = await snap(page);
      check(`A loader=${loader}: second Esc closes the dialog, focus on the link`, !second.dialog && second.focus === 'link', second);
      // Esc held or pressed twice in a row must not leave a viewer behind
      await openDialog(page); await openModel(page); await page.waitForTimeout(1200);
      await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.waitForTimeout(700);
      const twice = await snap(page);
      check(`A loader=${loader}: two Esc in a row: both closed`, !twice.dialog && twice.viewers === 0 && twice.focus === 'link' && !errors.length, [twice, errors]);
      await context.close();
    }
  },
  async fail() {
    for (const loader of [false, true]) for (const [name, re, how] of [['module', RE.module, 'abort'], ['viewer', RE.viewer, 'abort'], ['glb', RE.glb, '404']]) {
      const { page, context, errors, requests } = await setup(loader);
      const handler = (route) => (how === 'abort' ? route.abort() : route.fulfill({ status: 404, body: '' }));
      await context.route(re, handler);
      await openDialog(page); await press(page);
      const isError = await waitState(page, 'error', 25000);
      const shown = await page.evaluate(() => getComputedStyle(document.querySelector('dialog [data-model-error]')).display);
      const got = await snap(page);
      check(`N3 loader=${loader} ${name}: error text, dialog stays`, isError && shown !== 'none' && got.dialog && got.viewers === 0, [got, shown]);
      // the form and the dialog still work: a variant render, close, open again
      await page.evaluate((markup) => window.form.render(markup), SECTION);
      await page.locator('#x').click(); await openDialog(page);
      await context.unroute(re, handler);
      const again = await openModel(page);
      // a browser may keep a failed import, so the second try of the module has to ask for another address
      const asked = requests.filter((u) => re.test(u));
      check(`N3 loader=${loader} ${name}: pressed again, opens`, again && !errors.length && (name !== 'module' || new Set(asked).size === asked.length),[await snap(page), errors, requests.filter((u) => re.test(u)).map((u) => u.slice(-40))]);
      await context.close();
    }
    // Pressed again on the same element, without a new render
    const { page, context, errors } = await setup(false);
    const handler = (route) => route.abort();
    await context.route(RE.module, handler);
    await openDialog(page); await press(page); await waitState(page, 'error');
    await press(page); await page.waitForTimeout(700);
    check('N3 still failing: error again', (await snap(page)).state === 'error', await snap(page));
    await context.unroute(RE.module, handler);
    check('N3 same element, third press opens', await openModel(page) && !errors.length, [await snap(page), errors]);
    await context.close();
  },
};

(async () => {
  browser = await pw[browserName].launch();
  for (const part of parts) if (!tests[part]) check(part + ': unknown part', false); else await tests[part]().catch((e) => check(part + ' ran', false, String(e).slice(0, 300)));
  await browser.close();
  console.log(failed ? `FAILED ${failed}` : 'ALL PASS', browserName, process.env.MUTANT || '');
  process.exit(failed ? 1 : 0);
})();
