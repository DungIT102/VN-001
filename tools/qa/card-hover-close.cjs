// card-hover-close.cjs: the hover layer of the product card (size grid, icons, second image) closes when the mouse leaves,
// and stays open for keyboard focus (home-lifestyle Task.09: AC-T09-N1, A1).
// Static, no storefront. Run: node tools/qa/card-hover-close.cjs [--base <theme dir under test>] [--only chromium,firefox,webkit]
// CSS = assets/base.css + the {% stylesheet %} of the files in SHEETS; JS = the real product-card.js, overlay-dialog.js and
// cart-drawer.js of the same dir. Faked: card markup (mirrors product-card.liquid), cart add response, cart-drawer update module.
// INFO lines are reported, not judged. Exit 0 all PASS, 1 a FAIL, 2 not measured.
const fs = require('fs');
const path = require('path');

const argv = process.argv.slice(2);
const flag = (name, fallback) => {
  const at = argv.indexOf('--' + name);
  return at < 0 ? fallback : argv.splice(at, 2)[1];
};
const OWN = path.resolve(__dirname, '../..');
const ROOT = path.resolve(flag('base', OWN));
const ENGINES = flag('only', 'chromium,firefox,webkit').split(',');

function playwright() {
  try {
    return require('@playwright/test');
  } catch {
    return require(path.join(OWN, '../VN-003/tools/node_modules/@playwright/test'));
  }
}

const SHEETS = [
  'snippets/icon.liquid', 'snippets/product-card.liquid', 'snippets/product-card-sizes.liquid',
  'snippets/overlay-dialog.liquid',
];
const SCRIPTS = ['overlay-dialog.js', 'cart-drawer.js', 'product-card.js'];
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');

function css() {
  const sheets = SHEETS.map((file) => {
    const found = read(file).match(/\{%-?\s*stylesheet\s*-?%\}([\s\S]*?)\{%-?\s*endstylesheet\s*-?%\}/);
    if (!found) throw new Error('no {% stylesheet %} in ' + path.join(ROOT, file));
    return found[1];
  });
  return [read('assets/base.css'), ...sheets].join('\n');
}

const svg = (fill) => `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='375'><rect width='300' height='375' fill='${fill}'/></svg>`;
const image = (role, fill, extra = '') => `<img class="product-card__image product-card__image--${role}${extra}" src="${svg(fill)}" width="300" height="375" alt="">`;
const icon = '<span class="icon" aria-hidden="true"><svg viewBox="0 0 20 20"><path d="M4 10h12M10 4v12" stroke="currentColor"/></svg></span>';

function grid(id, color) {
  const size = (name, value) => `<button type="submit" class="product-card__size body-xs" name="id" value="${value}" aria-label="Add ${color} ${name}">${name}</button>`;
  return `<form class="product-card__sizes" id="grid-${id}-${color}" action="/cart/add" method="post" data-product-card-form data-color="${color}">`
    + `<fieldset class="product-card__sizes-set"><legend class="visually-hidden">Size</legend>${size('S', 1)}${size('M', 2)}${size('L', 3)}</fieldset></form>`;
}

function card(id) {
  const swatch = (n, color, checked) => `<input type="radio" class="product-card__swatch-input" id="sw-${id}-${n}" name="swatch-${id}" value="${color}" data-swatch-url="/products/${id}?variant=${n}"${checked ? ' checked' : ''}>`
    + `<label class="product-card__swatch" for="sw-${id}-${n}" style="--stf-product-card-swatch-color: 90 90 90"><span class="visually-hidden">${color}</span></label>`;
  return `<div class="product-card color-scheme-1" id="${id}" data-product-card>
    <div class="product-card__media">
      ${image('primary', '%23ccc')}${image('secondary', '%23888')}
      <template data-swatch-sizes="sw-${id}-1">${grid(id, 'grey')}</template>
      <template data-swatch-images="sw-${id}-2">${image('primary', '%23c99', ' product-card__image--swatch')}${image('secondary', '%23966', ' product-card__image--swatch')}</template>
      <template data-swatch-sizes="sw-${id}-2">${grid(id, 'red')}</template>
      <template data-swatch-sizes="sw-${id}-3">${grid(id, 'blue')}</template>
      <div class="product-card__icons">
        <a class="product-card__icon product-card__icon--quick-view color-scheme-1" href="/products/${id}" data-quick-view aria-label="Quick view ${id}">${icon}</a>
        <div class="product-card__action color-scheme-1">${grid(id, 'grey')}
          <div class="product-card__status" role="status" aria-live="polite" data-adding="Adding" data-added="Added" data-failed="Failed"></div>
        </div>
      </div>
    </div>
    <div class="product-card__info">
      <a class="product-card__title" href="/products/${id}"><span class="product-card__title-text">Product ${id}</span></a>
      <fieldset class="product-card__swatches product-card__swatches--bottom" data-product-card-swatches>
        <legend class="visually-hidden">Color</legend>${swatch(1, 'grey', true)}${swatch(2, 'red', false)}${swatch(3, 'blue', false)}
      </fieldset>
    </div>
  </div>`;
}

const html = () => `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${css()}
  .color-scheme-1{--stf-scheme-text:#1a1a1a;--stf-scheme-text-secondary:#555;--stf-scheme-bg:#fff;--stf-scheme-border:#ddd}
  :root{--stf-card-swatch-width:24px;--stf-card-swatch-height:24px;--stf-card-swatch-radius:50%}
  body{margin:0;background:#fff}.row{display:flex;gap:120px;padding:40px}.row>.product-card{width:300px}.product-card__media{height:375px}
  </style></head><body>
  <a href="#before" id="before">before</a>
  <div class="row">${card('a')}${card('b')}</div>
  <a href="#after" id="after">after</a>
  <cart-drawer data-after-add="drawer" data-update-src="/update.js">
    <dialog id="Cart" class="overlay-dialog overlay-dialog--drawer-end color-scheme-1" aria-label="Cart" data-overlay-dialog>
      <div class="overlay-dialog__panel"><button type="button" command="close" commandfor="Cart" id="close">Close</button>
      <div class="overlay-dialog__body" tabindex="0">Cart</div></div>
    </dialog>
  </cart-drawer>
  ${SCRIPTS.map((name) => `<script src="/${name}" defer></script>`).join('')}</body></html>`;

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

async function open(browser, options = {}) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', ...options });
  const held = [];
  await page.route('https://qa.local/**', (route) => {
    const name = new URL(route.request().url()).pathname.slice(1);
    const js = (body) => route.fulfill({ contentType: 'text/javascript; charset=utf-8', body });
    if (name === 'cart/add.js') return held.push(route);
    if (name === 'update.js') return js('export const attach = () => ({ refresh: async () => {}, announce() {}, commit() {} });');
    if (SCRIPTS.includes(name)) return js(read('assets/' + name));
    return route.fulfill({ contentType: 'text/html; charset=utf-8', body: html() });
  });
  page.on('pageerror', (error) => check('no page error', false, error.message.slice(0, 150)));
  await page.goto('https://qa.local/');
  await page.waitForFunction(() => window.productCardQuickAdd?.drawer());
  return { page, held };
}

// base.css gives every element a 0.01ms transition under reduced motion: wait for the values to land
const state = async (page, id) => {
  await page.waitForTimeout(100);
  return page.evaluate((cardId) => {
    const card = document.getElementById(cardId);
    // after a color pick the swatch image replaces the own one, which gets display: none
    const all = [...card.querySelectorAll('.product-card__media > .product-card__image--secondary')];
    const secondary = all.find((img) => getComputedStyle(img).display !== 'none') || all[0];
    return {
      icons: Number(getComputedStyle(card.querySelector('.product-card__icons')).opacity),
      second: getComputedStyle(secondary).display === 'none' ? 0 : Number(getComputedStyle(secondary).opacity),
      color: card.querySelector('.product-card__sizes').dataset.color,
    };
  }, id);
};
const isOpen = (s) => s.icons === 1 && s.second === 1;
const isClosed = (s) => s.icons === 0 && s.second === 0;
const show = (s) => `icons ${s.icons} second ${s.second} ${s.color}`;

async function centre(page, selector) {
  const box = await page.locator(selector).boundingBox();
  return [box.x + box.width / 2, box.y + box.height / 2];
}
const click = async (page, selector) => page.mouse.click(...(await centre(page, selector)));
const over = async (page, id) => page.mouse.move(...(await centre(page, `#${id} .product-card__media`)));
const away = (page) => page.mouse.move(1200, 860);
const focused = async (page) => {
  await page.waitForTimeout(100); // the icons of the focused card may still be fading in
  return page.evaluate(() => {
    const el = document.activeElement;
    let opacity = 1;
    for (let node = el; node; node = node.parentElement) opacity *= Number(getComputedStyle(node).opacity);
    // a radio is painted through its label
    return {
      name: el.getAttribute('aria-label') || el.id || el.getAttribute('class') || el.tagName,
      card: el.closest('[data-product-card]')?.id || '',
      visible: el.matches(':focus-visible'),
      seen: el.matches('.product-card__swatch-input') ? el.nextElementSibling.getClientRects().length > 0 : opacity > 0 && getComputedStyle(el).visibility === 'visible',
      label: `${el.tagName} ${el.getAttribute('aria-label') || el.id || el.getAttribute('class')}`,
    };
  });
};

async function mouseChecks(browser, engine) {
  const { page, held } = await open(browser);
  const expectClosed = async (where) => {
    await away(page);
    const a = await state(page, 'a');
    const { visible, label } = await focused(page);
    check('N1 mouse: card closes after ' + where + ' and leaving', isClosed(a), `${engine} ${show(a)}; focus ${label} focus-visible ${visible}`);
  };

  await over(page, 'a');
  check('N1 mouse: hover opens', isOpen(await state(page, 'a')), `${engine}`);
  await expectClosed('hover');

  await over(page, 'a');
  await click(page, '#a label[for="sw-a-2"]');
  await over(page, 'a');
  const picked = await state(page, 'a');
  check('N1 mouse: stays open over the card, grid of the new color', isOpen(picked) && picked.color === 'red', `${engine} ${show(picked)}`);
  await over(page, 'b');
  const [a, b] = [await state(page, 'a'), await state(page, 'b')];
  check('N1 mouse: on card B only B is open', isClosed(a) && isOpen(b), `${engine} A ${show(a)} B ${show(b)}`);
  await expectClosed('a color click');

  // status states keep the icons with the mouse away
  const size = '#a .product-card__size[value="2"]';
  const add = async () => {
    await over(page, 'a');
    await click(page, size);
    await page.waitForTimeout(100);
    await away(page);
  };
  const keeps = async (name) => {
    const s = await state(page, 'a');
    check('N1 mouse: icons stay while ' + name, s.icons === 1, `${engine} ${show(s)}`);
  };
  await page.evaluate(() => { document.querySelector('cart-drawer').dataset.afterAdd = 'none'; });
  await add();
  await keeps('loading');
  await held.shift().fulfill({ status: 422, contentType: 'application/json', body: '{"description":"Sold out"}' });
  await page.waitForSelector('#a .product-card__action[data-error]');
  await keeps('an error is shown');
  await add();
  await held.shift().fulfill({ contentType: 'application/json', body: '{"id":2}' });
  await page.waitForSelector('#a .product-card__action[data-success]');
  await keeps('the added message is shown');
  await over(page, 'a');
  await click(page, '#a label[for="sw-a-1"]'); // a color change clears the result
  await expectClosed('a result cleared by a color click');

  // size, drawer opens, drawer closed with the mouse
  await page.evaluate(() => { document.querySelector('cart-drawer').dataset.afterAdd = 'drawer'; });
  await add();
  await held.shift().fulfill({ contentType: 'application/json', body: '{"id":2}' });
  await page.waitForSelector('#Cart[open]');
  await click(page, '#close');
  await page.waitForTimeout(200);
  await expectClosed('size, drawer closed by mouse');

  // what quick-view.js does after a mouse open and a mouse close (same call, the module itself is not loaded)
  await over(page, 'a');
  await page.evaluate(() => {
    const link = document.querySelector('#a [data-quick-view]');
    document.addEventListener('click', (event) => {
      if (event.target.closest('#a [data-quick-view]') !== link) return;
      event.preventDefault();
      const dialog = document.getElementById('Cart');
      dialog.addEventListener('overlay:close', () => link.focus(event.detail > 0 ? { focusVisible: false } : undefined), { once: true });
      dialog.showModal();
    });
  });
  await click(page, '#a [data-quick-view]');
  await click(page, '#close');
  await page.waitForTimeout(200);
  await expectClosed('quick view (simulated) closed by mouse');

  // mouse press, then a key on the control that is still focused: does the engine turn the ring (and the card) back on?
  await over(page, 'a');
  await click(page, '#a label[for="sw-a-2"]');
  await away(page);
  await page.keyboard.press('ArrowLeft');
  const radio = await state(page, 'a');
  console.log(`INFO ${engine}: mouse on a color, leave, ArrowLeft -> icons ${radio.icons}, focus-visible ${(await focused(page)).visible}`);
  await page.close();
}

async function keyboardChecks(browser, engine) {
  const { page, held } = await open(browser);
  // the WebKit build, like Safari by default, does not Tab to links: give them a tabindex for the keyboard walk only
  // (on the mouse walk it would make a click focus the link, which the theme markup does not)
  await page.evaluate(() => document.querySelectorAll('a[href]').forEach((link) => link.setAttribute('tabindex', '0')));
  await away(page);
  await page.locator('#before').focus();
  const stops = [];
  for (let i = 0; i < 24; i += 1) {
    await page.keyboard.press('Tab');
    const at = await focused(page);
    if (at.label.includes('after')) break;
    if (!at.card) continue;
    stops.push(at);
    const s = await state(page, at.card);
    const other = await state(page, at.card === 'a' ? 'b' : 'a');
    check('A1 keyboard: card open on every stop inside it', isOpen(s), `${engine} ${at.label} ${show(s)}`);
    check('A1 keyboard: the other card closed', isClosed(other), `${engine} ${at.label} ${show(other)}`);
    check('A1 keyboard: focused control visible (2.4.7)', at.visible && at.seen, `${engine} ${at.label} focus-visible ${at.visible} seen ${at.seen}`);
  }
  const names = stops.map((stop) => stop.name).join(' | ');
  const reached = ['Quick view a', 'Add grey S', 'Add grey L', 'product-card__title', 'sw-a-1', 'Quick view b'];
  check('A1 keyboard: Tab reaches quick view, sizes, title link, colors', reached.every((name) => names.includes(name)), `${engine} ${names}`);
  const left = await state(page, 'a');
  const last = await state(page, 'b');
  check('A1 keyboard: closed after Tab leaves', isClosed(left) && isClosed(last), `${engine} A ${show(left)} B ${show(last)}`);

  await page.locator('#a .product-card__title').focus();
  await page.keyboard.press('Tab');
  await page.keyboard.press('ArrowRight');
  const s = await state(page, 'a');
  const at = await focused(page);
  check('A1 keyboard: color by arrow keeps the card open', isOpen(s) && s.color === 'red' && at.visible && at.name === 'sw-a-2', `${engine} ${show(s)} ${at.label} focus-visible ${at.visible}`);

  // Enter on a size, drawer closed with Esc: focus returns to the size with its ring
  await page.locator('#b [data-quick-view]').focus();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(100);
  await held.shift().fulfill({ contentType: 'application/json', body: '{"id":1}' });
  await page.waitForSelector('#Cart[open]');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  const back = await focused(page);
  const open_ = await state(page, 'b');
  check('A1 keyboard: after Esc on the drawer the focused size is visible', back.visible && back.seen && isOpen(open_), `${engine} ${back.label} focus-visible ${back.visible} ${show(open_)}`);
  await page.close();
}

// every arrow, several in a row, then the mouse: the ring repair (blur + focus) runs only for arrow picks that lost it
async function arrowChecks(browser, engine) {
  const { page } = await open(browser, { viewport: { width: 1280, height: 420 } });
  await away(page);
  await page.evaluate(() => {
    document.body.style.paddingBottom = '2000px';
    window.log = { change: 0, blur: 0 };
    const blur = HTMLElement.prototype.blur;
    HTMLElement.prototype.blur = function () { window.log.blur += 1; blur.call(this); };
    document.addEventListener('change', () => { window.log.change += 1; });
    document.querySelector('#a .product-card__title').focus();
  });
  await page.keyboard.press('Tab');
  const top = await page.evaluate(() => scrollY);
  const colors = ['grey', 'red', 'blue'];
  // no press past the first or last swatch: WebKit does not wrap a radio group there, the arrow scrolls the page
  const keys = ['ArrowRight', 'ArrowRight', 'ArrowLeft', 'ArrowLeft', 'ArrowDown', 'ArrowDown', 'ArrowUp', 'ArrowUp'];
  let index = 0;
  for (const key of keys) {
    index = (index + (key === 'ArrowRight' || key === 'ArrowDown' ? 1 : 2)) % 3;
    await page.keyboard.press(key);
    const s = await state(page, 'a');
    const at = await focused(page);
    const checked = await page.evaluate(() => document.querySelector('#a .product-card__swatch-input:checked').id);
    check('A1 arrows: card open, new color, ring on the next swatch', isOpen(s) && s.color === colors[index] && at.visible && at.name === `sw-a-${index + 1}` && checked === at.name,
      `${engine} ${key} ${show(s)} ${at.label} checked ${checked} focus-visible ${at.visible}`);
  }
  // no delay between presses, as with a held key
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  const burst = await focused(page);
  check('A1 arrows: a fast run keeps the order', burst.name === 'sw-a-3' && burst.visible, `${engine} ${burst.label}`);
  const log = await page.evaluate(() => ({ ...window.log, top: scrollY }));
  check('A1 arrows: one change per press', log.change === keys.length + 2, `${engine} ${log.change}/${keys.length + 2}`);
  check('A1 arrows: page not scrolled', log.top === top, `${engine} ${top} -> ${log.top}`);
  console.log(`INFO ${engine}: ring repairs over ${keys.length + 2} arrow presses: ${log.blur}`);
  if (engine !== 'webkit') check('N1 arrows: no blur outside WebKit', log.blur === 0, `${engine} ${log.blur}`);

  // right after the keyboard: mouse picks on the card that has focus and on the other one
  await page.evaluate(() => { window.log.blur = 0; });
  for (const selector of ['#a label[for="sw-a-1"]', '#a label[for="sw-a-3"]', '#b label[for="sw-b-2"]']) await click(page, selector);
  await away(page);
  const [blurs, a, b] = [await page.evaluate(() => window.log.blur), await state(page, 'a'), await state(page, 'b')];
  check('N1 arrows: mouse picks after keys never blur', blurs === 0, `${engine} ${blurs}`);
  check('N1 arrows: cards close after mouse picks that follow keys', isClosed(a) && isClosed(b), `${engine} A ${show(a)} B ${show(b)}`);
  await page.close();
}

async function touchChecks(browser, engine) {
  const { page } = await open(browser, { hasTouch: true, ...(engine === 'firefox' ? {} : { isMobile: true }) });
  if (!(await page.evaluate(() => matchMedia('(hover: none)').matches))) {
    console.log(`SKIP ${engine}: the emulation does not report hover: none`);
  } else {
    const s = await state(page, 'a');
    check('A1 hover: none: icons shown, no second image', s.icons === 1 && s.second === 0, `${engine} ${show(s)}`);
  }
  await page.close();
}

(async () => {
  console.log('under test: ' + ROOT);
  const { chromium, firefox, webkit } = playwright();
  const types = { chromium, firefox, webkit };
  let measured = 0;
  for (const engine of ENGINES) {
    let browser;
    try {
      browser = await types[engine].launch();
      await mouseChecks(browser, engine);
      await keyboardChecks(browser, engine);
      await arrowChecks(browser, engine);
      await touchChecks(browser, engine);
      measured += 1;
    } catch (error) {
      console.log(`NOT MEASURED ${engine}: ${error.message.split('\n')[0]}`);
    } finally {
      await browser?.close();
    }
  }
  let failed = 0;
  for (const [code, { pass, fail, notes }] of results) {
    console.log(`${fail ? 'FAIL' : 'PASS'} ${code} (${pass}/${pass + fail})`);
    notes.slice(0, 6).forEach((note) => console.log('     ' + note));
    failed += fail;
  }
  console.log(`engines measured ${measured}/${ENGINES.length}, FAIL=${failed}`);
  process.exit(failed ? 1 : measured === ENGINES.length ? 0 : 2);
})();
