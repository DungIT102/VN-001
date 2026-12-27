// Static test of assets/gift-card-page.js; builds its own page in a temp folder, never opens the store.
// Run: node tools/qa/gift-card.cjs <theme dir> [chromium|firefox|webkit|all] [path to Shopify's vendor/qrcode.js]
// The QR library is not part of the theme: without the third argument (or QR_LIB) a stand-in draws and
// the check that needs the real library is reported as SKIP.
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const pw = require('../node_modules/playwright');
const { default: AxeBuilder } = require('../node_modules/@axe-core/playwright');

const [themeDir, engine = 'all', qrLib = process.env.QR_LIB] = process.argv.slice(2);
const ENGINES = ['chromium', 'firefox', 'webkit'];
if (!themeDir || (engine !== 'all' && !ENGINES.includes(engine))) {
  console.log('usage: node tools/qa/gift-card.cjs <theme dir> [chromium|firefox|webkit|all] [qrcode.js]');
  process.exit(2);
}
const assets = path.join(path.resolve(themeDir), 'assets');
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'gift-card-'));
const ORIGIN = 'https://gift.test/';
const CODE = 'ABCD2345EFGH6789';
const PAGE = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Gift card (static test page)</title>
    <link rel="stylesheet" href="base.css">
    <script src="qrcode.js" defer></script>
    <script src="gift-card-page.js" defer></script>
  </head>
  <body>
    <main role="main" id="MainContent">
      <gift-card-page class="sn-gift-card-details" data-state="partial">
        <h1 class="sn-gift-card-details__title">QA store gift card</h1>
        <p class="sn-gift-card-details__balance-label">Balance</p>
        <p class="sn-gift-card-details__balance">$15.00 USD</p>
        <p class="sn-gift-card-details__state">Part of this card has been used.</p>
        <p class="sn-gift-card-details__code-label">Gift card code</p>
        <p class="sn-gift-card-details__code" data-gift-card-code="ABCD2345EFGH6789">ABCD 2345 EFGH 6789</p>
        <div class="sn-gift-card-details__qr-slot">
          <div class="sn-gift-card-details__qr" data-gift-card-qr data-identifier="shopify-giftcard-v1-TEST7H2KQ" data-label="QR code of the gift card" hidden></div>
        </div>
        <div class="sn-gift-card-details__actions">
          <button class="button button--solid" type="button" data-gift-card-copy hidden><span class="button__label">Copy code</span></button>
          <button class="button button--outline" type="button" data-gift-card-print hidden><span class="button__label">Print</span></button>
        </div>
        <p class="sn-gift-card-details__feedback" role="status" data-gift-card-status data-copied="Code copied" data-failed="Copy failed. The code is selected, copy it manually."></p>
        <a class="sn-gift-card-details__store-link" href="https://example.com/">Visit the store</a>
      </gift-card-page>
    </main>
  </body>
</html>
`;
const QR_STAND_IN = "window.QRCode = function (el) { el.append(document.createElement('canvas')); };";
fs.writeFileSync(path.join(out, 'index.html'), PAGE);
fs.writeFileSync(path.join(out, 'qr-stand-in.js'), QR_STAND_IN);
const files = {
  '': [path.join(out, 'index.html'), 'text/html'],
  'base.css': [path.join(assets, 'base.css'), 'text/css'],
  'qrcode.js': [qrLib ? path.resolve(qrLib) : path.join(out, 'qr-stand-in.js'), 'text/javascript'],
  'gift-card-page.js': [path.join(assets, 'gift-card-page.js'), 'text/javascript'],
};
let fails = 0;
const check = (id, ok, note = '') => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'} ${id} ${note}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function open(browser, { block, init } = {}) {
  const context = await browser.newContext({ viewport: { width: 375, height: 800 } });
  if (browser.browserType().name() === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: 'https://gift.test' });
  const page = await context.newPage();
  const logs = [];
  page.on('console', (m) => logs.push(`${m.type()}: ${m.text()}`));
  page.on('pageerror', (e) => logs.push(`pageerror: ${e.message}`));
  await page.route('**/*', (route) => {
    const name = route.request().url().slice(ORIGIN.length);
    if (name === block) return route.abort();
    if (!files[name]) return route.fulfill({ status: 204, body: '' });
    return route.fulfill({ contentType: files[name][1], body: fs.readFileSync(files[name][0]) });
  });
  if (init) await page.addInitScript(init);
  await page.goto(ORIGIN);
  await page.waitForLoadState('load');
  return { context, page, logs };
}

// Records writeText arguments; mode: 'real' (call the browser), 'ok', 'reject', 'missing', 'hang-first'
function spy(page, mode) {
  return page.evaluate((mode) => {
    window.calls = []; window.writes = []; window.prints = 0;
    window.print = () => { window.prints++; };
    const real = navigator.clipboard?.writeText.bind(navigator.clipboard);
    const fake = (text) => {
      window.calls.push(text);
      if (mode === 'reject') return Promise.reject(new DOMException('denied', 'NotAllowedError'));
      if (mode === 'defer-first' && window.calls.length === 1) return new Promise((_, reject) => { window.refuseFirst = () => reject(new DOMException('denied', 'NotAllowedError')); });
      if (mode === 'hang-first' && window.calls.length === 1) return new Promise(() => {});
      return mode === 'real' ? real(text) : Promise.resolve();
    };
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: mode === 'missing' ? undefined : { writeText: fake, readText: navigator.clipboard?.readText.bind(navigator.clipboard) } });
    const watch = () => {
      const status = document.querySelector('[data-gift-card-status]');
      new MutationObserver(() => window.writes.push(status.textContent)).observe(status, { childList: true, characterData: true, subtree: true });
    };
    window.watch = watch;
    watch();
  }, mode);
}
const state = (page) => page.evaluate(() => ({ calls: window.calls, writes: window.writes, prints: window.prints, sel: getSelection().toString().trim(), focus: document.activeElement?.hasAttribute('data-gift-card-copy'), text: document.querySelector('[data-gift-card-status]')?.textContent }));
const said = (s) => s.writes.filter(Boolean);
const copy = '[data-gift-card-copy]';

async function testCopy(browser, name) {
  const real = name === 'webkit' ? 'ok' : 'real';
  let { context, page, logs } = await open(browser);
  await spy(page, real);
  await page.click(copy); await sleep(300);
  let s = await state(page);
  check(`J1 ${name} copy`, s.calls.join() === CODE && s.writes.length === 1 && s.text === 'Code copied', JSON.stringify(s.writes) + ' arg=' + s.calls);
  if (name === 'chromium') check('J1 chromium clipboard read-back', (await page.evaluate(() => navigator.clipboard.readText())) === CODE);
  if (name === 'firefox') {
    await page.evaluate(() => { const t = document.createElement('textarea'); t.id = 'paste'; document.body.append(t); });
    await page.focus('#paste'); await page.keyboard.press('Control+V'); await sleep(200);
    const pasted = await page.inputValue('#paste');
    check('J1 firefox clipboard paste', pasted === CODE, JSON.stringify(pasted));
  }
  await page.evaluate(() => (window.writes.length = 0));
  await page.click(copy); await sleep(300);
  s = await state(page);
  check(`J1 ${name} again`, said(s).join() === 'Code copied' && s.writes.length === 2, JSON.stringify(s.writes));
  await page.evaluate(() => { window.writes.length = 0; window.calls.length = 0; const b = document.querySelector('[data-gift-card-copy]'); b.click(); b.click(); });
  await sleep(300);
  s = await state(page);
  check(`J1 ${name} double click`, s.calls.length === 2 && said(s).join() === 'Code copied', JSON.stringify(s.writes));
  check(`J7 ${name} console/url/storage`, !logs.join().includes(CODE) && !page.url().includes(CODE) && (await page.evaluate(() => localStorage.length + sessionStorage.length)) === 0, `logs=${JSON.stringify(logs)}`);
  await context.close();

  ({ context, page } = await open(browser));
  await spy(page, 'hang-first');
  await page.click(copy); await page.click(copy); await sleep(300);
  s = await state(page);
  check(`J1 ${name} never-settling first write does not block`, said(s).join() === 'Code copied');
  await context.close();

  ({ context, page } = await open(browser));
  await spy(page, 'defer-first');
  await page.click(copy);
  await page.evaluate(() => { const box = document.createElement('div'); document.querySelector('main').append(box); box.append(document.querySelector('gift-card-page')); });
  await page.click(copy); await sleep(300);
  await page.evaluate(() => window.refuseFirst()); await sleep(300);
  s = await state(page);
  check(`J1 ${name} copy, move, copy, old attempt refused`, said(s).join() === 'Code copied' && s.text === 'Code copied' && s.sel === '', `writes=${JSON.stringify(s.writes)} sel="${s.sel}"`);
  await context.close();

  for (const mode of ['reject', 'missing']) {
    ({ context, page, logs } = await open(browser));
    await spy(page, mode);
    for (const how of ['mouse', 'keyboard']) {
      await page.evaluate(() => { window.writes.length = 0; getSelection().removeAllRanges(); document.activeElement.blur(); });
      if (how === 'mouse') await page.click(copy);
      else { await page.focus(copy); await page.keyboard.press('Enter'); }
      await sleep(300);
      s = await state(page);
      check(`J2 ${name} ${mode} ${how}`, said(s).length === 1 && said(s)[0].startsWith('Copy failed') && s.sel === 'ABCD 2345 EFGH 6789' && s.focus && !logs.length, `writes=${said(s).length} sel="${s.sel}" focus=${s.focus} logs=${logs.length}`);
    }
    await context.close();
  }
}

async function testQrPrint(browser, name) {
  let { context, page } = await open(browser, { block: 'qrcode.js', init: () => { window.drawn = []; window.QRCode = function (el, options) { window.drawn.push(options.text); el.append(document.createElement('canvas')); }; } });
  await spy(page, 'ok');
  await page.click('[data-gift-card-print]');
  const drawn = await page.evaluate(() => window.drawn);
  const s = await state(page);
  check(`J3 ${name} identifier + print once`, drawn.join() === 'shopify-giftcard-v1-TEST7H2KQ' && s.prints === 1, `drawn=${drawn} prints=${s.prints}`);
  await context.close();

  let logs;
  ({ context, page, logs } = await open(browser));
  const qr = await page.evaluate(() => { const f = document.querySelector('[data-gift-card-qr]'); return { hidden: f.hidden, role: f.getAttribute('role'), label: f.getAttribute('aria-label'), title: f.getAttribute('title'), alt: f.querySelector('img')?.getAttribute('alt'), box: f.getBoundingClientRect().height, canvas: f.querySelectorAll('canvas').length }; });
  if (!qrLib) console.log(`SKIP J3 ${name} real library draws (no qrcode.js given)`);
  else check(`J3 ${name} real library draws`, !qr.hidden && qr.role === 'img' && qr.label === 'QR code of the gift card' && qr.title === null && qr.alt === '' && qr.canvas === 1 && qr.box >= 120 && !logs.length, JSON.stringify(qr));
  const axe = await new AxeBuilder({ page }).analyze();
  console.log(`info ${name} axe: ${JSON.stringify(axe.violations.map((v) => v.id))}`);
  await page.screenshot({ path: path.join(out, `shot-${name}.png`), fullPage: true });
  await context.close();
}

const dead = (page) => page.evaluate(() => {
  const seen = (el) => !!el && el.getClientRects().length > 0;
  return { code: seen(document.querySelector('[data-gift-card-code]')), buttons: [...document.querySelectorAll('button')].filter(seen).length, qr: seen(document.querySelector('[data-gift-card-qr]')) };
});

async function testFallback(browser, name) {
  const cases = [
    ['block gift-card-page.js', { block: 'gift-card-page.js' }, 0],
    ['block qrcode.js', { block: 'qrcode.js' }, 2],
    ['QRCode throws', { block: 'qrcode.js', init: () => { window.QRCode = function (el) { el.append(document.createElement('canvas')); throw new Error('boom'); }; } }, 2],
  ];
  for (const [label, options, buttons] of cases) {
    const { context, page, logs } = await open(browser, options);
    const d = await dead(page);
    const own = logs.filter((l) => /^pageerror|^error(?!: Failed to load resource)/.test(l));
    check(`J4 ${name} ${label}`, d.code && !d.qr && d.buttons === buttons && !own.length, `${JSON.stringify(d)} logs=${JSON.stringify(logs)}`);
    await context.close();
  }
}

async function testLifecycle(browser, name) {
  const { context, page, logs } = await open(browser);
  await page.evaluate(() => { const real = window.QRCode; window.draws = 0; window.QRCode = function (el, o) { window.draws++; return new real(el, o); }; window.QRCode.CorrectLevel = real.CorrectLevel; });
  await spy(page, 'ok');
  const html = fs.readFileSync(files[''][0], 'utf8').match(/<gift-card-page[\s\S]*<\/gift-card-page>/)[0];
  const press = async (step) => {
    await page.evaluate(() => { window.calls.length = 0; window.writes.length = 0; window.prints = 0; });
    await page.click(copy); await page.click('[data-gift-card-print]'); await sleep(300);
    const s = await state(page);
    check(`J5 ${name} ${step}`, s.calls.length === 1 && s.prints === 1 && said(s).length === 1, `calls=${s.calls.length} prints=${s.prints} msgs=${said(s).length} draws=${await page.evaluate(() => window.draws)}`);
  };
  for (let i = 1; i <= 3; i++) {
    await page.evaluate(() => { const el = document.querySelector('gift-card-page'); const box = document.createElement('div'); document.querySelector('main').append(box); box.append(el); });
    await press(`move ${i}`);
  }
  check(`J5 ${name} moves did not redraw`, (await page.evaluate(() => [window.draws, document.querySelectorAll('[data-gift-card-qr] canvas').length])).join() === '0,1', String(await page.evaluate(() => window.draws)));
  for (let i = 1; i <= 3; i++) {
    await page.evaluate((html) => { document.querySelector('main').innerHTML = html; window.watch(); }, html);
    await press(`remove+insert ${i}`);
  }
  check(`J5 ${name} one draw per new element`, (await page.evaluate(() => window.draws)) === 3);
  const after = await page.evaluate(async () => {
    const el = document.querySelector('gift-card-page');
    const b = el.querySelector('[data-gift-card-copy]');
    window.calls.length = 0; window.writes.length = 0; window.prints = 0;
    b.click(); await new Promise((r) => setTimeout(r, 20)); // timer pending
    el.remove();
    await new Promise((r) => setTimeout(r, 300));
    const hidden = b.hidden;
    b.click(); el.querySelector('[data-gift-card-print]').click();
    await new Promise((r) => setTimeout(r, 300));
    return { calls: window.calls.length, prints: window.prints, msg: el.querySelector('[data-gift-card-status]').textContent, hidden };
  });
  check(`J5 ${name} removed: no listener, no timer`, after.calls === 1 && after.prints === 0 && after.msg === '' && after.hidden, JSON.stringify(after));
  check(`J5 ${name} console clean`, !logs.length, JSON.stringify(logs));
  await context.close();
}

async function testLongTasks(browser) {
  for (const [width, stub] of [[375, false], [1440, false], [375, true], [1440, true]]) {
    const context = await browser.newContext({ viewport: { width, height: 800 } });
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.route('**/*', (route) => {
      const name = route.request().url().slice(ORIGIN.length);
      if (stub && name === 'qrcode.js') return route.fulfill({ contentType: 'text/javascript', body: 'window.QRCode = function () {};' });
      return files[name] ? route.fulfill({ contentType: files[name][1], body: fs.readFileSync(files[name][0]) }) : route.fulfill({ status: 204, body: '' });
    });
    await page.addInitScript(() => {
      window.long = []; new PerformanceObserver((l) => window.long.push(...l.getEntries().map((e) => Math.round(e.duration)))).observe({ type: 'longtask', buffered: true });
      window.print = () => {};
      let define = customElements.define.bind(customElements);
      customElements.define = (n, c) => { const t = performance.now(); define(n, c); window.upgradeMs = performance.now() - t; };
    });
    await page.goto(ORIGIN); await sleep(800);
    await page.click(copy); await page.click('[data-gift-card-print]'); await sleep(800);
    const r = await page.evaluate(() => ({ long: window.long, upgradeMs: Math.round(window.upgradeMs) }));
    console.log(`info J6 ${width} CPUx4 long tasks ${stub || !qrLib ? '(QR library stubbed)' : '(real library)'} ${JSON.stringify(r)} (upgradeMs = define + connectedCallback incl. QR draw)`);
    await context.close();
  }
}

(async () => {
  for (const name of engine === 'all' ? ENGINES : [engine]) {
    let browser;
    try {
      browser = await pw[name].launch();
      await testCopy(browser, name);
      await testQrPrint(browser, name);
      await testFallback(browser, name);
      await testLifecycle(browser, name);
      if (name === 'chromium') await testLongTasks(browser);
    } catch (e) { check(`${name} harness`, false, e.message); }
    await browser?.close();
  }
  const source = fs.readFileSync(files['gift-card-page.js'][0]);
  console.log(`bytes raw=${source.length} gzip=${zlib.gzipSync(source, { level: 9 }).length}`);
  console.log(`innerHTML=${/innerHTML/.test(source)} console=${/console\./.test(source)} storage=${/localStorage|sessionStorage/.test(source)} location=${/location|history/.test(source)}`);
  console.log(`output folder: ${out}`);
  console.log(`done failed=${fails}`);
  process.exitCode = fails ? 1 : 0;
})();
