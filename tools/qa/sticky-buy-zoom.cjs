/* FIX-56 + FIX-63 on the REAL product page: height of the sticky buy bar with enlarged text, and contrast of the notify form errors.
   STORE_PASSWORD=... QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 QA_BASE=http://127.0.0.1:9239 node tools/qa/sticky-buy-zoom.cjs <bar|errors|bar,errors> [chromium|firefox|webkit]
   bar: 375 and 320 px, root font size 100 % and 200 %; bar height <= --stf-sticky-buy-space, nothing cut or outside the screen, options >= 24 px.
        Cases marked (label) or (price) change the text in the page: no test product has them. SHOTS=<dir> saves pictures.
   errors: text contrast of .notify-form__error / __failure on every color scheme, computed from the painted colors. Exit 0 pass, 1 fail. */
const { openPreview, settle } = require('./preview.cjs');
const parts = (process.argv[2] || 'bar,errors').split(',');
const browserName = process.argv[3] || 'chromium';
const LONG = 'Nicht mehr verfügbar';
const CASES = [
  { name: 'in stock, two options', path: '/products/qa-ten-sizes' },
  { name: 'three options', path: '/products/qa-three-options' },
  { name: 'one option, compare price', path: '/products/qa-stock-states', pick: 'S' },
  { name: 'no option', path: '/products/qa-one-image' },
  { name: 'no option, compare price (price)', path: '/products/qa-one-image', compare: true },
  { name: 'sold out', path: '/products/qa-sold-out' },
  { name: 'sold out, long label (label)', path: '/products/qa-sold-out', disabled: true, label: LONG },
  { name: 'sold out, long capitals (label)', path: '/products/qa-sold-out', disabled: true, label: LONG.toUpperCase() }
];
let failed = 0;
const check = (name, ok, detail) => { if (!ok) failed += 1; console.log(ok ? 'PASS' : 'FAIL', `[${browserName}]`, name, JSON.stringify(detail)); };

const measure = () => {
  const bar = document.querySelector('.sticky-buy__bar');
  const host = document.querySelector('.sticky-buy');
  const probe = document.createElement('div');
  probe.style.cssText = 'position:absolute;visibility:hidden;width:1px;height:var(--stf-sticky-buy-space)';
  document.body.append(probe);
  const room = probe.getBoundingClientRect().height;
  probe.remove();
  const button = bar.querySelector('.sticky-buy__button');
  const label = bar.querySelector('.sticky-buy__label');
  const options = bar.querySelector('.sticky-buy__options');
  const range = document.createRange();
  range.selectNodeContents(label);
  const text = range.getBoundingClientRect();
  const b = button.getBoundingClientRect();
  const o = options?.getBoundingClientRect();
  const round = (n) => Math.round(n * 10) / 10;
  return {
    height: round(host.getBoundingClientRect().height), room: round(room), button: [round(b.width), round(b.height)], options: o ? [round(o.width), round(o.height)] : null,
    // On narrow screens the button is an icon and the label is visually hidden (1 px box): nothing to cut
    textInside: label.getBoundingClientRect().width <= 1.5 || text.left >= b.left - 0.5 && text.right <= b.right + 0.5 && text.top >= b.top - 0.5 && text.bottom <= b.bottom + 0.5,
    onScreen: b.right <= innerWidth + 0.5 && b.left >= 0 && b.bottom <= innerHeight + 0.5, sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    text: label.textContent.trim(), font: getComputedStyle(label).fontFamily.split(',')[0]
  };
};

async function bar() {
  for (const width of [375, 320]) {
    for (const c of CASES) {
      const { browser, page, status } = await openPreview({ path: c.path, browserName, viewport: { width, height: 812 }, contextOptions: browserName === 'firefox' ? { hasTouch: true } : { hasTouch: true, isMobile: true } });
      try {
        if (status !== 200) throw new Error('HTTP ' + status);
        await page.waitForFunction(() => document.querySelector('.sticky-buy'));
        if (c.pick) {
          await page.locator(`.main-product label:has-text("${c.pick}")`).filter({ hasText: new RegExp(`^\\s*${c.pick}\\s*$`) }).first().click();
          await page.waitForFunction((v) => document.querySelector('.sticky-buy__options-value').textContent.trim() === v, c.pick, { timeout: 15000 });
        }
        // Header icons and the main Add to cart are wider than a 320px screen at 200 % (known, FIX-64 and the header debt): they widen the
        // whole mobile page and with it the bar. Without its Add to cart the page script hides the bar again, so it is held in place. KEEP_PAGE=1 leaves them in
        if (!process.env.KEEP_PAGE) await page.addStyleTag({ content: ".site-header, .product-form__submit { display: none !important; } .sticky-buy { transform: none !important; visibility: visible !important; }" });
        for (const size of [100, 200]) {
          await page.evaluate(({ size: s, c: k }) => {
            document.documentElement.style.fontSize = s + '%';
            const host = document.querySelector('.sticky-buy');
            host.setAttribute('data-visible', '');
            if (k.label) { const b = host.querySelector('.sticky-buy__button'); b.disabled = true; b.querySelector('.icon, svg')?.remove(); b.querySelector('.sticky-buy__label').textContent = k.label; }
            const price = host.querySelector('.product-price');
            if (k.compare && price && !price.dataset.qa) { price.dataset.qa = '1'; const old = document.createElement('s'); old.textContent = ' $1,069.00'; price.append(old); }
          }, { size, c });
          await page.evaluate(() => document.fonts.ready);
          await page.waitForTimeout(500); // late script work of the page
          await settle(page, '.sticky-buy');
          const m = await page.evaluate(measure);
          const isOk = m.height <= m.room + 0.5 && m.textInside && m.onScreen && m.sideways <= 0 && (!m.options || (m.options[0] >= 24 && m.options[1] >= 24)) && m.button[0] >= 24 && m.button[1] >= 24;
          check(`${width}px ${size}% ${c.name}`, isOk, m);
          if (process.env.SHOTS && size === 200) await page.screenshot({ path: `${process.env.SHOTS}/bar-${browserName}-${width}-${c.name.replace(/\W+/g, '-')}.png` });
        }
      } catch (error) { check(`${width}px ${c.name} threw`, false, error.message.slice(0, 200)); }
      await browser.close();
    }
  }
}

async function errors() {
  const { browser, page } = await openPreview({ path: '/products/qa-sold-out', browserName, viewport: { width: 1440, height: 900 } });
  const rows = await page.evaluate(() => {
    const host = document.querySelector('.main-product');
    const names = new Set();
    for (const sheet of document.styleSheets) { let rules = []; try { rules = sheet.cssRules; } catch { continue; } for (const r of rules) for (const m of (r.selectorText || '').matchAll(/\.(color-scheme-[\w-]+)/g)) names.add(m[1]); }
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 1; const paint = canvas.getContext('2d', { willReadFrequently: true });
    const over = (layers) => { paint.clearRect(0, 0, 1, 1); paint.fillStyle = '#fff'; paint.fillRect(0, 0, 1, 1); for (const l of layers) { paint.fillStyle = l; paint.fillRect(0, 0, 1, 1); } return [...paint.getImageData(0, 0, 1, 1).data].slice(0, 3); };
    const lum = (rgb) => { const [r, g, b] = rgb.map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const out = [];
    for (const name of names) {
      const box = document.createElement('div'); box.className = name; box.style.backgroundColor = 'var(--stf-scheme-bg)'; box.style.color = 'var(--stf-scheme-text)';
      box.innerHTML = '<p class="notify-form__error">Error</p><p class="notify-form__failure">Failure</p>'; host.append(box);
      for (const p of box.children) {
        const layers = []; for (let n = p; n && n !== host; n = n.parentElement) layers.unshift(getComputedStyle(n).backgroundColor);
        const bg = over(layers); const fg = over([...layers, getComputedStyle(p).color]); const [a, b] = [lum(bg), lum(fg)].sort((x, y) => y - x);
        out.push({ name, part: p.className, ratio: Math.round(((a + 0.05) / (b + 0.05)) * 100) / 100 });
      }
      box.remove();
    }
    return out;
  });
  if (!rows.length) check('schemes found', false, rows);
  rows.forEach((r) => check(`${r.name} ${r.part} >= 4.5`, r.ratio >= 4.5, r.ratio));
  await browser.close();
}

(async () => {
  if (parts.includes('bar')) await bar();
  if (parts.includes('errors')) await errors();
  console.log(failed ? `FAILED ${failed}` : 'ALL PASS');
  process.exitCode = failed ? 1 : 0;
})();
