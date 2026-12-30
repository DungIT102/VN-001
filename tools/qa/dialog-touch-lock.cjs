/**
 * dialog-touch-lock.cjs: the page behind a modal overlay dialog must not scroll under a finger (AC-T09-N2, P1).
 * Static page, no store: real assets/overlay-dialog.js plus the real stylesheets of overlay-dialog and cart-sheet,
 * with the html:has() scroll lock removed to stand in for old iOS Safari. Touch input goes through CDP.
 *
 *   NODE_PATH=<repo>/tools/node_modules node tools/qa/dialog-touch-lock.cjs --base <theme dir> [--engine chromium|webkit|firefox]
 *
 * webkit/firefox have no CDP touch input: they only check defaultPrevented on synthetic touchmove events,
 * which says nothing about how the engine scrolls. A real iPhone stays a manual check.
 */
const fs = require('fs');
const path = require('path');
const pw = require('@playwright/test');

const arg = (name, fallback) => {
  const at = process.argv.indexOf(`--${name}`);
  return at > -1 ? process.argv[at + 1] : fallback;
};
const base = path.resolve(arg('base', path.join(__dirname, '..', '..')));
const engine = arg('engine', 'chromium');
const read = (file) => fs.readFileSync(path.join(base, file), 'utf8');
const css = (file) => read(file).match(/{%-? *stylesheet *-?%}([\s\S]*?){%-? *endstylesheet *-?%}/)[1];
const unlockedCss = (file) => {
  const source = css(file);
  const out = source.replace(/html:has\(dialog\[data-overlay-dialog\]:modal\)\s*{[^}]*}/, '');
  if (out === source) throw new Error(`no CSS scroll lock rule to remove in ${file}`);
  return out;
};

const lines = (n, label) => Array.from({ length: n }, (_, i) => `<p>${label} ${i}</p>`).join('');
const dialog = (id, variant, body, footer = true) => `
<dialog id="${id}" class="overlay-dialog overlay-dialog--${variant}" data-overlay-dialog aria-label="${id}">
  <div class="overlay-dialog__panel">
    <div class="overlay-dialog__header"><h2 id="${id}-h">Title ${id}</h2>
      <button type="button" class="overlay-dialog__close" command="close" commandfor="${id}">x</button></div>
    <div class="overlay-dialog__body" tabindex="0">${body}</div>
    ${footer ? '<div class="overlay-dialog__footer" style="min-height:90px">Footer</div>' : ''}
  </div>
</dialog>`;

const rich = `
  <div id="row" style="display:flex;overflow-x:auto;gap:8px">${'<div style="flex:0 0 160px;height:80px;background:#ccc">card</div>'.repeat(6)}</div>
  <div id="inner" style="overflow-y:auto;height:120px;background:#eee">${lines(20, 'nested')}</div>
  <textarea id="note" style="display:block;width:100%;height:80px">${Array.from({ length: 30 }, (_, i) => 'line ' + i).join('\n')}</textarea>
  <input id="range" type="range" min="0" max="100" value="50" style="display:block;width:100%;height:44px">
  <p id="words">Some words that a customer may want to select</p>
  ${lines(30, 'item')}
  <div id="tail" style="display:flex;overflow-x:auto;gap:8px">${'<div style="flex:0 0 160px;height:80px;background:#ccc">card</div>'.repeat(6)}</div>`;

const html = () => `<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  :root{--stf-space-4:4px;--stf-space-8:8px;--stf-space-16:16px;--stf-space-20:20px;--stf-space-24:24px;--stf-space-48:48px;
  --stf-layout-gutter:16px;--stf-layout-padding:16px;--stf-size-36:36px;--stf-size-44:44px;--stf-size-64:64px;--stf-size-320:320px;
  --stf-size-480:480px;--stf-size-600:600px;--stf-size-1200:1200px;--stf-bh-md:48px;--stf-border-thin:1px;--stf-border-bold:2px;
  --stf-duration-base:0s;--stf-ease-out:ease;--stf-overlay-backdrop-color:rgb(0 0 0/.4)}
  *{box-sizing:border-box} body{margin:0} p{margin:0;padding:8px 0}
  ${unlockedCss('snippets/overlay-dialog.liquid')}
  ${css('snippets/cart-sheet.liquid')}
</style>
<button command="show-modal" commandfor="long">open</button>
<div id="page">${lines(80, 'page')}</div>
${dialog('long', 'drawer-end', rich)}
${dialog('short', 'drawer-start', '<p>One line</p><video id="clip" controls style="display:block;width:100%;height:120px"></video>')}
${dialog('popup', 'popup', lines(3, 'popup'), false)}
${dialog('tallpopup', 'popup', lines(40, 'tall'))}
${dialog('modal', 'modal', lines(40, 'modal'))}
${dialog('top', 'drawer-top', '<p>Search</p>', false)}
${dialog('menu', 'dropdown', '<p>Option</p>', false)}
<div id="section">${dialog('reload', 'drawer-end', '<p>One line</p>')}</div>
<dialog id="sheet" class="sn-cart-sheet" data-overlay-dialog aria-label="sheet">
  <div class="sn-cart-sheet__panel">
    <div class="sn-cart-sheet__header"><h2>Sheet</h2><button type="button" command="close" commandfor="sheet">x</button></div>
    <div class="sn-cart-sheet__body">${lines(3, 'sheet')}</div>
  </div>
</dialog>
<script>
  window.moves = [];
  // keyed by type and capture, as the browser does: a removal with other options leaves the listener in place
  window.listening = new Set();
  for (const [method, keep] of [['addEventListener', 'add'], ['removeEventListener', 'delete']]) {
    const native = document[method].bind(document);
    document[method] = (type, fn, options) => {
      const passiveMove = type === 'touchmove' && options && options.passive === true;
      const capture = Boolean(options === true || (options && options.capture));
      if (type.startsWith('touch') && !passiveMove) listening[keep](type + ' ' + capture);
      native(type, fn, options);
    };
  }
  // window bubbles after document, so defaultPrevented is final here
  window.addEventListener('touchmove', (e) => moves.push(e.defaultPrevented), { passive: true });
</script>
<script src="/overlay-dialog.js"></script>`;

let failures = 0;
let passes = 0;
const check = (name, ok, detail = '') => {
  if (ok) passes += 1;
  else failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail === '' ? '' : ` [${detail}]`}`);
};

(async () => {
  const cdpTouch = engine === 'chromium';
  const browser = await pw[engine].launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 414, height: 736 },
    hasTouch: true,
    ...(engine === 'firefox' ? {} : { isMobile: true }),
  });
  await context.route('http://qa.local/**', (route) => {
    const isScript = route.request().url().endsWith('.js');
    route.fulfill({
      contentType: isScript ? 'text/javascript' : 'text/html',
      body: isScript ? read('assets/overlay-dialog.js') : html(),
    });
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const cdp = cdpTouch ? await context.newCDPSession(page) : null;

  const load = async () => {
    await page.goto('http://qa.local/');
    await page.evaluate(() => scrollTo(0, 600));
    await page.waitForTimeout(150);
  };
  const open = async (id) => {
    await page.evaluate((i) => document.getElementById(i).showModal(), id);
    await page.waitForTimeout(100);
  };
  const scrollY = () => page.evaluate(() => Math.round(window.scrollY));
  const centre = (selector, fx = 0.5, fy = 0.5) => page.evaluate(([s, x, y]) => {
    const el = document.querySelector(s);
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const box = el.getBoundingClientRect();
    return { x: box.left + box.width * x, y: box.top + box.height * y };
  }, [selector, fx, fy]);

  // one finger from `from` by (dx, dy); returns how many touchmove events were cancelled
  const swipe = async (from, dx, dy) => {
    await page.evaluate(() => { window.moves = []; });
    if (cdp) {
      const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
      await touch('touchStart', from.x, from.y);
      for (let i = 1; i <= 10; i += 1) {
        await touch('touchMove', from.x + (dx * i) / 10, from.y + (dy * i) / 10);
        await page.waitForTimeout(16);
      }
      await touch('touchEnd');
      await page.waitForTimeout(350); // let momentum settle
    } else {
      await page.evaluate(([p, mx, my]) => {
        const target = document.elementFromPoint(p.x, p.y);
        const send = (type, x, y) => {
          const event = new Event(type, { bubbles: true, cancelable: true, composed: true });
          Object.defineProperty(event, 'touches', { value: [{ clientX: x, clientY: y }] });
          target.dispatchEvent(event);
        };
        send('touchstart', p.x, p.y);
        for (let i = 1; i <= 5; i += 1) send('touchmove', p.x + (mx * i) / 5, p.y + (my * i) / 5);
      }, [from, dx, dy]);
    }
    return page.evaluate(() => window.moves.filter(Boolean).length);
  };

  // the page must stay put (CDP) or every move must be cancelled (synthetic)
  const blocked = async (name, from, dx, dy) => {
    const before = await scrollY();
    const cancelled = await swipe(from, dx, dy);
    const moved = (await scrollY()) - before;
    if (cdp) check(name, moved === 0, `scrollY ${moved}`);
    else check(name, cancelled > 0, `cancelled ${cancelled}`);
  };
  // an inner box must scroll (CDP) or no move may be cancelled (synthetic)
  const scrolls = async (name, box, prop, from, dx, dy) => {
    const value = () => page.evaluate(([s, p]) => Number(document.querySelector(s)[p]), [box, prop]);
    const before = await value();
    const pageBefore = await scrollY();
    const cancelled = await swipe(from, dx, dy);
    const delta = Math.round((await value()) - before);
    const moved = (await scrollY()) - pageBefore;
    if (cdp) check(name, delta !== 0 && moved === 0, `${prop} ${delta}, scrollY ${moved}`);
    else check(name, cancelled === 0, `cancelled ${cancelled}`);
  };
  const both = async (label, selector) => {
    const at = await centre(selector);
    await blocked(`${label}: swipe up`, at, 0, -120);
    await blocked(`${label}: swipe down`, at, 0, 120);
  };
  const listeners = (type = 'touchmove') =>
    page.evaluate((t) => [...window.listening].filter((key) => key.startsWith(`${t} `)).length, type);

  await load();
  check('closed: no non-passive listener', (await listeners()) === 0, await listeners());
  if (cdp) {
    const before = await scrollY();
    await swipe({ x: 200, y: 500 }, 0, -120);
    check('control: page scrolls with no dialog', (await scrollY()) > before, (await scrollY()) - before);
    await page.evaluate(() => scrollTo(0, 600));
  }

  // synthetic touch events; each frame is [type, one [dx, dy] per finger]. Returns one defaultPrevented flag
  // per touchmove, read from dispatchEvent so a box that stops propagation cannot hide it
  const gesture = (from, frames) => page.evaluate(([p, list]) => {
    const target = document.elementFromPoint(p.x, p.y);
    const flags = [];
    for (const [type, ...fingers] of list) {
      const event = new Event(type, { bubbles: true, cancelable: true, composed: true });
      const touches = fingers.map(([dx, dy]) => ({ clientX: p.x + dx, clientY: p.y + dy }));
      Object.defineProperty(event, 'touches', { value: touches });
      const cancelled = !target.dispatchEvent(event);
      if (type === 'touchmove') flags.push(cancelled);
    }
    return flags;
  }, [from, frames]);
  const drag = (from, offsets) =>
    gesture(from, [['touchstart', [0, 0]], ...offsets.map((offset) => ['touchmove', offset])]);
  // expected: one digit per touchmove, 1 = cancelled
  const expectFlags = async (name, moves, expected) => {
    const flags = (await moves).map(Number).join('');
    check(name, flags === expected, `cancelled ${flags}, expected ${expected}`);
  };
  const expectCancelled = async (name, from, offsets, expected) => {
    const moves = await drag(from, offsets);
    const cancelled = moves.filter(Boolean).length;
    check(name, moves.length === offsets.length && cancelled === expected, `cancelled ${cancelled}/${moves.length}`);
  };
  const spared = (name, from, offsets) => expectCancelled(name, from, offsets, 0);
  const stopped = (name, from, offsets) => expectCancelled(name, from, offsets, offsets.length);
  // a point on the backdrop next to the panel, null when the dialog covers the window
  const outsideOf = (id) => page.evaluate((i) => {
    const box = document.getElementById(i).getBoundingClientRect();
    if (box.top > 20) return { x: 207, y: box.top / 2 };
    if (box.left > 20) return { x: box.left / 2, y: 400 };
    if (box.right < innerWidth - 20) return { x: (box.right + innerWidth) / 2, y: 400 };
    if (box.bottom < innerHeight - 20) return { x: 207, y: (box.bottom + innerHeight) / 2 };
    return null;
  }, id);

  // blocked places, every variant
  const spots = {
    long: ['.overlay-dialog__header', '.overlay-dialog__footer'],
    short: ['.overlay-dialog__header', '.overlay-dialog__body', '.overlay-dialog__footer'],
    popup: ['.overlay-dialog__header', '.overlay-dialog__body'],
    modal: ['.overlay-dialog__header', '.overlay-dialog__footer'],
    top: ['.overlay-dialog__header', '.overlay-dialog__body'],
    menu: ['.overlay-dialog__body'],
    sheet: ['.sn-cart-sheet__header', '.sn-cart-sheet__body'],
  };
  for (const [id, parts] of Object.entries(spots)) {
    await load();
    const size = await page.evaluate(() => ({ h: document.documentElement.scrollHeight }));
    await open(id);
    check(`${id}: one listener while open`, (await listeners()) === 1, await listeners());
    check(`${id}: scroll position and height unchanged by opening`,
      (await scrollY()) === 600 && (await page.evaluate(() => document.documentElement.scrollHeight)) === size.h);
    for (const part of parts) await both(`${id} ${part}`, `#${id} ${part}`);
    const outside = await outsideOf(id);
    if (outside) {
      await blocked(`${id} backdrop: swipe up`, outside, 0, -60);
      await blocked(`${id} backdrop: swipe down`, outside, 0, 60);
    }
  }

  // scrollable areas keep working
  await load();
  await open('long');
  const body = '#long .overlay-dialog__body';
  const top = await centre(body, 0.5, 0.9);
  await blocked('body at top: swipe down', top, 0, 120);
  await scrolls('body scrolls', body, 'scrollTop', top, 0, -200);
  await page.evaluate((s) => { const el = document.querySelector(s); el.scrollTop = el.scrollHeight; }, body);
  await blocked('body at end: swipe up', await centre(body), 0, -120);
  await scrolls('body scrolls back', body, 'scrollTop', await centre(body), 0, 150);
  await page.evaluate((s) => { document.querySelector(s).scrollTop = 0; }, body);
  await scrolls('horizontal row scrolls sideways', '#row', 'scrollLeft', await centre('#row', 0.8), -200, 0);
  await blocked('horizontal row at start of body: swipe down', await centre('#row'), 0, 100);
  await scrolls('vertical swipe on a row scrolls the body', body, 'scrollTop', await centre('#row'), 0, -60);
  await page.evaluate((s) => { document.querySelector(s).scrollTop = 0; }, body);
  await scrolls('nested box scrolls', '#inner', 'scrollTop', await centre('#inner', 0.5, 0.8), 0, -80);
  await page.evaluate(() => { document.getElementById('inner').scrollTop = 0; });
  await page.evaluate((s) => { document.querySelector(s).scrollTop = 60; }, body);
  await scrolls('nested box at its start hands over to the body', body, 'scrollTop', await centre('#inner'), 0, 40);
  await scrolls('long textarea scrolls', '#note', 'scrollTop', await centre('#note', 0.5, 0.8), 0, -60);
  const slider = await centre('#range');
  const cancelledRange = await swipe(slider, 100, 0);
  const value = await page.evaluate(() => document.getElementById('range').value);
  check('range slider is not cancelled', cancelledRange === 0 && (!cdp || value !== '50'), `cancelled ${cancelledRange}, value ${value}`);
  await page.evaluate(() => getSelection().selectAllChildren(document.getElementById('words')));
  const cancelledSelection = await swipe(await centre('#words'), 80, 0);
  check('swipe on selected text is not cancelled', cancelledSelection === 0, cancelledSelection);
  await page.evaluate(() => getSelection().removeAllRanges());

  // two fingers, then a zoomed page
  if (cdp) {
    await page.evaluate(() => { window.moves = []; });
    const two = (type, gap) => cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x: 207 - gap, y: 40, id: 1 }, { x: 207 + gap, y: 40, id: 2 }],
    });
    await two('touchStart', 20);
    for (let i = 1; i <= 8; i += 1) await two('touchMove', 20 + i * 12);
    await two('touchEnd');
    await page.waitForTimeout(300);
    const pinch = await page.evaluate(() => ({ cancelled: window.moves.filter(Boolean).length, moves: window.moves.length }));
    check('pinch is not cancelled', pinch.moves > 0 && pinch.cancelled === 0, `${pinch.cancelled}/${pinch.moves}`);
    await cdp.send('Emulation.setPageScaleFactor', { pageScaleFactor: 2 });
    await page.waitForTimeout(200);
    // on the header: nothing under the finger scrolls, so only the zoom guard can spare the swipe
    const cancelledZoomed = await swipe({ x: 100, y: 30 }, 0, -40);
    const zoomedMoves = await page.evaluate(() => window.moves.length);
    check('zoomed page can still be panned', zoomedMoves > 0 && cancelledZoomed === 0, `${cancelledZoomed}/${zoomedMoves}`);
    await cdp.send('Emulation.setPageScaleFactor', { pageScaleFactor: 1 });
  }

  // tall popup scrolls on the dialog itself
  await load();
  await open('tallpopup');
  await scrolls('tall popup scrolls as a whole', '#tallpopup', 'scrollTop', await centre('#tallpopup', 0.5, 0.7), 0, -200);

  // the dialog itself can scroll, its backdrop still must not take the swipe
  const tallOutside = await outsideOf('tallpopup');
  check('tall popup has a backdrop', Boolean(tallOutside));
  if (tallOutside) {
    for (const dy of [-60, 60]) {
      const cancelled = await swipe(tallOutside, 0, dy);
      check(`tall popup backdrop: swipe ${dy < 0 ? 'up' : 'down'} is cancelled`, cancelled > 0, `cancelled ${cancelled}`);
    }
    await stopped('tall popup backdrop: finger dragged on into the popup', tallOutside, [[0, 10], [0, 90]]);
  }

  // first moves off axis: not cancelled while the other axis can still scroll
  const setBody = (at) => page.evaluate(([s, to]) => {
    const el = document.querySelector(s);
    el.scrollTop = to === 'end' ? el.scrollHeight : 0;
  }, [body, at]);
  await load();
  await open('long');
  for (const jitter of [1, 4, 8]) {
    await setBody('start');
    await spared(`first move dx ${jitter}, then up, body at top`, await centre(body, 0.5, 0.9),
      [[jitter, 0], [jitter, -20], [jitter, -60]]);
    await setBody('end');
    await spared(`first move dx ${jitter}, then down, body at end`, await centre(body, 0.5, 0.3),
      [[-jitter, 0], [-jitter, 20], [-jitter, 60]]);
  }
  await setBody('start');
  await spared('first move dy 3, then sideways on the row', await centre('#row', 0.8), [[0, 3], [-30, 3], [-90, 3]]);
  await stopped('sideways past 10px on a vertical body', await centre(body, 0.5, 0.3), [[11, 0], [30, 0]]);
  const header = await centre('#long .overlay-dialog__header', 0.3);
  await stopped('header: cancelled from the first move', header, [[2, 0], [2, 20]]);
  await stopped('footer: cancelled from the first move', await centre('#long .overlay-dialog__footer'), [[0, -2], [0, -20]]);
  await load();
  await open('popup');
  await stopped('backdrop: cancelled from the first move', await outsideOf('popup'), [[2, 0], [2, 20]]);
  await load();
  await open('short');
  await stopped('body that cannot scroll: cancelled from the first move',
    await centre('#short .overlay-dialog__body', 0.5, 0.8), [[2, 0], [2, 20]]);

  // video timeline
  const clip = await centre('#clip', 0.3);
  await spared('sideways on video controls', clip, [[20, 0], [60, 0], [100, 2]]);
  await spared('video: first move dy 3, then sideways', clip, [[0, 3], [30, 3], [90, 3]]);
  await stopped('vertical swipe on video in a still body', clip, [[0, 20], [0, 60]]);

  // a finger's small steps: only the first 3px of a vertical swipe are spared on a sideways box
  const steps = (sign) => [2, 5, 8, 11, 30].map((dy) => [0, sign * dy]);
  await load();
  await open('long');
  await expectFlags('small steps down on the row, body at top', drag(await centre('#row'), steps(1)), '01111');
  await setBody('end');
  await expectFlags('small steps up on a row at the end of the body', drag(await centre('#tail'), steps(-1)), '01111');
  await load();
  await open('short');
  await expectFlags('small steps down on video controls, still body', drag(await centre('#clip', 0.3), steps(1)), '01111');
  await expectFlags('small steps up on video controls, still body', drag(await centre('#clip', 0.3), steps(-1)), '01111');

  // a box that stops propagation of touchstart or touchmove
  const stopAt = (selector, type) => page.evaluate(([s, t]) => {
    document.querySelector(s).addEventListener(t, (e) => e.stopPropagation(), { passive: true });
  }, [selector, type]);
  await load();
  await open('long');
  await drag(await centre('#long .overlay-dialog__header', 0.3), [[0, 20]]);
  await stopAt('#words', 'touchstart');
  const words = await centre('#words'); // may scroll the body, which must stay at its top
  await setBody('start');
  await spared('touchstart stopped: the earlier touch is forgotten', words, [[0, -5], [0, -20]]);
  await stopAt('#long h2', 'touchmove');
  await stopped('touchmove stopped: the header is still locked', await centre('#long h2'), [[0, 5], [0, 20]]);

  // two fingers, then one of them lifts
  const second = [40, 0];
  const twoThenOne = [['touchstart', [0, 0]], ['touchstart', [0, 0], second],
    ['touchmove', [0, 0], second], ['touchmove', second]];
  await load();
  await open('long');
  await expectFlags('two fingers then one: the drawer header is locked again',
    gesture(await centre('#long .overlay-dialog__header', 0.3), [...twoThenOne, ['touchmove', [40, 20]]]), '001');
  await setBody('start');
  await expectFlags('two fingers then one: the new start point spares sideways jitter',
    gesture(await centre(body, 0.3, 0.9), [...twoThenOne, ['touchmove', [44, 0]], ['touchmove', [44, -20]]]), '0000');

  // on-screen keyboard: a much smaller visual viewport with a text field focused
  await load();
  await open('long');
  const fakeViewport = (share) => page.evaluate((s) => {
    const value = { height: document.documentElement.clientHeight * s, scale: 1 };
    Object.defineProperty(window, 'visualViewport', { configurable: true, value });
  }, share);
  const title = await centre('#long .overlay-dialog__header', 0.3);
  await fakeViewport(0.55);
  await stopped('small viewport, no field focused', title, [[0, -30], [0, -60]]);
  await page.focus('#note');
  await spared('keyboard open: header can be dragged', title, [[0, -30], [0, -60]]);
  await fakeViewport(0.85);
  await stopped('toolbar-sized change with a field focused', title, [[0, -30], [0, -60]]);

  // stacked dialogs
  await load();
  await open('long');
  await open('sheet');
  await both('stacked: top sheet header', '#sheet .sn-cart-sheet__header');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(100);
  check('stacked: top closed, still locked', (await listeners()) === 1, await listeners());
  await both('stacked: lower drawer header', '#long .overlay-dialog__header');

  // every way out releases the lock
  const released = async (how) => {
    await page.waitForTimeout(150);
    const left = (await listeners()) + (await listeners('touchstart'));
    check(`released after ${how}`, left === 0, left);
    if (!cdp) return;
    const before = await scrollY();
    await swipe({ x: 200, y: 500 }, 0, -100);
    check(`page scrolls after ${how}`, (await scrollY()) > before, (await scrollY()) - before);
    await page.evaluate(() => scrollTo(0, 600));
  };
  await page.keyboard.press('Escape');
  await released('Esc');
  for (const mode of ['native command', 'fallback']) {
    if (mode === 'fallback') await context.addInitScript(() => { delete HTMLButtonElement.prototype.command; });
    await load();
    await page.evaluate(() => scrollTo(0, 0));
    await page.click('[commandfor="long"][command="show-modal"]');
    await page.waitForTimeout(150);
    check(`${mode}: locked`, (await listeners()) === 1, await listeners());
    await page.click('#long .overlay-dialog__close');
    await released(`${mode} close button`);
  }
  await load();
  await open('popup'); // drawers cover the whole 414px window, the popup sheet leaves backdrop above it
  await page.mouse.click(207, 20);
  await released('backdrop click');
  await load();
  await open('reload');
  await page.evaluate(() => { const s = document.getElementById('section'); s.innerHTML = s.innerHTML; });
  await released('section reload removes the open dialog');

  check('no page errors', errors.length === 0, errors.join('; '));
  console.log(`${engine}${cdp ? '' : ' (synthetic events only)'}: ${passes} PASS, ${failures} FAIL, base ${base}`);
  await browser.close();
  process.exit(failures ? 1 : 0);
})().catch((error) => {
  console.error(error.message);
  process.exit(2);
});
