/* PRD-29 T03-04: 3D models on the REAL product page (the fake page is product-model-static.cjs).
   STORE_PASSWORD=... QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 QA_BASE=http://127.0.0.1:9239 node product-model.cjs <chromium|firefox|webkit> <width> <cases> [path]
   BREAK=noturn: the viewer gets no arrow, no pointer; open, swipe MUST fail. BREAK=arshift: ar MUST fail. still: sway of an untouched model
   cases: open (idle requests, rounds, drag, arrows, close, focus) · keys (Shift+Tab then an arrow) · stops (both arrows at every Tab stop, slow: run alone) · slide · second · swipe · zoom · resize · fail · ar · desktop
   editor (section unload/load x3: idle, open, loading; AR) · late (product-model.js 2 s late, slide changed first) · recolor (gallery of qa-3d put
   into VARIANT_HANDLE, another option chosen while open, loading, module late) · arriving (press while the slide is still moving in; ROUNDS)
   BREAK for these, each MUST fail: leak → editor · seenonly → late · keepgallery → recolor · nofinish → arriving
   path default /products/qa-3d; WebKit needs QA_BASE=https://127.0.0.1:9242. ROUNDS=5, SHOTS=<dir>. Exit 0 pass, 1 fail.
   Never call focus() on model-viewer here: that focuses its host, where arrow keys scroll the track instead of turning the model. */
const { openPreview, settle, safeRequest, STORE } = require('./preview.cjs');
const [browserName = 'chromium', widthArg = '1440', caseArg = 'open', path = '/products/qa-3d'] = process.argv.slice(2);
const width = Number(widthArg);
const ROUNDS = Number(process.env.ROUNDS || 5);
const SHOTS = process.env.SHOTS;
const LAZY = /model-viewer|\.glb|product-model\.js|shopify-xr/;
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
let failed = 0;
const tag = `[${browserName} ${width} ${path}]`;
const check = (name, ok, detail = '') => { if (!ok) failed += 1; console.log(ok ? 'PASS' : 'FAIL', tag, name, detail === '' ? '' : JSON.stringify(detail)); };
const info = (name, detail) => console.log('INFO', tag, name, JSON.stringify(detail));
const short = (url) => url.split('?')[0].slice(-55);
const fileTag = `${browserName}-${width}-${path.replace(/\W+/g, '_')}`;

// Broken copies of theme files, served by page.route: [file, find, replacement]
const LEAK = "\ndocument.addEventListener('shopify:section:load', () => document.addEventListener('click', (event) => {";
const MUTANTS = {
  leak: [
    ['product-model.js', /$/, LEAK + " const m = event.target.closest?.('[data-model-open]')?.closest('product-model'); if (m) { m.run = null; m.open(); } }));"],
    ['product-model-ar.js', /$/, LEAK + " event.target.closest?.('[data-model-ar]')?.closest('product-model-ar').launch(); }));"]
  ],
  seenonly: [['product-model.js', '(wasSeen ?? Boolean(this.carouselElsewhere))', 'wasSeen']],
  keepgallery: [['main-product.js', 'current.replaceWith(document.importNode(next, true));', 'current.after(document.importNode(next, true));']],
  nofinish: [['product-model.js', "if (carousel?.slides?.length > 1) carousel.go(carousel.index, 'instant');", '']]
};
const mutated = new Set();
async function serveMutant(page) {
  for (const [file, find, replacement] of MUTANTS[process.env.BREAK] ?? []) {
    await page.route((u) => u.pathname.endsWith('/assets/' + file), async (route) => {
      const res = await route.fetch(); const text = await res.text(); const body = text.replace(find, () => replacement);
      if (body !== text) mutated.add(file);
      await route.fulfill({ response: res, body }).catch(() => {});
    });
  }
}

async function setup(contextOptions = {}, init, { at = path, prepare } = {}) {
  const height = width < 768 ? 812 : 900;
  const opened = await openPreview({ path: at, browserName, viewport: { width, height }, contextOptions });
  if (opened.status !== 200) { await opened.browser.close(); throw new Error('HTTP ' + opened.status); }
  const { page } = opened;
  const requests = []; const errors = []; const bad = []; const consoleErrors = [];
  page.on('request', (r) => requests.push(r.url()));
  page.on('response', (r) => r.status() >= 400 && bad.push(r.status() + ' ' + short(r.url())));
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 200)));
  page.on('console', (m) => m.type() === 'error' && consoleErrors.push(m.text().slice(0, 160)));
  // JS_FILE: another version of product-model.js, to tell a regression from an old fault
  if (process.env.JS_FILE) await page.route(/\/product-model\.js/, (route) => route.fulfill({ contentType: 'text/javascript', body: require('fs').readFileSync(process.env.JS_FILE, 'utf8') }));
  await serveMutant(page);
  if (prepare) await prepare(page, opened.context);
  if (init) await page.addInitScript(init);
  if (BREAK === 'noturn' || BREAK === 'arshift') await page.addInitScript(BREAK === 'noturn' ? noTurn : noSpace);
  const res = await page.reload({ waitUntil: 'load' });
  if (res.status() !== 200) { await opened.browser.close(); throw new Error('HTTP ' + res.status()); }
  await page.evaluate(() => document.querySelectorAll('.shopify-pc__banner__dialog').forEach((d) => d.remove()));
  await page.waitForFunction(() => { const c = document.querySelector('.product-media carousel-slider'); return !c || c.go || c.querySelectorAll('.carousel__slide').length < 2; });
  return { ...opened, requests, errors, bad, consoleErrors };
}
const model = (page, n = 0) => page.locator('.product-media product-model').nth(n);
const state = (page, n = 0) => model(page, n).evaluate((m) => m.dataset.state ?? 'none');
const waitState = (page, wants, n = 0, timeout = 25000) => page.waitForFunction(([i, w]) => w.includes(document.querySelectorAll('.product-media product-model')[i].dataset.state ?? 'none'), [n, wants], { timeout, polling: 30 }).then(() => true, () => false);
const viewerCount = (page) => page.evaluate(() => document.querySelectorAll('.product-media model-viewer').length);
const carousel = (page) => page.evaluate(() => { const c = document.querySelector('.product-media carousel-slider'); return { index: c?.index ?? null, isStatic: c?.isStatic ?? null, slides: c?.slides?.length ?? null }; });
const orbit = (page, n = 0) => model(page, n).locator('model-viewer').evaluate((v) => { const o = v.getCameraOrbit(); return [o.theta, o.phi, o.radius].map((x) => Number(x.toFixed(3))); }, null, { timeout: 8000 });
const activeIs = (page) => page.evaluate(() => { const a = document.activeElement; return a.localName + (a.hasAttribute('data-model-open') ? '[open]' : '') + (a.shadowRoot?.activeElement ? '>>inner' : '') + ' ' + (a.closest('product-model')?.dataset.mediaId ?? ''); });
const center = async (page, n = 0) => { await model(page, n).evaluate((m) => m.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' })); await page.waitForTimeout(250); };
const showModel = async (page, n = 0) => {
  await page.evaluate((i) => { const c = document.querySelector('.product-media carousel-slider'); const m = document.querySelectorAll('.product-media product-model')[i]; if (c?.go && !c.isStatic && c.slides.length > 1) c.go(c.slides.findIndex((s) => s.contains(m)), 'instant'); }, n);
  await page.waitForTimeout(700); await center(page, n);
};
// Previous/next buttons where they are shown, else the dot or thumbnail next to the current one
const step = async (page, by) => {
  const arrow = page.locator(`.product-media__frame ${by > 0 ? '.carousel__next' : '.carousel__prev'}`).first();
  if (await arrow.isVisible()) { await arrow.click({ timeout: 5000 }); return 'arrow'; }
  await page.locator('.product-media__frame .carousel__dot').nth((await carousel(page)).index + by).click({ timeout: 5000 }); return 'dot';
};
const openBy = async (page, n = 0, presses = 1) => {
  const started = Date.now();
  await model(page, n).locator('[data-model-open]').click();
  if (presses > 1) await model(page, n).locator('[data-model-open]').evaluate((b, k) => { for (let i = 0; i < k; i += 1) b.click(); }, presses - 1);
  await waitState(page, ['open', 'error'], n);
  return { state: await state(page, n), ms: Date.now() - started };
};
const coverSeen = (page, n = 0) => model(page, n).evaluate((m) => { const i = m.querySelector(':scope > img'); return getComputedStyle(i).visibility === 'visible' && i.complete && i.naturalWidth > 0 && i.getBoundingClientRect().width > 50; });
const note = (r) => { check('0 pageerror', r.errors.length === 0, r.errors); info('4xx/5xx', [...new Set(r.bad)]); info('console errors', [...new Set(r.consoleErrors)]); };
const drag = async (page, n = 0) => {
  const box = await model(page, n).boundingBox(); const x = box.x + box.width / 2; const y = box.y + box.height * 0.6;
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 60, y, { steps: 6 }); await page.mouse.move(x + 110, y, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(700);
};
// The viewer sways an untouched model by itself (case still: 0.37 rad sideways from end to end): a turn has to be clearly larger. One arrow press turns it 0.39 rad
const MIN_TURN = 0.6;
const turnedSideways = (a, b) => Math.abs(a[0] - b[0]) >= MIN_TURN;
const turnedUp = (a, b) => Math.abs(a[1] - b[1]) >= MIN_TURN / 2;
// BREAK=noturn: arrows and pointers never reach the viewer: open, swipe MUST fail. BREAK=arshift: no space kept for the AR button: ar MUST fail
const BREAK = process.env.BREAK || '';
if (BREAK && !['noturn', 'arshift', ...Object.keys(MUTANTS)].includes(BREAK)) { console.error('unknown BREAK'); process.exit(2); }
const noTurn = () => ['keydown', 'pointerdown', 'pointermove', 'mousedown', 'mousemove', 'touchstart', 'touchmove'].forEach((type) => window.addEventListener(type, (event) => {
  if (!event.composedPath().some((node) => node.localName === 'model-viewer')) return;
  if (type !== 'keydown') event.stopImmediatePropagation();
  else if (event.key.startsWith('Arrow')) { event.stopImmediatePropagation(); event.preventDefault(); }
}, { capture: true, passive: false }));

const noSpace = () => document.addEventListener('DOMContentLoaded', () => document.head.insertAdjacentHTML('beforeend', '<style>product-model-ar:has([data-model-ar][hidden]) { display: none !important; }</style>'));

// Runs in the page before its scripts: records the layout around the AR button before and after it shows
const arProbe = () => {
  window.__ar = []; window.__shift = [];
  new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__shift.push({ v: e.value, t: Math.round(e.startTime), who: e.sources.map((s) => s.node?.className || s.node?.nodeName) }))).observe({ type: 'layout-shift', buffered: true });
  const tick = () => {
    const b = document.querySelector('[data-model-ar]');
    if (b) {
      const host = b.closest('product-model-ar'); const next = document.querySelector('.site-footer, footer') ?? host; const y = window.scrollY;
      const now = { hidden: b.hidden, host: host.getBoundingClientRect().height, bottom: host.getBoundingClientRect().bottom + y, gallery: host.parentElement.getBoundingClientRect().bottom + y, footer: next.getBoundingClientRect().top + y, t: Math.round(performance.now()) };
      const last = window.__ar.at(-1);
      if (last && last.hidden === now.hidden) window.__ar[window.__ar.length - 1] = now; else window.__ar.push(now);
    }
    if (window.__ar.length < 2) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};

// The same steps as the theme editor: unload on the section, its HTML replaced by a fresh render with scripts run again, load on the new one
const reloadSection = (page) => page.evaluate(async () => {
  const wrapper = document.querySelector('[data-main-product]').closest('.shopify-section'); const id = wrapper.id.replace('shopify-section-', '');
  const send = (el, type) => el.dispatchEvent(new CustomEvent(type, { bubbles: true, detail: { sectionId: id } }));
  const res = await fetch(`${location.pathname}?section_id=${encodeURIComponent(id)}`);
  const fresh = document.importNode(new DOMParser().parseFromString(await res.text(), 'text/html').getElementById(wrapper.id), true);
  fresh.querySelectorAll('script').forEach((old) => { const s = document.createElement('script'); for (const a of old.attributes) s.setAttribute(a.name, a.value); s.textContent = old.textContent; old.replaceWith(s); });
  send(wrapper, 'shopify:section:unload'); wrapper.replaceWith(fresh); send(fresh, 'shopify:section:load');
  return res.status;
});
// The viewer keeps a model it has loaded, so the file gets another address: without it a delay has nothing to delay
const delayGlb = async (page, ms) => {
  await page.route(/\.glb/, async (route) => { await new Promise((x) => setTimeout(x, ms)); await route.continue().catch(() => {}); });
  await model(page).evaluate((m) => { const v = m.querySelector('template').content.querySelector('model-viewer'); const u = new URL(v.getAttribute('src'), location.href); u.searchParams.set('qa', Date.now()); v.setAttribute('src', u.href); });
};
// The whole page, not only the gallery
const whole = (page) => page.evaluate(() => ({ viewers: document.querySelectorAll('model-viewer').length, galleries: document.querySelectorAll('.product-media').length, states: [...document.querySelectorAll('.product-media product-model')].map((m) => m.dataset.state ?? 'none') }));

const cases = {
  async editor() {
    const r = await setup({ userAgent: ANDROID, hasTouch: true }); const { page } = r;
    const arShown = () => page.waitForFunction(() => { const b = document.querySelector('[data-model-ar]'); return b && !b.hidden; }, null, { timeout: 15000 }).then(() => true, () => false);
    check('AR button shown before', await arShown());
    for (const during of ['idle', 'open', 'loading']) {
      await showModel(page);
      if (during === 'open') await openBy(page);
      if (during === 'loading') { await delayGlb(page, 2500); await model(page).locator('[data-model-open]').click(); await page.waitForTimeout(400); }
      const was = await state(page); const status = await reloadSection(page);
      await page.waitForTimeout(during === 'loading' ? 5000 : 1000);
      const now = await whole(page);
      check(`reload while ${during}: 0 viewer left, 1 gallery`, status === 200 && was === (during === 'idle' ? 'none' : during) && now.viewers === 0 && now.galleries === 1 && now.states.every((s) => s === 'none'), { was, status, ...now });
    }
    await page.unroute(/\.glb/); await showModel(page); const opened = await openBy(page); await page.waitForTimeout(1500); const after = await whole(page);
    check('after 3 reloads: 1 press = 1 viewer', opened.state === 'open' && after.viewers === 1, { opened, ...after });
    const shown = await arShown();
    const ar = await page.evaluate(() => { let calls = 0; if (window.ShopifyXR) window.ShopifyXR.launchXR = () => { calls += 1; }; document.querySelector('[data-model-ar]').click(); return { buttons: document.querySelectorAll('[data-model-ar]').length, hosts: document.querySelectorAll('product-model-ar').length, calls }; });
    check('after 3 reloads: 1 AR button, shown, 1 press = 1 launch', shown && ar.buttons === 1 && ar.hosts === 1 && ar.calls === 1, { shown, ...ar });
    await model(page).locator('[data-model-close]').click(); await page.waitForTimeout(400);
    check('closes', (await viewerCount(page)) === 0 && (await activeIs(page)).startsWith('button[open]'), await activeIs(page));
    note(r); await r.browser.close();
  },
  async late() {
    for (const by of ['button', 'key']) {
      let arrivedAt = 0;
      const r = await setup({}, null, { prepare: (page) => page.route((u) => u.pathname.endsWith('/assets/product-model.js'), async (route) => {
        await new Promise((x) => setTimeout(x, 2000)); arrivedAt = Date.now(); await route.fallback().catch(() => {});
      }) });
      const { page } = r; await showModel(page); const from = (await carousel(page)).index; const open = model(page).locator('[data-model-open]');
      if (by === 'key') { await open.focus(); await page.keyboard.press('Enter'); } else await open.click();
      await page.waitForTimeout(300); const pressed = await state(page);
      let moved = 'ArrowRight'; if (by === 'key') await page.keyboard.press('ArrowRight'); else moved = await step(page, 1);
      await page.waitForTimeout(900); const focusBefore = await activeIs(page); const leftBefore = !arrivedAt; const to = (await carousel(page)).index;
      let most = 0; const until = Date.now() + 9000; while (Date.now() < until) { most = Math.max(most, (await whole(page)).viewers); await page.waitForTimeout(100); }
      const end = { ...(await whole(page)), index: (await carousel(page)).index, focus: await activeIs(page) };
      check(`${by}: slide left before the module came, nothing opens`, pressed === 'loading' && leftBefore && arrivedAt > 0 && to !== from && end.index === to && end.viewers === 0 && end.states[0] === 'none' && end.focus === focusBefore, { pressed, leftBefore, moved, from, to, focusBefore, mostViewersSeen: most, end });
      await step(page, -1); await page.waitForTimeout(1000); const cover = await coverSeen(page); const again = await openBy(page);
      check(`${by}: back, cover shown, opens`, cover && again.state === 'open' && (await viewerCount(page)) === 1, { cover, again });
      note(r); await r.browser.close();
    }
  },
  async recolor() {
    const at = '/products/' + (process.env.VARIANT_HANDLE || 'strappy-back-midi-dress'); let served = 0; let moduleDelay = 0;
    const cut = (html) => { const a = html.indexOf('<div class="main-product__media">'); const b = html.indexOf('<div class="main-product__info">'); return a > 0 && b > a ? [a, b] : null; };
    const r = await setup({}, null, { at, prepare: async (page, context) => {
      const donor = await (await safeRequest(context.request, 'get', STORE + path)).text(); const media = cut(donor) && donor.slice(...cut(donor));
      if (!media?.includes('<product-model')) throw new Error('no model in the donor gallery');
      await page.route((u) => u.pathname === at, async (route) => {
        const res = await route.fetch(); const html = await res.text(); const range = cut(html);
        if (!range) return route.fulfill({ response: res, body: html }).catch(() => {});
        served += 1; const gallery = media.replace(/data-media-key="[^"]*"/, `data-media-key="qa-${served}"`);
        return route.fulfill({ response: res, body: html.slice(0, range[0]) + gallery + html.slice(range[1]) }).catch(() => {});
      });
      await page.route((u) => u.pathname.endsWith('/assets/product-model.js'), async (route) => { if (moduleDelay) await new Promise((x) => setTimeout(x, moduleDelay)); await route.fallback().catch(() => {}); });
    } });
    const { page } = r;
    const change = async () => {
      const id = await page.evaluate(() => { window.__gallery = document.querySelector('.product-media'); return document.querySelector('[data-product-region="picker"] input[type=radio]:not(:checked):not(:disabled)').id; });
      await page.locator(`label[for="${id}"]`).first().click();
      return page.waitForFunction(() => !window.__gallery.isConnected || document.querySelectorAll('.product-media').length > 1, null, { timeout: 15000 }).then(() => true, () => false);
    };
    for (const during of ['module late', 'open', 'loading']) {
      if (during === 'module late') moduleDelay = 4000; // first: afterwards the module is there for good
      if (during === 'loading') await delayGlb(page, 4000);
      await showModel(page);
      if (during === 'open') await openBy(page); else { await model(page).locator('[data-model-open]').click(); await page.waitForTimeout(200); }
      const was = await state(page); const old = await model(page).elementHandle(); const swapped = await change();
      const atSwap = await old.evaluate((m) => ({ state: m.dataset.state ?? 'none', viewers: m.querySelectorAll('model-viewer').length }));
      await page.waitForTimeout(during === 'open' ? 1500 : 5500); await settle(page, '.product-media');
      const now = await whole(page); await showModel(page); const cover = await coverSeen(page);
      check(`option changed, ${during}: cover back, 0 viewer`, swapped && was === (during === 'open' ? 'open' : 'loading') && now.viewers === 0 && now.galleries === 1 && now.states.every((s) => s === 'none') && cover, { was, swapped, oldElementAfterSwap: atSwap, ...now, cover });
      if (during === 'loading') await page.unroute(/\.glb/);
      moduleDelay = 0;
      const again = await openBy(page); check(`option changed, ${during}: opens again`, again.state === 'open' && (await viewerCount(page)) === 1, again);
      await model(page).locator('[data-model-close]').click(); await page.waitForTimeout(300);
    }
    info('gallery responses faked', served); note(r); await r.browser.close();
  },
  // Pressed by script while the slide is still moving in (Playwright waits for a button to stand still). The viewer is warm, else it opens long after the move
  async arriving() {
    const r = await setup(); const { page } = r; await showModel(page); await openBy(page); await model(page).locator('[data-model-close]').click();
    const goal = await page.evaluate(() => { const c = document.querySelector('.product-media carousel-slider'); return c.slides.findIndex((s) => s.querySelector('product-model')); });
    const count = (await carousel(page)).slides; let overlaps = 0; let pastHalf = 0; const half = await page.evaluate(() => document.querySelector('.product-media .carousel__track').clientWidth / 2);
    for (let i = 0; i < ROUNDS; i += 1) {
      // From the farthest slide the way is longer, so more of it is left when the viewer is ready
      const near = goal > 0 ? goal - 1 : goal + 1; const far = goal > count - 1 - goal ? 0 : count - 1;
      const [from, wait] = [[far, 0], [near, 0], [far, 20], [near, 40], [far, 10]][i % 5];
      await page.evaluate((k) => document.querySelector('.product-media carousel-slider').go(k, 'instant'), from); await page.waitForTimeout(1300);
      await page.evaluate(([k, delay]) => {
        const c = document.querySelector('.product-media carousel-slider'); const m = c.slides[k].querySelector('product-model'); const t0 = performance.now();
        const off = () => Math.round(c.slides[k].getBoundingClientRect().left - c.track.getBoundingClientRect().left);
        const log = { path: [], open: null, closed: false, start: off() }; window.__log = log;
        document.addEventListener('poster-dismissed', () => { log.dismissed = { t: Math.round(performance.now() - t0), off: off() }; }, { capture: true, once: true });
        const tick = () => { const t = Math.round(performance.now() - t0); const o = off(); if (log.path.at(-1)?.[1] !== o) log.path.push([t, o]); if (m.dataset.state === 'open') log.open ??= { t, off: o }; else if (log.open) log.closed = true; if (t < 5500) requestAnimationFrame(tick); };
        requestAnimationFrame(tick); c.go(k); setTimeout(() => m.querySelector('[data-model-open]').click(), delay);
      }, [goal, wait]);
      await page.waitForTimeout(6000);
      const log = await page.evaluate(() => window.__log); const end = { ...(await whole(page)), index: (await carousel(page)).index }; const off = log.path.at(-1)[1];
      const isOverlap = Math.abs(log.dismissed?.off ?? 0) > 1; overlaps += isOverlap ? 1 : 0; pastHalf += Math.abs(log.dismissed?.off ?? 0) > half ? 1 : 0;
      check(`round ${i + 1}, pressed after ${wait} ms: open, never closed, slide in place`, Boolean(log.open) && !log.closed && end.viewers === 1 && end.index === goal && Math.abs(off) <= 1, { from, start: log.start, viewerReady: log.dismissed, open: log.open, closed: log.closed, off, moveEnded: log.path.at(-1)[0], end });
      // Without finishSlideChange the move stands still here. Only a stop more than half a slide away then snaps to the neighbour and closes the model, which is rare
      if (isOverlap) check(`round ${i + 1}: the move is not left half way when the model opens`, Math.abs(log.open?.off ?? 999) <= 1, { ready: log.dismissed.off, open: log.open?.off });
      await model(page).locator('[data-model-close]').evaluate((b) => b.click());
    }
    info('ready with more than half a slide to go (the old fault closed the model there)', `${pastHalf}/${ROUNDS}`);
    check('the model was ready while the slide still moved, at least once', overlaps > 0, `${overlaps}/${ROUNDS}`);
    note(r); await r.browser.close();
  },
  async open() {
    const r = await setup(); const { page } = r;
    await showModel(page); await page.waitForTimeout(2500);
    const entries = await page.evaluate(() => performance.getEntriesByType('resource').map((e) => e.name));
    const early = [...r.requests, ...entries].filter((u) => LAZY.test(u));
    check('before press: 0 request of viewer, .glb, product-model.js, shopify-xr', early.length === 0, early.map(short));
    const times = [];
    for (let i = 0; i < ROUNDS; i += 1) {
      const opened = await openBy(page, 0, i === 0 ? 3 : 1); times.push(opened.ms);
      if (opened.state !== 'open') { check(`round ${i + 1} opens`, false, opened); break; }
      await settle(page, '.product-media');
      const one = await viewerCount(page); const focus = await activeIs(page); const before = await carousel(page);
      const start = await orbit(page);
      for (const key of ['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowLeft', 'ArrowUp']) await page.keyboard.press(key);
      await page.waitForTimeout(800);
      const keyed = await orbit(page); await drag(page); const dragged = await orbit(page); const after = await carousel(page);
      if (i === 0) {
        // The viewer zooms by narrowing the field of view; the camera distance does not change
        const fieldOfView = () => model(page).locator('model-viewer').evaluate((v) => v.getFieldOfView());
        let zoomed = null; const wide = await fieldOfView();
        await model(page).locator('[class*="zoom-in"]').first().click({ timeout: 4000 }).catch((e) => { zoomed = e.message.slice(0, 80); });
        await page.waitForTimeout(2500); zoomed ??= [wide, await fieldOfView()];
        check('zoom in button moves the camera', Array.isArray(zoomed) && zoomed[1] < zoomed[0], zoomed);
        if (SHOTS) await page.screenshot({ path: `${SHOTS}/open-${fileTag}.png` });
      }
      const how = i % 2 ? 'Escape' : 'button';
      if (how === 'Escape') await page.keyboard.press('Escape'); else await model(page).locator('[data-model-close]').click();
      await waitState(page, ['none'], 0, 3000); await settle(page, '.product-media');
      const closed = { state: await state(page), viewers: await viewerCount(page), focus: await activeIs(page), cover: await coverSeen(page) };
      const ok = one === 1 && focus.startsWith('model-viewer>>inner') && turnedSideways(start, keyed) && turnedUp(start, keyed) && turnedSideways(keyed, dragged) && before.index === after.index && closed.state === 'none' && closed.viewers === 0 && closed.focus.startsWith('button[open]') && closed.cover;
      check(`round ${i + 1}: open, arrows, drag, close by ${how}, focus back`, ok, ok ? { ms: opened.ms, start, keyed, dragged } : { opened, one, focus, start, keyed, dragged, before, after, closed });
    }
    check('every opening ≤ 10 s', times.every((t) => t <= 10000), times); info('over 7 s', times.filter((t) => t > 7000));
    note(r); await r.browser.close();
  },
  // How far the model moves with nobody touching it: MIN_TURN must stay above this
  async still() {
    const r = await setup(); const { page } = r; await showModel(page); const o = await openBy(page);
    const seen = []; for (let i = 0; i < 60; i += 1) { seen.push(await orbit(page)); await page.waitForTimeout(200); }
    const span = [0, 1].map((k) => Number((Math.max(...seen.map((s) => s[k])) - Math.min(...seen.map((s) => s[k]))).toFixed(3)));
    check('untouched model moves less than the turn threshold', o.state === 'open' && span[0] < MIN_TURN && span[1] < MIN_TURN / 2, { span, MIN_TURN });
    note(r); await r.browser.close();
  },
  // Shift+Tab right after opening lands on the host of the viewer, which does not handle the arrows
  async keys() {
    const r = await setup(); const { page } = r;
    for (const key of ['ArrowLeft', 'ArrowRight']) {
      await model(page).locator('[data-model-close]').evaluate((b) => b.click()); await showModel(page);
      await model(page).locator('[data-model-open]').focus(); await page.keyboard.press('Enter'); await waitState(page, ['open']);
      await settle(page, '.product-media'); await page.waitForTimeout(700);
      const from = (await carousel(page)).index; await page.keyboard.press('Shift+Tab'); await page.waitForTimeout(300);
      const on = await activeIs(page); await page.keyboard.press(key); await page.waitForTimeout(1400);
      const end = { state: await state(page), index: (await carousel(page)).index, active: await activeIs(page) };
      check(`Shift+Tab then ${key}: slide kept, model still open`, end.state === 'open' && end.index === from, { from, on, end });
    }
    note(r); await r.browser.close();
  },
  // Lesson A9: both arrows at EVERY Tab stop of the open viewer, forwards and backwards from where opening puts the focus
  async stops() {
    const r = await setup(); const { page } = r;
    // Only the open model counts: the next stop can be the button of another model, where the arrows do change slide
    const isInside = () => page.evaluate(() => document.activeElement.closest('product-model')?.dataset.state === 'open');
    for (const move of ['Tab', 'Shift+Tab']) {
      let tried = 0;
      for (let presses = 0; presses < 8; presses += 1) {
        let hasLeft = false;
        for (const key of ['ArrowLeft', 'ArrowRight']) {
          await model(page).locator('[data-model-close]').evaluate((b) => b.click()); await showModel(page);
          await model(page).locator('[data-model-open]').focus(); await page.keyboard.press('Enter'); await waitState(page, ['open']);
          await settle(page, '.product-media'); await page.waitForTimeout(500);
          for (let i = 0; i < presses; i += 1) await page.keyboard.press(move);
          await page.waitForTimeout(200);
          if (!(await isInside())) { hasLeft = true; break; }
          const from = (await carousel(page)).index; const on = await activeIs(page);
          await page.keyboard.press(key); await page.waitForTimeout(1200);
          const end = { state: await state(page), index: (await carousel(page)).index, active: await activeIs(page) };
          check(`${move} x${presses} then ${key}`, end.state === 'open' && end.index === from && !end.active.startsWith('body'), { from, on, end });
          tried += 1;
        }
        if (hasLeft) break;
      }
      check(`${move}: at least 2 stops tried`, tried >= 4, tried);
    }
    note(r); await r.browser.close();
  },
  async slide() {
    const r = await setup(); const { page } = r; await showModel(page);
    const { isStatic, slides } = await carousel(page);
    if (isStatic || !slides || slides < 2) { info('slide: N/A', { isStatic, slides }); await r.browser.close(); return; }
    await openBy(page); await settle(page, '.product-media');
    const by = await step(page, 1);
    const closed = await waitState(page, ['none'], 0, 4000); await page.waitForTimeout(500);
    check('next slide closes the model', closed && (await viewerCount(page)) === 0, { by, ...(await carousel(page)) });
    await step(page, -1); await page.waitForTimeout(1000);
    check('back: cover shown, no viewer', (await coverSeen(page)) && (await state(page)) === 'none', await carousel(page));
    const again = await openBy(page); check('opens again after the slide change', again.state === 'open', again);
    // Slide change while loading: the viewer is here already, so the model file is delayed
    await model(page).locator('[data-model-close]').click();
    await page.route(/\.glb/, async (route) => { await new Promise((x) => setTimeout(x, 2500)); await route.continue().catch(() => {}); });
    await showModel(page, 1); await model(page, 1).locator('[data-model-open]').click(); await page.waitForTimeout(500);
    const during = await state(page, 1); await step(page, -1); await page.waitForTimeout(4500);
    const end = await state(page, 1);
    check('slide change while loading: closed, no late viewer', during === 'loading' && end === 'none' && (await viewerCount(page)) === 0, { during, end });
    note(r); await r.browser.close();
  },
  async second() {
    const r = await setup(); const { page } = r;
    if ((await page.locator('.product-media product-model').count()) < 2) { info('second: N/A', 'one model'); await r.browser.close(); return; }
    await showModel(page, 0); const a = await openBy(page, 0); await showModel(page, 1); await page.waitForTimeout(500);
    const b = await openBy(page, 1); const { isStatic } = await carousel(page);
    const got = [await state(page, 0), await state(page, 1), await viewerCount(page)];
    check('second model independent', a.state === 'open' && b.state === 'open' && JSON.stringify(got) === JSON.stringify(isStatic ? ['open', 'open', 2] : ['none', 'open', 1]), { a, b, got, isStatic });
    if (isStatic) { await model(page, 1).locator('[data-model-close]').click(); await page.waitForTimeout(500); check('closing one keeps the other', (await state(page, 0)) === 'open' && (await state(page, 1)) === 'none'); }
    note(r); await r.browser.close();
  },
  // Chromium only. A finger drawn step by step; the first swipe, on the cover before any opening, proves the gesture works
  async swipe() {
    const r = await setup({ hasTouch: true, isMobile: true }); const { page } = r; const cdp = await r.context.newCDPSession(page);
    const swipe = async () => {
      const b = await model(page).boundingBox(); const y = Math.round(b.y + b.height * 0.75); const x = b.x + b.width * 0.85;
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      for (let i = 1; i <= 12; i += 1) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - (b.width * 0.7 * i) / 12, y }] }); await page.waitForTimeout(16); }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.waitForTimeout(1500); return (await carousel(page)).index;
    };
    await showModel(page); const from = (await carousel(page)).index; const control = await swipe();
    await showModel(page); const o = await openBy(page); await settle(page, '.product-media');
    const start = await orbit(page); const whileOpen = await swipe(); const swiped = await orbit(page); const turned = turnedSideways(start, swiped);
    await model(page).locator('[data-model-close]').click(); await page.waitForTimeout(500);
    const after = await swipe();
    if (control === from) info('swipe: NOT MEASURED, the gesture does not scroll an unopened cover either', { from, control, whileOpen, after });
    else check('open: swipe turns the model, slide kept; closed: swipe changes slide', o.state === 'open' && whileOpen === from && turned && after === control, { from, control, whileOpen, turned, start, swiped, after });
    note(r); await r.browser.close();
  },
  async zoom() {
    const r = await setup(); const { page } = r;
    const images = await page.locator('.product-media__frame .carousel__slide[data-media-type="image"]').count();
    const button = page.locator('.product-media__zoom, .product-media__open').first();
    if (!images) { check('no image: no zoom button, no dialog', (await button.count()) === 0 && (await page.locator('.product-media__dialog').count()) === 0); await r.browser.close(); return; }
    await showModel(page); const o = await openBy(page);
    const zoomVisible = await page.locator('.product-media__zoom').first().isVisible().catch(() => null);
    await page.evaluate(() => { const c = document.querySelector('.product-media carousel-slider'); if (!c.isStatic) c.go(0, 'instant'); }); await page.waitForTimeout(900);
    await button.scrollIntoViewIfNeeded(); await button.click();
    await page.waitForFunction(() => document.querySelector('.product-media__dialog').open); await settle(page);
    const d = await page.evaluate(() => { const x = document.querySelector('.product-media__dialog'); return { modal: x.matches(':modal'), models: x.querySelectorAll('model-viewer, product-model, video, iframe').length, slides: x.querySelectorAll('.product-media__slide').length, index: x.querySelector('carousel-slider')?.index }; });
    await page.keyboard.press('Escape'); await page.waitForFunction(() => !document.querySelector('.product-media__dialog').open); await settle(page);
    const back = await page.evaluate(() => document.activeElement.className);
    check('zoom dialog: images only, right count, Escape gives focus back', o.state === 'open' && d.modal && d.models === 0 && d.slides === images && d.index === 0 && /product-media__(zoom|open)/.test(back), { images, d, back, zoomVisibleOnOpenModel: zoomVisible });
    await showModel(page); const again = (await state(page)) === 'open' ? { state: 'open', kept: true } : await openBy(page);
    check('model works after the dialog', again.state === 'open', again); note(r); await r.browser.close();
  },
  async resize() {
    const r = await setup(); const { page } = r; await showModel(page); await openBy(page);
    await page.setViewportSize({ width: width < 768 ? 430 : 1200, height: 820 }); await page.waitForTimeout(1000);
    const small = await model(page).evaluate((m) => { const a = m.getBoundingClientRect(); const v = m.querySelector('model-viewer')?.getBoundingClientRect(); return { fits: Boolean(v) && Math.abs(a.width - v.width) < 2 && Math.abs(a.height - v.height) < 2, state: m.dataset.state }; });
    check('resize keeps the model open and filling its frame', small.fits && small.state === 'open', small); note(r); await r.browser.close();
  },
  async fail() {
    const plans = [
      ['viewer blocked', /\/model-viewer\/v[\d.]+\/model-viewer/, (x) => x.abort()],
      ['.glb 404', /\.glb/, (x) => x.fulfill({ status: 404, body: '' })],
      ['product-model.js blocked', /product-model\.js/, (x) => x.abort()],
      ['viewer UI blocked', /\/model-viewer-ui\//, (x) => x.abort()]
    ];
    for (const [name, pattern, handler] of plans) {
      const r = await setup(); const { page } = r; let hits = 0; let hitAt = 0;
      await page.route(pattern, (route) => { hits += 1; hitAt = Date.now(); return handler(route); });
      await showModel(page); const first = await openBy(page); const lag = Date.now() - hitAt; await settle(page, '.product-media');
      const seen = await model(page).evaluate((m) => { const p = m.querySelector('[data-model-error]'); const a = p.getBoundingClientRect(); const f = m.getBoundingClientRect(); return { text: p.textContent.trim(), shown: getComputedStyle(p).display !== 'none' && a.width > 0, inside: a.left >= f.left && a.right <= f.right && a.top >= f.top && a.bottom <= f.bottom }; });
      if (name === 'viewer UI blocked') { check(name + ': still opens', hits > 0 && first.state === 'open' && !seen.shown, { hits, first }); note(r); await r.browser.close(); continue; }
      const cover = await coverSeen(page); const focus = await activeIs(page); const left = await viewerCount(page);
      check(name + ': error text inside the frame, cover kept, ≤ 1 s after the signal', hits > 0 && first.state === 'error' && seen.shown && seen.inside && cover && left === 0 && lag <= 1000, { hits, first, lag, seen, cover, left, focus });
      const second = await openBy(page); check(name + ': pressed again while still blocked, error again', second.state === 'error', second);
      await page.unroute(pattern); const again = await openBy(page); await settle(page, '.product-media');
      check(name + ': network back, opens', again.state === 'open' && (await viewerCount(page)) === 1 && !(await model(page).locator('[data-model-error]').isVisible()), again);
      note(r); await r.browser.close();
    }
  },
  async ar() {
    const r = await setup({ userAgent: ANDROID, isMobile: true, hasTouch: true, deviceScaleFactor: 2.625 }, arProbe); const { page } = r;
    await page.waitForFunction(() => !document.querySelector('[data-model-ar]').hidden, null, { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(1500);
    const got = await page.evaluate(() => { const b = document.querySelector('[data-model-ar]').getBoundingClientRect(); return { ar: window.__ar, shift: window.__shift, touch: matchMedia('(hover: none) and (pointer: coarse)').matches, box: { top: b.top, width: b.width, height: b.height }, inView: b.top < innerHeight }; });
    const [a, b] = got.ar;
    check('Android: button shown', got.ar.at(-1)?.hidden === false && got.box.height >= 44, { box: got.box, inView: got.inView, touch: got.touch });
    check('content below moves ≤ 2 px when it shows', Boolean(b) && ['bottom', 'gallery', 'footer'].every((k) => Math.abs(a[k] - b[k]) <= 2), got.ar);
    check('CLS 0', got.shift.reduce((s, e) => s + e.v, 0) < 0.001, got.shift);
    info('xr requests', [...new Set(r.requests.filter((u) => /shopify-xr/.test(u)).map(short))]);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/ar-${fileTag}.png` });
    const calls = await page.evaluate(async () => {
      const list = []; if (!window.ShopifyXR) return null; window.ShopifyXR.launchXR = (o) => list.push({ ...o });
      const c = document.querySelector('.product-media carousel-slider'); const button = document.querySelector('[data-model-ar]');
      const ids = [...document.querySelectorAll('.product-media product-model')].map((m) => m.dataset.mediaId);
      const many = c?.slides?.length > 1;
      for (const i of many ? [...c.slides.keys()] : [0]) {
        if (many) c.go(i, 'instant');
        await new Promise((x) => setTimeout(x, 900)); button.click();
        if (list.length) list.at(-1).want = (many && c.slides[i].querySelector('product-model')?.dataset.mediaId) || ids[0];
      }
      return { ids, list };
    });
    check('launchXR gets the model of the slide, else the first', Boolean(calls?.list.length) && calls.list.every((c) => String(c.model3dId) === c.want), calls);
    note(r); await r.browser.close();
  },
  async desktop() {
    const r = await setup(); const { page } = r; await page.waitForTimeout(4000);
    const got = await page.evaluate(() => { const b = document.querySelector('[data-model-ar]'); const h = b.closest('product-model-ar'); return { hidden: b.hidden, shown: b.getBoundingClientRect().height, host: h.getBoundingClientRect().height }; });
    const xr = r.requests.filter((u) => /shopify-xr/.test(u));
    check('computer: AR button hidden, 0 px, 0 shopify-xr request', got.hidden && got.shown === 0 && got.host === 0 && xr.length === 0, { got, xr }); note(r); await r.browser.close();
  }
};
(async () => {
  for (const name of caseArg.split(',')) {
    console.log('---', name);
    try { await cases[name](); } catch (e) {
      failed += 1; console.log('FAIL', tag, name, 'threw', e.message.slice(0, 900));
      if (/BLOCKED_429|HTTP (4|5)/.test(e.message)) break;
    }
  }
  const missed = (MUTANTS[BREAK] ?? []).map((m) => m[0]).filter((file) => !mutated.has(file));
  if (missed.length) { console.log('NOT MEASURED: BREAK did not change', missed.join()); process.exit(2); }
  console.log(failed ? `FAILED ${failed}` : 'ALL PASS'); process.exit(failed ? 1 : 0);
})();
