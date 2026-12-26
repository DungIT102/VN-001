// FIX-73: "Notify me" form, edge of the email field in its error state: contrast on every scheme, thickness, size. Nothing is submitted.
// node notify-form-error-border.cjs [now|old]   old = serve the stylesheet before FIX-73 (must FAIL)
// The error state is set through the DOM (aria-invalid, message text from the locale file), the scheme by swapping the class of the wrapper.
// Env: STORE_PASSWORD, QA_BASE, QA_NO_POPUP=1. QA_PATH overrides the page (needs a sold-out product). SHOTS=<dir> saves one image per scheme.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { openPreview, settle, safeGoto, STORE } = require('./preview.cjs');

const REPO = path.resolve(__dirname, '../..');
const FILE = 'snippets/notify-form.liquid';
const BEFORE_FIX = 'fa71b54d'; // pinned: HEAD holds the fix once it is committed
const PAGE = process.env.QA_PATH || '/products/qa-sold-out';
const SCHEMES = [1, 2, 3, 4];
const MIN_CONTRAST = 3;
const MIN_TEXT_CONTRAST = 4.5;
const ERROR_BORDER_PX = 2;
const isOld = process.argv[2] === 'old';
const browserName = process.argv[3] || 'chromium';

const stylesheetOf = (source) => source.match(/\{%-?\s*stylesheet\s*-?%\}([\s\S]*?)\{%-?\s*endstylesheet/)[1].replace(/\r\n/g, '\n').trim();
const cssNow = stylesheetOf(fs.readFileSync(path.join(REPO, FILE), 'utf8'));
const cssOld = stylesheetOf(spawnSync('git', ['show', BEFORE_FIX + ':' + FILE], { cwd: REPO, encoding: 'utf8' }).stdout);
const localeSource = fs.readFileSync(path.join(REPO, 'locales/en.default.json'), 'utf8').replace(/^\s*\/\*[\s\S]*?\*\//, '');
const message = JSON.parse(localeSource).products.notify.error_email;

const setScheme = (page, scheme) => page.evaluate((n) => {
  const wrapper = document.querySelector('.notify-form__input').closest('[class*="color-scheme-"]');
  wrapper.className = wrapper.className.replace(/color-scheme-[\w-]+/, 'color-scheme-' + n);
}, scheme);

const setError = (page, text) => page.evaluate((value) => {
  const input = document.querySelector('.notify-form__input');
  const error = document.querySelector('.notify-form__error');
  if (value) input.setAttribute('aria-invalid', 'true');
  else input.removeAttribute('aria-invalid');
  error.hidden = !value;
  error.textContent = value;
}, text);

const read = (page) => page.evaluate(() => {
  const input = document.querySelector('.notify-form__input');
  const error = document.querySelector('.notify-form__error');
  const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  // Paints the colors bottom to top, so alpha and any color syntax resolve to what the screen shows
  const flatten = (colors) => {
    canvas.fillStyle = '#fff';
    canvas.fillRect(0, 0, 1, 1);
    colors.forEach((color) => { canvas.fillStyle = color; canvas.fillRect(0, 0, 1, 1); });
    return [...canvas.getImageData(0, 0, 1, 1).data].slice(0, 3);
  };
  const luminance = (rgb) => {
    const [r, g, b] = rgb.map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a, b) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return Math.floor(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
  };
  const layers = [];
  let hasImage = false;
  for (let node = input.parentElement; node; node = node.parentElement) {
    const style = getComputedStyle(node);
    layers.unshift(style.backgroundColor);
    if (style.backgroundImage !== 'none') hasImage = true;
  }
  const style = getComputedStyle(input);
  const outside = flatten(layers);
  const inside = flatten([...layers, style.backgroundColor]);
  const edge = flatten([...layers, style.backgroundColor, style.borderTopColor]);
  const box = input.getBoundingClientRect();
  return {
    edge: edge.join(), outside: outside.join(), inside: inside.join(), hasImage,
    vsOutside: contrast(edge, outside),
    vsInside: contrast(edge, inside),
    borders: ['Top', 'Right', 'Bottom', 'Left'].map((side) => parseFloat(style['border' + side + 'Width'])),
    borderStyle: style.borderStyle,
    size: [box.width, box.height],
    message: error.textContent.trim(),
    messageHeight: error.getBoundingClientRect().height,
    messageContrast: contrast(flatten([...layers, getComputedStyle(error).color]), outside),
  };
});

(async () => {
  let failures = 0;
  const { browser, context, page } = await openPreview({ path: PAGE, browserName, viewport: { width: 1440, height: 900 }, noPopup: true });
  await context.route('**/*', (route) => (route.request().method() === 'POST' && /\/contact$/.test(new URL(route.request().url()).pathname) ? route.abort() : route.fallback()));
  let isServed = null; // null: the browser never asked through the route (WebKit)
  await context.route((url) => url.pathname.endsWith('/compiled_assets/styles.css'), async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace(/\r\n/g, '\n');
    isServed = body.includes(cssNow);
    await route.fulfill({ response, body: isOld ? body.replace(cssNow, () => cssOld) : body });
  });
  await safeGoto(page, STORE + PAGE, { waitUntil: 'load' });
  await page.locator('.notify-form__toggle').first().click();
  await page.locator('.notify-form__input').first().scrollIntoViewIfNeeded();
  if (isServed === false || (isServed === null && (isOld || browserName !== 'webkit'))) throw new Error('the page does not serve the stylesheet on disk yet, nothing measured');
  if (isServed === null) console.log('NOTE stylesheet not checked in WebKit: run chromium first');

  const seen = new Set();
  for (const scheme of SCHEMES) {
    await setScheme(page, scheme);
    await setError(page, '');
    await settle(page);
    const rest = await read(page);
    await setError(page, message);
    await settle(page);
    const error = await read(page);
    seen.add([error.outside, error.inside, error.edge].join('|'));
    const checks = {
      A1: error.vsOutside >= MIN_CONTRAST && error.vsInside >= MIN_CONTRAST && !error.hasImage,
      A2: error.borders.every((width) => width === ERROR_BORDER_PX) && error.borderStyle === 'solid' && error.borders[0] > rest.borders[0]
        && error.message === message && error.messageHeight > 0 && error.messageContrast >= MIN_TEXT_CONTRAST,
      N1: rest.size.every((value, i) => value === error.size[i]),
    };
    const ok = Object.values(checks).every(Boolean);
    if (!ok) failures += 1;
    console.log(ok ? 'PASS' : 'FAIL', isOld ? BEFORE_FIX : 'now', 'scheme-' + scheme, JSON.stringify({ checks, restBorder: rest.borders[0], restSize: rest.size, ...error }));
    if (process.env.SHOTS) await page.locator('.notify-form').first().screenshot({ path: path.join(process.env.SHOTS, `notify-${isOld ? 'old' : 'now'}-${scheme}.png`) });
  }
  // One identical result everywhere would mean the class swap did not reach the form
  if (seen.size < 2) { failures += 1; console.log('FAIL the scheme swap changed nothing'); }
  await browser.close();
  console.log('FAIL=' + failures);
  process.exitCode = failures ? 1 : 0;
})().catch((error) => { console.error(error.message); process.exit(2); });
