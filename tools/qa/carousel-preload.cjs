// carousel-preload.cjs: a carousel with data-preload-ahead asks for the images around the current slide ahead
// (home-lifestyle Task.10). Static, no storefront: an internal server prints the pages, delays the images and logs them.
// Run: node tools/qa/carousel-preload.cjs [--base <theme dir under test>] [--ref <theme dir without the preload>]
//      [--only chromium,firefox,webkit] [--widths 414,1440] [--delay <ms per image>] [--case <text in the case name>]
//      [--mutate <gate name>]  takes one gate out of the script served: the run must then FAIL
// carousel-slider.js and the CSS of snippets/carousel.liquid are the real ones of --base.
// Engines also start lazy images on their own, so the slides are set 6000px apart: only the script reaches the next one.
// --ref defaults to the VN-003 folder next to this theme; it is the reference of the "no new request" check.
// Exit 0 all PASS, 1 a FAIL, 2 not measured.
const fs = require('fs');
const http = require('http');
const path = require('path');

const argv = process.argv.slice(2);
const flag = (name, fallback) => {
  const at = argv.indexOf('--' + name);
  return at < 0 ? fallback : argv.splice(at, 2)[1];
};
const OWN = path.resolve(__dirname, '../..');
const BASE = path.resolve(flag('base', OWN));
const REF = path.resolve(flag('ref', path.join(OWN, '../VN-003')));
const ENGINES = flag('only', 'chromium,firefox,webkit').split(',');
const WIDTHS = flag('widths', '414,1440').split(',').map(Number);
const DELAY = Number(flag('delay', 300));
const ONLY_CASE = flag('case', '');
const MUTATE = flag('mutate', '');
const HEIGHTS = { 414: 736, 1440: 900 };
const SCRIPT = 'assets/carousel-slider.js';

// Each takes one gate away
const MUTATIONS = {
  attribute: ["this.hasAttribute('data-preload-ahead') && ", ''],
  saveData: [' && !navigator.connection?.saveData', ''],
  load: ["if (document.readyState === 'complete') this.watch();", 'if (true) this.watch();'],
  near: ['if (!this.isNear || isStatic) return;', 'if (isStatic) return;'],
  static: ['if (!this.isNear || isStatic) return;', 'if (!this.isNear) return;'],
  video: [".filter((image) => !image.closest('video'))", ''],
  order: ['await Promise.all(images.map(loadImage));', 'Promise.all(images.map(loadImage));'],
  wave: ['if (wave !== this.wave || this.signal.aborted) return;', 'if (this.signal.aborted) return;'],
  abort: ['if (wave !== this.wave || this.signal.aborted) return;', 'if (wave !== this.wave) return;'],
};

function playwright() {
  try {
    return require('@playwright/test');
  } catch {
    return require(path.join(OWN, '../VN-003/tools/node_modules/@playwright/test'));
  }
}

function scriptOf(root) {
  const source = fs.readFileSync(path.join(root, SCRIPT), 'utf8');
  if (!MUTATE || root !== BASE) return source;
  const [from, to] = MUTATIONS[MUTATE] ?? [];
  if (!from || !source.includes(from)) throw new Error(`mutation "${MUTATE}" does not apply to ${root}`);
  return source.replace(from, to);
}

const cssOf = (root) => [
  fs.readFileSync(path.join(root, 'assets/base.css'), 'utf8'),
  fs.readFileSync(path.join(root, 'snippets/carousel.liquid'), 'utf8').match(/\{%-?\s*stylesheet\s*-?%\}([\s\S]*?)\{%-?\s*endstylesheet\s*-?%\}/)[1],
].join('\n');

// !important: the static-wide rules of the theme are more specific
const HARNESS = 'body{margin:0}.carousel__track{column-gap:6000px!important;row-gap:6000px!important}.carousel__slide img,.carousel__slide video{width:100%;height:300px}';

// ---- server ---------------------------------------------------------------------------------------------------------
const runs = new Map();
let runCount = 0;

// ids: <carousel>s<n>; "-fallback" is the <img> inside a <video>
function slide(run, name, n, kind) {
  const id = `${name}s${n}`;
  const image = (suffix, loading) => `<img data-id="${id}${suffix}" alt="" width="750" height="938" loading="${loading}" src="/img/${run}/${id}${suffix}.svg">`;
  let inner = image('', n === 0 && name === 'a' ? 'eager' : 'lazy');
  if (kind === 'video') inner = `<video controls preload="none"><source src="/file/${run}/film.mp4" type="video/mp4">${image('-fallback', 'lazy')}</video>`;
  if (kind === 'model') inner = `<product-model>${inner}<template><model-viewer src="/file/${run}/shape.glb"></model-viewer></template></product-model>`;
  return `<div class="carousel__slide">${inner}</div>`;
}

function carousel(run, name, { count = 8, attribute = true, staticWide = false, follow = false, kinds = {} }) {
  const slides = Array.from({ length: count }, (_, n) => slide(run, name, n, kinds[n])).join('');
  const dots = Array.from({ length: count }, (_, n) => `<button type="button" class="carousel__dot" aria-label="${n + 1}"></button>`).join('');
  return `<carousel-slider id="${name}" class="carousel carousel--hero${staticWide ? ' carousel--static-wide' : ''}" data-label-slide="[i]"`
    + `${attribute ? ' data-preload-ahead' : ''}${staticWide ? ' data-static-wide' : ''}${follow ? ' data-carousel-follow' : ''}>`
    + `<div class="carousel__controls"><button type="button" class="carousel__button carousel__prev">p</button><div class="carousel__dots">${dots}</div>`
    + '<button type="button" class="carousel__button carousel__next">n</button></div>'
    + `<div class="carousel__track" tabindex="0">${slides}</div></carousel-slider>`;
}

function pageOf(run) {
  const { options } = runs.get(run);
  const spacer = options.far ? '<div style="height:400vh"></div>' : '';
  const zoom = options.zoom ? `<button type="button" id="open" onclick="d.showModal()">zoom</button><dialog id="d">${carousel(run, 'z', {})}</dialog>` : '';
  const hold = options.holdLoad ? `<img alt="" src="/img/${run}/hold.svg">` : '';
  return `<!doctype html><html><head><meta charset="utf-8"><link rel="icon" href="data:,"><style>:root{--stf-space-8:8px;--stf-space-16:16px;--stf-space-24:24px;--stf-size-44:44px}`
    + `${cssOf(options.root)}${HARNESS}</style></head><body>${hold}${spacer}${carousel(run, 'a', options)}${zoom}<div style="height:400vh"></div>`
    + `<script src="/assets/carousel-slider.js?run=${run}" defer></script></body></html>`;
}

const SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="750" height="938"><rect width="100%" height="100%" fill="#999"/></svg>';

function serve(request, response) {
  const url = new URL(request.url, 'http://x');
  const reply = (status, type, body) => {
    response.writeHead(status, { 'content-type': type, 'cache-control': status === 200 ? 'max-age=600' : 'no-store' });
    response.end(body);
  };
  const [, kind, first, second] = url.pathname.split('/');
  if (kind === 'p') return reply(200, 'text/html; charset=utf-8', pageOf(Number(first)));
  if (kind === 'assets') return reply(200, 'text/javascript', scriptOf(runs.get(Number(url.searchParams.get('run'))).options.root));
  const run = runs.get(Number(first));
  if (!run || kind !== 'img') return reply(404, 'text/plain', '');
  const id = second.replace('.svg', '');
  const delay = id === 'hold' ? 2500 : run.options.delay?.(id) ?? DELAY;
  setTimeout(() => {
    if (response.destroyed) return;
    if (run.options.broken?.includes(id)) return reply(404, 'text/plain', '');
    reply(200, 'image/svg+xml', SVG);
  }, delay);
}

// ---- page helpers ---------------------------------------------------------------------------------------------------
const results = new Map();
function check(code, ok, note) {
  const entry = results.get(code) || { pass: 0, fail: 0, notes: [] };
  results.set(code, entry);
  if (ok) entry.pass += 1;
  else {
    entry.fail += 1;
    entry.notes.push(note);
  }
}

// Observers still observing, window "load" listeners added, and when "load" fired
const PROBE = () => {
  const watching = new Set();
  const Native = window.IntersectionObserver;
  window.IntersectionObserver = class extends Native {
    observe(target) { watching.add(this); super.observe(target); }
    disconnect() { watching.delete(this); super.disconnect(); }
  };
  let loads = 0;
  const add = window.addEventListener;
  add.call(window, 'load', () => { window.loadedAt = Date.now(); });
  window.addEventListener = function (type, listener, options) {
    if (type === 'load') loads += 1;
    return add.call(this, type, listener, options);
  };
  window.probe = () => ({ observers: watching.size, loads });
};
const SAVE_DATA = () => Object.defineProperty(navigator, 'connection', { configurable: true, get: () => ({ saveData: true }) });

async function open(context, options) {
  const { browser, port, engine, width } = context;
  const run = ++runCount;
  runs.set(run, { options: { root: BASE, ...options } });
  // reduced motion: a step jumps. A smooth scroll over the wide gaps outlasts the go() window of the carousel, and every
  // slide passed on the way would count as reached
  const page = await browser.newPage({ viewport: { width, height: HEIGHTS[width] ?? 900 }, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && !/Failed to load resource|status of 404/.test(message.text()) && errors.push(message.text()));
  // logged when the browser creates the request, not when a free connection lets the server see it
  const log = [];
  const entries = new Map();
  page.on('request', (request) => {
    const [, kind, , name] = new URL(request.url()).pathname.split('/');
    if (kind !== 'img' && kind !== 'file') return;
    const entry = { id: name.replace('.svg', ''), start: Date.now(), end: 0 };
    entries.set(request, entry);
    log.push(entry);
  });
  const finish = (request) => entries.has(request) && (entries.get(request).end = Date.now());
  page.on('requestfinished', finish);
  page.on('requestfailed', finish);
  await page.addInitScript(PROBE);
  if (options.saveData) await page.addInitScript(SAVE_DATA);
  await page.goto(`http://127.0.0.1:${port}/p/${run}`, { waitUntil: 'load' });
  await page.waitForFunction(() => customElements.get('carousel-slider'));
  // the first frame of a new browser can take a second: no observer reports before it
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const quiet = async (idle = Math.max(700, DELAY * 2)) => {
    let last = -1;
    let since = Date.now();
    const limit = Date.now() + 20000;
    while (Date.now() < limit) {
      if (log.length !== last || log.some((e) => !e.end)) {
        last = log.length;
        since = Date.now();
      } else if (Date.now() - since >= idle) return;
      await page.waitForTimeout(50);
    }
  };
  const close = async () => {
    check('R0 no script or console error', !errors.length, `${engine} ${width} ${context.name}: ${errors.slice(0, 2).join(' | ')}`);
    await page.close();
  };
  return { page, log, quiet, close };
}

const ids = (log) => log.map((e) => e.id).filter((id) => id !== 'hold');
const sorted = (log) => ids(log).sort().join();
const names = (list, name = 'a') => list.map((n) => `${name}s${n}`).sort().join();
// Each asked for, and only once the one before it had answered
const inOrder = (log, list) => list.every((id, i) => {
  const own = log.find((e) => e.id === id);
  const before = i && log.find((e) => e.id === list[i - 1]);
  return own && (!i || (before && own.start >= before.end - 20));
});
const press = (page, selector) => page.evaluate((s) => document.querySelector(s).click(), selector);

// The wave has reached the second slide. Without the preload it never does: the checks that follow then FAIL
const secondAsked = (page) => page
  .waitForFunction(() => document.querySelector('[data-id="as1"]').loading === 'eager', null, { timeout: 5000 })
  .catch(() => {});

// ---- cases ----------------------------------------------------------------------------------------------------------
const cases = {
  async 'ahead from the top, then around each slide reached'(context) {
    const where = `${context.engine} ${context.width}`;
    const { page, log, quiet, close } = await open(context, {});
    await quiet();
    check('N1 top of page, no scroll: current and two next, in order', sorted(log) === names([0, 1, 2]) && inOrder(log, ['as0', 'as1', 'as2']), `${where} ${ids(log)}`);
    await press(page, '#a .carousel__next');
    await quiet();
    check('N1 slide 1: the third one on', sorted(log) === names([0, 1, 2, 3]), `${where} ${ids(log)}`);
    await press(page, '#a .carousel__dot:nth-child(5)');
    await quiet();
    check('N1 slide 4: itself, 5, 6, then 3, in order', sorted(log) === names([0, 1, 2, 3, 4, 5, 6]) && inOrder(log, ['as4', 'as5', 'as6']), `${where} ${ids(log)}`);
    await close();
  },

  async 'scrolled by hand'(context) {
    const { page, log, quiet, close } = await open(context, {});
    await quiet();
    await page.evaluate(() => {
      const track = document.querySelector('#a .carousel__track');
      track.scrollTo({ left: document.querySelectorAll('#a .carousel__slide')[2].getBoundingClientRect().left - track.getBoundingClientRect().left, behavior: 'instant' });
    });
    await quiet();
    check('N1 swiped to slide 2: 3, 4 and 1', sorted(log) === names([0, 1, 2, 3, 4]), `${context.engine} ${context.width} ${ids(log)}`);
    await close();
  },

  async 'one before the current'(context) {
    const { page, log, quiet, close } = await open(context, {});
    await quiet();
    await press(page, '#a .carousel__prev');
    await quiet();
    check('N1 last slide: itself, the first two, the one before', sorted(log) === names([0, 1, 2, 6, 7]), `${context.engine} ${context.width} ${ids(log)}`);
    await close();
  },

  async 'a new wave takes over'(context) {
    const { page, log, quiet, close } = await open(context, { delay: () => 900 });
    await secondAsked(page);
    await press(page, '#a .carousel__dot:nth-child(6)');
    await quiet(2000);
    check('N1 moved on mid wave: the old wave asks for nothing more', !ids(log).includes('as2') && ids(log).includes('as7'), `${context.engine} ${context.width} ${ids(log)}`);
    await close();
  },

  async 'removed mid wave, and put back'(context) {
    const where = `${context.engine} ${context.width}`;
    const { page, log, quiet, close } = await open(context, { delay: () => 900 });
    await secondAsked(page);
    await page.evaluate(() => {
      window.removed = document.querySelector('#a');
      window.removed.remove();
    });
    await quiet(2000);
    check('R1 removed: nothing more asked for', !ids(log).includes('as2'), `${where} ${ids(log)}`);
    await page.evaluate(() => document.body.prepend(window.removed));
    await quiet(2000);
    check('R1 put back (editor, variant change): it runs again', sorted(log) === names([0, 1, 2]), `${where} ${ids(log)}`);
    await close();
  },

  async 'a broken image'(context) {
    const { log, quiet, close } = await open(context, { broken: ['as1'] });
    await quiet();
    check('N1 a broken image does not stop the wave', sorted(log) === names([0, 1, 2]), `${context.engine} ${context.width} ${ids(log)}`);
    await close();
  },

  async 'load held back'(context) {
    const { page, log, quiet, close } = await open(context, { holdLoad: true });
    await quiet();
    const loadedAt = await page.evaluate(() => window.loadedAt);
    const early = log.filter((e) => /^as[1-7]$/.test(e.id) && e.start < loadedAt - 20);
    check('P1 no request ahead before load', !early.length && ids(log).includes('as2'), `${context.engine} ${context.width} early ${early.map((e) => e.id)} all ${ids(log)}`);
    await close();
  },

  async 'far below the fold'(context) {
    const where = `${context.engine} ${context.width}`;
    const { page, log, quiet, close } = await open(context, { far: true });
    await quiet();
    check('N1 far from the screen: nothing ahead', !ids(log).includes('as1'), `${where} ${ids(log)}`);
    await page.evaluate(() => scrollTo({ top: document.querySelector('#a').getBoundingClientRect().top + scrollY - innerHeight * 1.5, behavior: 'instant' }));
    await quiet();
    check('N1 within one screen: asked for', sorted(log) === names([0, 1, 2]), `${where} ${ids(log)}`);
    await close();
  },

  async 'zoom dialog'(context) {
    const where = `${context.engine} ${context.width}`;
    const { page, log, quiet, close } = await open(context, { zoom: true });
    await quiet();
    const zoomed = () => log.filter((e) => e.id.startsWith('z'));
    check('N1 closed dialog: no request', !zoomed().length, `${where} ${ids(zoomed())}`);
    await press(page, '#open');
    await quiet();
    check('N1 opened: current and two next', sorted(zoomed()) === names([0, 1, 2], 'z'), `${where} ${ids(zoomed())}`);
    await close();
  },

  async 'video and model slides'(context) {
    const { log, quiet, close } = await open(context, { kinds: { 1: 'video', 2: 'model' } });
    await quiet();
    check('N1 video and 3D: the model cover only, no video or model file', sorted(log) === names([0, 2]), `${context.engine} ${context.width} ${ids(log)}`);
    await close();
  },

  async 'static grid from 48em'(context) {
    const { log, quiet, close } = await open(context, { staticWide: true });
    await quiet();
    const want = context.width >= 768 ? [0] : [0, 1, 2];
    check('N1 grid from 48em asks nothing ahead, a carousel below does', sorted(log) === names(want), `${context.engine} ${context.width} ${ids(log)}`);
    await close();
  },

  async 'data saver'(context) {
    const { page, log, quiet, close } = await open(context, { saveData: true });
    await quiet();
    await press(page, '#a .carousel__next');
    await quiet();
    check('N1 data saver: nothing ahead', !ids(log).includes('as3') && !ids(log).includes('as2'), `${context.engine} ${context.width} ${ids(log)}`);
    await close();
  },

  async 'no attribute'(context) {
    const where = `${context.engine} ${context.width}`;
    const seen = [];
    for (const root of [BASE, REF]) {
      const { page, log, quiet, close } = await open(context, { root, attribute: false });
      await quiet();
      await press(page, '#a .carousel__next');
      await quiet();
      seen.push({ ids: sorted(log), ...await page.evaluate(() => window.probe()) });
      await close();
    }
    const [own, ref] = seen;
    check('N2 no attribute: same requests, observers and load listeners as before', JSON.stringify(own) === JSON.stringify(ref) && !own.loads, `${where} ${JSON.stringify(own)} ref ${JSON.stringify(ref)}`);
  },
};

async function main() {
  const engines = playwright();
  const server = http.createServer(serve);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  scriptOf(BASE);
  console.log(`under test ${BASE}${MUTATE ? ` (mutated: ${MUTATE})` : ''}, reference ${REF}`);
  let isBroken = false;
  for (const engine of ENGINES) {
    const browser = await ({ chromium: engines.chromium, firefox: engines.firefox, webkit: engines.webkit })[engine].launch();
    for (const width of WIDTHS) {
      for (const [name, run] of Object.entries(cases)) {
        if (!name.includes(ONLY_CASE)) continue;
        try {
          await run({ browser, port, engine, width, name });
        } catch (error) {
          isBroken = true;
          console.log(`ERROR ${engine} ${width} ${name}: ${error.message.split('\n')[0]}`);
        }
      }
    }
    await browser.close();
  }
  server.close();
  let failed = 0;
  for (const [code, { pass, fail, notes }] of results) {
    failed += fail;
    console.log(`${fail ? 'FAIL' : 'PASS'} ${code} (${pass}/${pass + fail})`);
    notes.slice(0, 6).forEach((note) => console.log(`     ${note}`));
  }
  console.log(`\nPASS=${[...results.values()].reduce((sum, r) => sum + r.pass, 0)} FAIL=${failed}`);
  process.exitCode = failed ? 1 : isBroken || !results.size ? 2 : 0;
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 2;
});
