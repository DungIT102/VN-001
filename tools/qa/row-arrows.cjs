// row-arrows.cjs: arrow buttons of scroll-row and the position marks of the slideshow on phones (home-lifestyle Task.08).
// Static, no storefront. Run: node tools/qa/row-arrows.cjs [--root <theme dir under test>] [--base <older theme dir>] [--only chromium,firefox,webkit]
// CSS = assets/base.css and the {% stylesheet %} of the files in SHEETS; colour schemes from config/settings_data.json.
// Colours are read from screenshot pixels (the icon is replaced by a solid square so its colour can be sampled).
//   N1 arrow: disc = 14 % text in the scheme background; hover swaps; aria-disabled = 40 % of both, hover changes nothing
//   N2 slideshow below 48em: no disc behind the marks, idle marks solid white, pause keeps its disc; from 48em same pixels and computed style as --base
//   A1 icon on disc >= 3:1 (rest, hover), focus ring >= 3:1 in all three states, edge of a mark on a white photo >= 3:1, forced colors as --base
//   P1 same boxes as --base; colour transition by token, none with reduced motion
// --base defaults to the VN-003 folder next to this theme. Exit 0 all PASS, 1 a FAIL, 2 not measured.
const fs = require('fs');
const path = require('path');

const argv = process.argv.slice(2);
const flag = (name, fallback) => {
  const at = argv.indexOf('--' + name);
  return at < 0 ? fallback : argv.splice(at, 2)[1];
};
const OWN = path.resolve(__dirname, '../..');
const ROOT = path.resolve(flag('root', OWN));
const BASE = path.resolve(flag('base', path.join(OWN, '../VN-003')));
const ENGINES = flag('only', 'chromium,firefox,webkit').split(',');

function playwright() {
  try {
    return require('@playwright/test');
  } catch {
    return require(path.join(OWN, '../VN-003/tools/node_modules/@playwright/test'));
  }
}

const SHEETS = [
  'snippets/scroll-row.liquid', 'snippets/carousel.liquid', 'sections/slideshow.liquid',
  'snippets/slide-frame.liquid', 'blocks/_slide-video.liquid',
];
const SCHEME_IDS = ['scheme-1', 'scheme-2', 'scheme-3', 'scheme-4'];
const SETTINGS = ':root{--stf-pd-mobile:16px;--stf-pd-tablet:24px;--stf-pd-desktop:32px;--stf-page-width:1600px}';

function cssOf(root) {
  const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
  const sheets = SHEETS.map((file) => {
    const found = read(file).match(/\{%-?\s*stylesheet\s*-?%\}([\s\S]*?)\{%-?\s*endstylesheet\s*-?%\}/);
    if (!found) throw new Error('no {% stylesheet %} in ' + path.join(root, file));
    return found[1];
  });
  return [read('assets/base.css'), ...sheets].join('\n');
}

function schemeCss() {
  const raw = fs.readFileSync(path.join(OWN, 'config/settings_data.json'), 'utf8').replace(/^\s*\/\*[\s\S]*?\*\//, '');
  const data = JSON.parse(raw);
  const current = typeof data.current === 'string' ? data.presets[data.current] : data.current;
  return SCHEME_IDS.map((id) => {
    const s = current.color_schemes[id].settings;
    return `.color-${id}{--stf-scheme-text:${s.text};--stf-scheme-text-secondary:${s.text_secondary};--stf-scheme-bg:${s.background};--stf-scheme-border:${s.border}}`;
  }).join('');
}

const square = '<svg class="icon" viewBox="0 0 16 16" aria-hidden="true" style="width:16px;height:16px;fill:currentColor;stroke:none"><rect width="16" height="16"/></svg>';
const each = (count, make) => Array.from({ length: count }, (_, i) => make(i + 1)).join('');

function row(id, over, disabled) {
  const arrow = (way) => `<button type="button" class="scroll-row__arrow scroll-row__arrow--${way}" data-row-${way} aria-label="${way}" aria-disabled="${disabled === way}">${square}</button>`;
  const items = each(6, (i) => `<li class="scroll-row__item"><a class="q" href="#${i}">${i}</a></li>`);
  return `<scroll-row id="${id}" class="scroll-row${over ? ' scroll-row--over' : ''}" style="--stf-scroll-row-item:40%;--stf-scroll-row-media-ratio:3/4">`
    + `<div class="scroll-row__header">${over ? '' : '<h2 class="scroll-row__heading">Looks</h2>'}<div class="scroll-row__controls">${arrow('prev')}${arrow('next')}</div></div>`
    + `<ul class="scroll-row__list" role="list">${items}</ul></scroll-row>`;
}

// prev is at the start of the row (aria-disabled), next can be pressed
const rowsBody = () => `<div class="pad">${row('head', false, 'prev')}${row('over', true, 'prev')}</div>`;

// The slideshow as carousel.liquid prints it; state: 'full' = paused (full bar), 'empty' = progress at 0 (dim track only)
function slideshowBody({ position, autoplay, video, state }) {
  const dots = each(4, (i) => `<button type="button" class="carousel__dot" aria-label="${i}" aria-current="${i === 1}"></button>`);
  const pause = autoplay ? `<button type="button" class="carousel__button carousel__pause" aria-label="pause">${square}${square}</button>` : '';
  const toggle = video ? `<button type="button" class="slide__video-toggle" aria-label="video">${square}${square}</button>` : '';
  const slide = (i) => `<div class="shopify-block"><div class="carousel__slide slide" role="group" aria-roledescription="slide"><div class="slide__media" style="position:absolute;inset:0;background:#fff">${i === 1 ? toggle : ''}</div></div></div>`;
  return `<div class="slideshow slideshow--small"><carousel-slider class="carousel carousel--hero carousel--controls-${position} carousel--controls-minimal" aria-roledescription="carousel"${autoplay ? ' data-autoplay data-progress' : ''}${autoplay && state === 'full' ? ' data-paused' : ''} style="--stf-carousel-interval:5000ms">`
    + `<div class="carousel__controls"><button type="button" class="carousel__button carousel__prev" aria-label="prev">${square}</button><div class="carousel__dots">${dots}</div>${pause}<button type="button" class="carousel__button carousel__next" aria-label="next">${square}</button></div>`
    + `<div class="carousel__track">${each(4, slide)}</div></carousel-slider></div>`;
}

const HARNESS = 'body{margin:0}.pad{padding:24px 20px;min-height:100vh}.q{display:block;aspect-ratio:var(--stf-scroll-row-media-ratio);background:#fff}';
const documentOf = (css, scheme, body) => `<!doctype html><html><head><meta charset="utf-8"><style>${SETTINGS}${css}${schemeCss()}${HARNESS}</style></head>`
  + `<body class="color-${scheme}" style="background:var(--stf-scheme-bg);color:var(--stf-scheme-text)">${body}`
  + '<script>for(const n of ["scroll-row","carousel-slider"])customElements.define(n,class extends HTMLElement{})</script></body></html>';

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
const lows = new Map(); // label -> lowest ratio
const low = (label, value) => lows.set(label, Math.min(value, lows.get(label) ?? Infinity));

const lum = ([r, g, b]) => [r, g, b]
  .map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
  .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const mix = (a, b, part) => a.map((v, i) => v * part + b[i] * (1 - part));
const same = (a, b, slack = 3) => a.every((v, i) => Math.abs(v - b[i]) <= slack);
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

async function open(browser, css, scheme, body, options) {
  const page = await browser.newPage({ viewport: { width: options.width, height: 800 }, reducedMotion: 'reduce', ...options.context });
  await page.setContent(documentOf(css, scheme, body));
  return page;
}

// Colours of the screenshot at the given CSS pixel points of the page
async function pixels(page, points) {
  const shot = (await page.screenshot()).toString('base64');
  return page.evaluate(async ({ shot, points }) => {
    const image = new Image();
    image.src = 'data:image/png;base64,' + shot;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    context.drawImage(image, 0, 0);
    const scale = image.width / innerWidth;
    return points.map(([x, y]) => [...context.getImageData(Math.floor(x * scale), Math.floor(y * scale), 1, 1).data].slice(0, 3));
  }, { shot, points });
}

// icon, disc, gap between disc and ring, ring, outside the ring
async function arrowColours(page, selector) {
  // base.css gives every element a 0.01ms transition under reduced motion, so inherited colours arrive a few frames late
  await page.waitForTimeout(60);
  const box = await page.locator(selector).boundingBox();
  const y = box.y + box.height / 2;
  const [icon, disc, gap, ring, outside] = await pixels(page, [
    [box.x + box.width / 2, y], [box.x + 5, y], [box.x - 1, y], [box.x - 3, y], [box.x - 5.5, y],
  ]);
  return { icon, disc, gap, ring, outside };
}

async function arrowChecks(browser, engine, css, width, scheme) {
  const page = await open(browser, css, scheme, rowsBody(), { width, context: { deviceScaleFactor: 2 } });
  const tokens = await page.evaluate(() => {
    const style = getComputedStyle(document.body);
    return [style.color, style.backgroundColor].map((c) => c.match(/[\d.]+/g).slice(0, 3).map(Number));
  });
  const [text, bg] = tokens;
  const disc = mix(text, bg, 0.14);
  for (const kind of ['head', 'over']) {
    const where = `${engine} ${width} ${scheme} ${kind}`;
    const prev = `#${kind} [data-row-prev]`;
    const next = `#${kind} [data-row-next]`;
    const state = async (selector, hover) => {
      await page.mouse.move(0, 790);
      const box = await page.locator(selector).boundingBox();
      if (hover) await page.mouse.move(box.x + box.width / 2 + 9, box.y + box.height / 2 + 9);
      return arrowColours(page, selector);
    };
    const rest = await state(next, false);
    const hover = await state(next, true);
    const off = await state(prev, false);
    const offHover = await state(prev, true);
    low(`${scheme} icon/disc rest`, ratio(rest.icon, rest.disc));
    low(`${scheme} icon/disc hover`, ratio(hover.icon, hover.disc));
    low(`${scheme} icon/disc aria-disabled (exempt, info)`, ratio(off.icon, off.disc));
    check('N1 rest: disc 14 % text, icon text', same(rest.disc, disc) && same(rest.icon, text), `${where} disc ${hex(rest.disc)} want ${hex(disc)} icon ${hex(rest.icon)}`);
    check('N1 hover: disc text, icon background', same(hover.disc, text) && same(hover.icon, bg), `${where} disc ${hex(hover.disc)} icon ${hex(hover.icon)}`);
    // The 'over' arrow lies on the white photo of the card, the header one on the page
    const behind = kind === 'over' ? [255, 255, 255] : bg;
    const faded = mix(disc, behind, 0.4);
    check('N1 aria-disabled: disc and icon at 40 %', same(off.disc, faded, 4) && same(off.icon, mix(text, bg, 0.4), 4), `${where} disc ${hex(off.disc)} want ${hex(faded)} icon ${hex(off.icon)} want ${hex(mix(text, bg, 0.4))}`);
    check('N1 aria-disabled: hover changes nothing', same(off.disc, offHover.disc, 0) && same(off.icon, offHover.icon, 0), `${where} ${hex(offHover.disc)} ${hex(offHover.icon)}`);
    check('A1 icon on disc >= 3:1 rest and hover', ratio(rest.icon, rest.disc) >= 3 && ratio(hover.icon, hover.disc) >= 3, `${where} ${ratio(rest.icon, rest.disc).toFixed(2)} ${ratio(hover.icon, hover.disc).toFixed(2)}`);
    for (const [name, selector, hovered] of [['rest', next, false], ['hover', next, true], ['aria-disabled', prev, false]]) {
      await page.keyboard.press('Shift');
      await page.locator(selector).focus();
      const seen = await state(selector, hovered);
      const visible = await page.locator(selector).evaluate((el) => el.matches(':focus-visible'));
      const worst = Math.min(ratio(seen.ring, seen.gap), ratio(seen.ring, seen.outside));
      low(`${scheme} focus ring ${name}`, worst);
      check('A1 focus ring >= 3:1 in all states', visible && worst >= 3, `${where} ${name} visible ${visible} ring ${hex(seen.ring)} gap ${hex(seen.gap)} outside ${hex(seen.outside)} ${worst.toFixed(2)}`);
      await page.locator(selector).evaluate((el) => el.blur());
    }
  }
  await page.close();
}

async function transitionChecks(browser, engine, css) {
  for (const motion of ['no-preference', 'reduce']) {
    const page = await open(browser, css, 'scheme-1', rowsBody(), { width: 1440, context: { reducedMotion: motion } });
    const seen = await page.locator('#head [data-row-next]').evaluate((el) => {
      const style = getComputedStyle(el);
      return { property: style.transitionProperty, duration: style.transitionDuration };
    });
    const longest = Math.max(...seen.duration.split(',').map(parseFloat));
    const ok = motion === 'reduce'
      ? longest <= 0.001
      : seen.property === 'color, background-color' && longest === 0.3;
    check('P1 colour transition 0.3s, off with reduced motion', ok, `${engine} ${motion} ${seen.property} ${seen.duration}`);
    await page.close();
  }
}

// Boxes of everything that has a size in the row or slideshow
const boxes = (page) => page.evaluate(() => [...document.querySelectorAll('scroll-row *, .slideshow *')]
  .filter((el) => !el.closest('svg') || el.tagName === 'svg')
  .map((el) => {
    const r = el.getBoundingClientRect();
    return `${el.tagName}.${el.getAttribute('class')} ${r.x.toFixed(2)} ${r.y.toFixed(2)} ${r.width.toFixed(2)} ${r.height.toFixed(2)}`;
  }));

const computed = (page) => page.evaluate(() => [...document.querySelectorAll('.carousel__controls, .carousel__controls *, .slide__video-toggle')]
  .flatMap((el) => [null, '::before', '::after'].map((pseudo) => {
    const style = getComputedStyle(el, pseudo);
    return `${el.getAttribute('class')}${pseudo || ''} ` + Array.from(style).sort().map((name) => `${name}:${style.getPropertyValue(name)}`).join(';');
  })));

async function both(browser, css, body, options) {
  const out = [];
  for (const sheet of [css.root, css.base]) {
    const page = await open(browser, sheet, 'scheme-2', body, options);
    await page.mouse.move(0, 790);
    out.push({ page, boxes: await boxes(page), shot: await page.screenshot({ animations: 'disabled' }) });
  }
  return out;
}

const SLIDESHOWS = [];
for (const position of ['end', 'bottom']) {
  for (const autoplay of [true, false]) {
    for (const video of [true, false]) SLIDESHOWS.push({ position, autoplay, video, state: 'full' });
  }
}
const nameOf = (s) => `${s.position}${s.autoplay ? ' autoplay' : ''}${s.video ? ' video' : ''}`;

async function sizeChecks(browser, engine, css, width) {
  const [now, old] = await both(browser, css, rowsBody(), { width });
  check('P1 rows: same boxes as base', JSON.stringify(now.boxes) === JSON.stringify(old.boxes), `${engine} ${width}`);
  await now.page.close();
  await old.page.close();
  for (const setup of SLIDESHOWS) {
    const [a, b] = await both(browser, css, slideshowBody(setup), { width });
    const where = `${engine} ${width} ${nameOf(setup)}`;
    check('P1 slideshow: same boxes as base', JSON.stringify(a.boxes) === JSON.stringify(b.boxes), where);
    if (width >= 768) {
      const [x, y] = [await computed(a.page), await computed(b.page)];
      const at = x.findIndex((value, i) => value !== y[i]);
      check('N2 from 48em: computed style as base', x.length > 0 && x.length === y.length && at < 0, `${where} ${at >= 0 ? x[at].split(' ')[0] : x.length}`);
      check('N2 from 48em: same pixels as base', a.shot.equals(b.shot), where);
    }
    await a.page.close();
    await b.page.close();
  }
}

// Some engines only match the media query and keep the author colours: there is nothing to compare there
async function forcesColours(browser) {
  const page = await browser.newPage({ forcedColors: 'active' });
  await page.setContent('<div style="background:rgb(255,0,0);color:rgb(0,255,0)">x</div>');
  const forced = await page.locator('div').evaluate((el) => getComputedStyle(el).color !== 'rgb(0, 255, 0)');
  await page.close();
  return forced;
}

async function forcedChecks(browser, engine, css, width) {
  if (!(await forcesColours(browser))) {
    console.log(`SKIP forced colors in ${engine} ${width}: the emulation does not replace author colours`);
    return;
  }
  const options = { width, context: { forcedColors: 'active' } };
  const cases = [['rows', rowsBody()], ...SLIDESHOWS.map((s) => [nameOf(s), slideshowBody(s)])];
  for (const [name, body] of cases) {
    const [a, b] = await both(browser, css, body, options);
    check('A1 forced colors: same pixels as base', a.shot.equals(b.shot), `${engine} ${width} ${name}`);
    await a.page.close();
    await b.page.close();
  }
}

// On a white photo: centre of each mark and the darkest pixel 2 to 4px across the mark's axis
async function markColours(page, position) {
  const centres = await page.evaluate(() => {
    const travel = parseFloat(getComputedStyle(document.querySelector('.carousel__dots')).paddingInlineEnd)
      || parseFloat(getComputedStyle(document.querySelector('.carousel__dots')).paddingBlockEnd) || 0;
    return { travel, dots: [...document.querySelectorAll('.carousel__dot')].map((dot) => {
      const r = dot.getBoundingClientRect();
      return [r.x + r.width / 2, r.y + r.height / 2];
    }) };
  });
  const column = position === 'end';
  const marks = centres.dots.map(([x, y], i) => {
    const along = i ? 0 : centres.travel / 2;
    return column ? [x, y + along] : [x + along, y];
  });
  const offsets = [2, 2.5, 3, 3.5, 4].flatMap((d) => [d, -d]);
  const points = marks.flatMap(([x, y]) => [[x, y], ...offsets.map((d) => (column ? [x + d, y] : [x, y + d]))]);
  const seen = await pixels(page, points);
  return marks.map((_, i) => {
    const [centre, ...around] = seen.slice(i * (offsets.length + 1), (i + 1) * (offsets.length + 1));
    return { centre, edge: around.reduce((dark, c) => (lum(c) < lum(dark) ? c : dark)) };
  });
}

async function markChecks(browser, engine, css) {
  for (const setup of SLIDESHOWS) {
    for (const state of setup.autoplay ? ['full', 'empty'] : ['full']) {
      for (const scale of [1, 2, 3]) {
        const page = await open(browser, css, 'scheme-2', slideshowBody({ ...setup, state }), { width: 414, context: { deviceScaleFactor: scale } });
        const where = `${engine} 414 ${nameOf(setup)} ${state} dpr${scale}`;
        const style = await page.evaluate(() => ({
          disc: getComputedStyle(document.querySelector('.carousel__dots')).backgroundColor,
          idle: getComputedStyle(document.querySelectorAll('.carousel__dot')[1], '::before').backgroundColor,
          pause: document.querySelector('.carousel__pause') && getComputedStyle(document.querySelector('.carousel__pause')).backgroundColor,
        }));
        check('N2 no disc behind the marks', style.disc === 'rgba(0, 0, 0, 0)', `${where} ${style.disc}`);
        check('N2 idle marks solid white', style.idle === 'rgb(255, 255, 255)', `${where} ${style.idle}`);
        if (setup.autoplay) check('N2 pause keeps its disc', /0\.5\)$/.test(style.pause), `${where} ${style.pause}`);
        const marks = await markColours(page, setup.position);
        marks.forEach(({ centre, edge }, i) => {
          // the dim track of the current mark is not the solid mark of the criterion: track against the photo, reported, not judged
          if (!i && state === 'empty') {
            low(`white photo current mark at progress 0, track against photo dpr${scale} (info)`, ratio(centre, [255, 255, 255]));
            return;
          }
          const value = ratio(centre, edge);
          low(`white photo ${i ? 'idle mark' : 'current mark, full bar'} edge dpr${scale}`, value);
          check('A1 mark edge on white photo >= 3:1', value >= 3, `${where} mark ${i + 1} ${hex(centre)} edge ${hex(edge)} ${value.toFixed(2)}`);
        });
        await page.close();
      }
    }
  }
}

module.exports = { cssOf, open, slideshowBody, markColours, ratio, hex, computed, playwright, ROOT, BASE };

if (require.main === module) (async () => {
  const pw = playwright();
  const css = { root: cssOf(ROOT), base: cssOf(BASE) };
  console.log(`root ${ROOT}\nbase ${BASE}`);
  for (const engine of ENGINES) {
    const browser = await pw[engine].launch();
    for (const width of [414, 1440]) {
      for (const scheme of SCHEME_IDS) await arrowChecks(browser, engine, css.root, width, scheme);
      await sizeChecks(browser, engine, css, width);
      await forcedChecks(browser, engine, css, width);
    }
    await transitionChecks(browser, engine, css.root);
    await markChecks(browser, engine, css.root);
    await browser.close();
    console.log('done', engine);
  }
  console.log('lowest ratios:');
  for (const [label, value] of lows) console.log(`  ${label}: ${value.toFixed(2)}`);
  let failed = 0;
  for (const [code, { pass, fail, notes }] of results) {
    failed += fail;
    console.log(`${fail ? 'FAIL' : 'PASS'} ${code}: ${pass} pass, ${fail} fail`);
    notes.slice(0, 4).forEach((note) => console.log('     ' + note));
  }
  process.exit(failed ? 1 : 0);
})().catch((error) => {
  console.error(error);
  process.exit(2);
});
