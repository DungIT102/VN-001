// row-start.cjs: a horizontal row must not lose its first items (home-lifestyle Task.06). Static, no storefront.
// Run: node tools/qa/row-start.cjs [--root <theme dir under test>] [--base <theme dir to compare with>] [--only chromium,firefox,webkit]
// The CSS is read from the theme files (every {% stylesheet %} below) and the row script is assets/scroll-row.js.
//   N1 "old Safari" (every "safe center" turned into "center"): at the start no first item lies outside the frame
//   N2 at the end the last item is whole; positions equal those of --base without the emulation (short rows stay centred)
//   N3 with scroll-row.js: marks, arrows and mouse drag end where they do in --base; upgrading keeps the list size
//   A1 the first card link and the first tab keep the room of their focus ring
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
  'snippets/scroll-row.liquid', 'sections/collection-tabs.liquid', 'blocks/_collection-tab.liquid',
  'sections/featured-collections.liquid', 'sections/shop-the-image.liquid',
  'sections/product-recommendations.liquid', 'blocks/_product-videos.liquid',
];
// Values that css-variables.liquid prints from Theme settings
const SETTINGS = ':root{--stf-pd-mobile:16px;--stf-pd-tablet:24px;--stf-pd-desktop:32px;--stf-product-grid-gap:8px;--stf-card-image-aspect-ratio:3/4;--stf-page-width:1600px}';
const HARNESS = 'body{margin:0}.q{display:block;aspect-ratio:var(--stf-scroll-row-media-ratio);background:#ccc}.scroll-row__arrow,.scroll-row__arrow svg{flex:none}';

function cssOf(root) {
  const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
  const sheets = SHEETS.map((file) => {
    const found = read(file).match(/\{%-?\s*stylesheet\s*-?%\}([\s\S]*?)\{%-?\s*endstylesheet\s*-?%\}/);
    if (!found) throw new Error('no {% stylesheet %} in ' + path.join(root, file));
    return found[1];
  });
  return [read('assets/base.css'), ...sheets].join('\n');
}

const each = (count, make) => Array.from({ length: count }, (_, i) => make(i + 1)).join('');

function row(classes, count, dots) {
  const items = each(count, (i) => `<li class="scroll-row__item"><a class="q" href="#${i}">${i}</a></li>`);
  const arrow = (way) => `<button type="button" class="scroll-row__arrow scroll-row__arrow--${way}" data-row-${way} aria-label="${way}">${way[0]}</button>`;
  return `<scroll-row class="scroll-row scroll-row--over ${classes}"><div class="scroll-row__header"><div class="scroll-row__controls">${arrow('prev')}${arrow('next')}</div></div>`
    + `<ul class="scroll-row__list" role="list" data-row-list>${items}</ul>`
    + (dots ? '<div class="scroll-row__dots" role="group" aria-label="p" data-row-dots data-text-dot="[index]/[count]"></div>' : '')
    + '</scroll-row>';
}

const tabsOf = (count, tag) => each(count, tag);

// Each case is the markup of its Liquid file, reduced to what decides the layout of the row
const KINDS = {
  'collection-tabs row': (n) => `<div class="s-collection-tabs">${row('s-collection-tabs__row', n, true)}</div>`,
  'collection-tabs row bordered': (n) => `<div class="s-collection-tabs">${row('s-collection-tabs__row s-collection-tabs__row--bordered', n, true)}</div>`,
  'featured-collections': (n) => `<section class="featured-collections">${row('featured-collections__row', n)}</section>`,
  'featured-collections beside': (n) => `<section class="featured-collections featured-collections--beside"><div class="featured-collections__intro"><h2>Title</h2></div>${row('featured-collections__row', n)}</section>`,
  'shop-the-image row': (n) => `<div class="s-shop-the-image"><div class="s-shop-the-image__columns"><div class="s-shop-the-image__products">${row('s-shop-the-image__row', n)}</div></div></div>`,
  'recommendations row': (n) => `<section class="product-recommendations"><div class="product-recommendations__panel">${row('product-recommendations__grid', n)}</div></section>`,
  'collection-tabs tabs': (n) => `<div class="s-collection-tabs"><div class="s-collection-tabs__tabs" role="group" aria-label="t">${tabsOf(n, (i) => `<a class="b-collection-tab" href="#t${i}">New arrivals ${i}</a>`)}</div></div>`,
  'recommendations tabs': (n) => `<section class="product-recommendations"><div class="product-recommendations__tabs" role="tablist" aria-label="t">${tabsOf(n, (i) => `<button type="button" role="tab" class="product-recommendations__tab">Recently viewed ${i}</button>`)}</div></section>`,
  'video thumbs': (n) => `<div class="product-videos__dialog"><div class="overlay-dialog__body"><ul class="product-videos__thumbs" role="list">${tabsOf(n, (i) => `<li><button type="button" class="product-videos__thumb-button" aria-label="v${i}"><span style="display:block;width:3rem;height:3rem;background:#ccc"></span></button></li>`)}</ul></div></div>`,
};
const COUNTS = [1, 2, 3, 5, 6];
const WIDTHS = [320, 375, 414, 1440];
const DIRS = ['ltr', 'rtl'];
const SCROLLERS = '[data-row-list], .s-collection-tabs__tabs, .product-recommendations__tabs, .product-videos__thumbs';

const documentOf = (css, dir, body) => `<!doctype html><html dir="${dir}"><head><meta charset="utf-8"><style>${SETTINGS}${css}${HARNESS}</style></head><body>${body}</body></html>`;

const results = new Map(); // code -> {pass, fail, notes}
function check(code, ok, note) {
  const entry = results.get(code) || { pass: 0, fail: 0, notes: [] };
  results.set(code, entry);
  if (ok) entry.pass += 1;
  else {
    entry.fail += 1;
    entry.notes.push(note);
  }
}

// Runs in the page: positions of the first and last item at both ends of every scroller, relative to its box
function measure(selector) {
  return [...document.querySelectorAll('[data-case]')].map((root) => {
    const list = root.querySelector(selector);
    const rtl = getComputedStyle(list).direction === 'rtl';
    const read = (item) => {
      const box = list.getBoundingClientRect();
      const own = item.getBoundingClientRect();
      // lead: distance of the start edge of the item from the start edge of the frame; tail: the same at the other end
      return rtl
        ? { lead: box.right - own.right, tail: own.left - box.left }
        : { lead: own.left - box.left, tail: box.right - own.right };
    };
    const to = (left) => list.scrollTo({ left, behavior: 'instant' });
    list.style.scrollSnapType = 'none';
    to(rtl ? 1e6 : -1e6);
    const first = read(list.firstElementChild);
    const all = [...list.children].map((item) => read(item).lead);
    to(rtl ? -1e6 : 1e6);
    const last = read(list.lastElementChild);
    to(0);
    list.style.scrollSnapType = '';
    return {
      name: root.dataset.case,
      lead: first.lead,
      tail: last.tail,
      all,
      overflow: list.scrollWidth - list.clientWidth,
      beside: Boolean(root.querySelector('.featured-collections--beside')),
      inset: parseFloat(getComputedStyle(list).paddingInlineStart),
    };
  });
}

async function layout(browser, css, width, dir) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
  const body = Object.entries(KINDS)
    .flatMap(([kind, make]) => COUNTS.map((n) => `<div data-case="${kind} x${n}">${make(n)}</div>`))
    .join('');
  await page.setContent(documentOf(css, dir, body));
  const measured = await page.evaluate(measure, SCROLLERS);
  await page.close();
  return measured;
}

const near = (a, b) => Math.abs(a - b) <= 1;

async function layoutChecks(browser, engine, css) {
  for (const width of WIDTHS) {
    for (const dir of DIRS) {
      const old = await layout(browser, css.root.replace(/safe center/g, 'center'), width, dir);
      const now = await layout(browser, css.root, width, dir);
      const before = await layout(browser, css.base, width, dir);
      const where = (name) => `${engine} ${width} ${dir} ${name}`;
      old.forEach((c) => check('N1 old Safari: first item inside the frame', c.lead >= -1, `${where(c.name)} lead ${c.lead.toFixed(1)}`));
      now.forEach((c, i) => {
        const b = before[i];
        check('N1 first item inside the frame', c.lead >= -1, `${where(c.name)} lead ${c.lead.toFixed(1)}`);
        check('N2 last item whole at the end', c.tail >= -1, `${where(c.name)} tail ${c.tail.toFixed(1)}`);
        const moved = c.all.findIndex((lead, n) => !near(lead, b.all[n]));
        check('N2 same positions as base', moved < 0 && near(c.tail, b.tail), `${where(c.name)} item ${moved + 1}: ${c.all[moved]?.toFixed(1)} base ${b.all[moved]?.toFixed(1)}, tail ${c.tail.toFixed(1)}/${b.tail.toFixed(1)}`);
        if (c.beside && width >= 1200) check('N2 beside keeps the start', near(c.lead, c.inset), `${where(c.name)} lead ${c.lead.toFixed(1)} inset ${c.inset}`);
        // 4px = outline 2px + offset 2px of base.css; bordered rows have no inset (their ring lies inside the card)
        if (!c.name.includes('bordered')) check('A1 focus ring room before the first item', c.lead >= (c.name.includes('thumbs') || c.inset ? 3 : 0), `${where(c.name)} lead ${c.lead.toFixed(1)}`);
      });
    }
  }
}

const settle = (page) => page.waitForTimeout(250);

// What a visitor gets from one row with scroll-row.js: list size, marks, and where marks, arrows and a drag lead
async function behaviour(browser, css, script, { kind, count, width, dir }) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
  await page.setContent(documentOf(css, dir, KINDS[kind](count)));
  const list = page.locator('[data-row-list]');
  const size = () => list.evaluate((el) => `${el.clientWidth}x${el.clientHeight}`);
  const left = () => list.evaluate((el) => Math.round(el.scrollLeft));
  const sizeBefore = await size();
  await page.addScriptTag({ content: script, type: 'module' });
  await page.waitForFunction(() => customElements.get('scroll-row'));
  await settle(page);
  const out = { sizeBefore, sizeAfter: await size(), start: await left() };
  out.state = await page.evaluate(() => {
    const element = document.querySelector('scroll-row');
    const dots = [...element.querySelectorAll('.scroll-row__dot')];
    return {
      dots: dots.length,
      current: dots.findIndex((dot) => dot.hasAttribute('aria-current')),
      isStatic: element.hasAttribute('data-static'),
      prev: element.querySelector('[data-row-prev]').getAttribute('aria-disabled'),
      next: element.querySelector('[data-row-next]').getAttribute('aria-disabled'),
    };
  });
  // The stops counted from the layout itself, the way the visitor sees them
  out.stops = await list.evaluate((el) => {
    const rtl = getComputedStyle(el).direction === 'rtl';
    const box = el.getBoundingClientRect();
    const inset = parseFloat(getComputedStyle(el).paddingInlineStart);
    const max = el.scrollWidth - el.clientWidth;
    const edges = [...el.children].map((item) => {
      const own = item.getBoundingClientRect();
      const distance = rtl ? box.right - own.right - inset : own.left - box.left - inset;
      return Math.min(max, Math.max(0, distance));
    });
    return edges.filter((edge, i) => !i || edge - edges[i - 1] > 4).length;
  });
  out.marks = [];
  for (let i = out.state.dots - 1; i >= 0; i -= 1) {
    await page.locator('.scroll-row__dot').nth(i).click();
    await settle(page);
    out.marks.push(await left());
  }
  out.arrows = [];
  if (!out.state.isStatic) {
    await list.evaluate((el) => el.scrollTo({ left: 0, behavior: 'instant' }));
    await settle(page);
    for (const way of ['next', 'next', 'prev']) {
      // force: an arrow at its end is aria-disabled, which a click would otherwise wait on
      await page.locator(`[data-row-${way}]`).click({ force: true });
      await settle(page);
      out.arrows.push(await left());
    }
    await list.evaluate((el) => el.scrollTo({ left: 0, behavior: 'instant' }));
    await settle(page);
    const box = await list.boundingBox();
    const travel = (dir === 'rtl' ? 1 : -1) * box.width * 0.6;
    const x = box.x + box.width / 2 - travel / 2;
    await page.mouse.move(x, box.y + 40);
    await page.mouse.down();
    await page.mouse.move(x + travel, box.y + 40, { steps: 8 });
    await page.mouse.up();
    await page.waitForTimeout(600);
    out.drag = await left();
  }
  await page.close();
  return out;
}

async function behaviourChecks(browser, engine, css, scripts) {
  for (const kind of ['collection-tabs row', 'featured-collections']) {
    for (const count of COUNTS) {
      for (const width of [375, 1440]) {
        for (const dir of DIRS) {
          const where = `${engine} ${width} ${dir} ${kind} x${count}`;
          const target = { kind, count, width, dir };
          const now = await behaviour(browser, css.root, scripts.root, target);
          const before = await behaviour(browser, css.base, scripts.base, target);
          if (kind === 'collection-tabs row') {
            const expected = now.stops > 1 ? now.stops : 0;
            check('N3 one mark per stop, first current', now.state.dots === expected && (!expected || now.state.current === 0),
              `${where} dots ${now.state.dots} stops ${now.stops} current ${now.state.current}`);
          }
          check('N3 opens at the start', now.start === 0, `${where} scrollLeft ${now.start}`);
          const pick = (o) => JSON.stringify([o.state, o.marks, o.arrows, o.drag]);
          check('N3 marks, arrows, drag as base', pick(now) === pick(before), `${where} ${pick(now)} base ${pick(before)}`);
          if (!now.state.isStatic) {
            check('N3 arrows and drag move an overflowing row', now.arrows[0] !== 0 && now.drag !== 0, `${where} arrows ${now.arrows} drag ${now.drag}`);
          }
          check('P1 script keeps the list size', now.sizeBefore === now.sizeAfter, `${where} ${now.sizeBefore} -> ${now.sizeAfter}`);
        }
      }
    }
  }
}

(async () => {
  const pw = playwright();
  const css = { root: cssOf(ROOT), base: cssOf(BASE) };
  const scriptOf = (root) => fs.readFileSync(path.join(root, 'assets/scroll-row.js'), 'utf8');
  const scripts = { root: scriptOf(ROOT), base: scriptOf(BASE) };
  console.log(`root ${ROOT}\nbase ${BASE}`);
  for (const engine of ENGINES) {
    const browser = await pw[engine].launch();
    await layoutChecks(browser, engine, css);
    await behaviourChecks(browser, engine, css, scripts);
    await browser.close();
    console.log('done', engine);
  }
  let failed = 0;
  for (const [code, { pass, fail, notes }] of results) {
    failed += fail;
    console.log(`${fail ? 'FAIL' : 'PASS'} ${code}: ${pass} pass, ${fail} fail`);
    notes.slice(0, 4).forEach((note) => console.log('     ' + note));
    // every kind of row that failed, so one kind cannot hide behind another in the sample above
    const kinds = new Set(notes.map((note) => Object.keys(KINDS).find((kind) => note.includes(`${kind} x`))));
    if (notes.length) console.log('     failing: ' + [...kinds].join(', '));
  }
  process.exit(failed ? 1 : 0);
})().catch((error) => {
  console.error(error);
  process.exit(2);
});
