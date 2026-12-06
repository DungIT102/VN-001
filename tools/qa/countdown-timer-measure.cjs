/**
 * countdown-timer-measure.cjs — PRD-05c Task.02: do + chup moi instance countdown-timer o nhieu viewport.
 * Chay tu tools/: STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/countdown-timer-measure.cjs <outDir> [path] [widths csv]
 * Mac dinh path "/?view=qa-countdown-timer", widths 1440,1024,768,767,375,320. Ghi <outDir>/measure.json + anh theo section.
 */
const fs = require('fs');
const { openPreview } = require('./preview.cjs');

(async () => {
  const [outDir, path = '/?view=qa-countdown-timer', wcsv = '1440,1024,768,767,375,320'] = process.argv.slice(2);
  fs.mkdirSync(outDir, { recursive: true });
  const ids = ['far', 'near', 'no_inline', 'no_connect', 'outline', 'solid', 'long_heading'];
  const result = {};
  for (const w of wcsv.split(',').map(Number)) {
    const { browser, page } = await openPreview({ path, viewport: { width: w, height: 900 } });
    await page.waitForTimeout(1500);
    const data = await page.evaluate((ids) => {
      const out = {};
      const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { x: +b.x.toFixed(1), y: +b.y.toFixed(1), w: +b.width.toFixed(1), h: +b.height.toFixed(1), r: +(b.right).toFixed(1) }; };
      const cs = (el, props) => { if (!el) return null; const c = getComputedStyle(el); const o = {}; props.forEach((p) => (o[p] = c[p])); return o; };
      const tp = ['fontSize', 'lineHeight', 'fontWeight', 'letterSpacing', 'textTransform', 'color', 'fontFamily', 'textDecorationLine', 'textDecorationThickness', 'textUnderlineOffset'];
      for (const id of ids) {
        const sec = document.querySelector(`#shopify-section-template--${''}`) || null;
        const root = [...document.querySelectorAll('.countdown-timer')].find((e) => e.id.endsWith(id));
        if (!root) { out[id] = null; continue; }
        const q = (s) => root.querySelector(s);
        const items = [...root.querySelectorAll('.countdown-timer__item')];
        const seps = [...root.querySelectorAll('.countdown-timer__separator')];
        out[id] = {
          cls: root.className,
          root: r(root), rootCs: cs(root, ['backgroundColor', 'color', 'paddingLeft', 'paddingRight', 'paddingTop', 'paddingBottom', 'minHeight']),
          start: r(q('.countdown-timer__start')), end: r(q('.countdown-timer__end')),
          heading: r(q('.countdown-timer__heading')), headingCs: cs(q('.countdown-timer__heading'), tp),
          button: r(q('.countdown-timer__button')), buttonCs: cs(q('.countdown-timer__button'), tp.concat(['backgroundColor', 'borderTopWidth', 'borderTopColor', 'borderRadius', 'paddingTop', 'paddingLeft'])),
          buttonLabel: r(q('.countdown-timer__button :is(.text-link__label,.button__label)')), buttonLabelCs: cs(q('.countdown-timer__button :is(.text-link__label,.button__label)'), tp),
          clock: r(q('.countdown-timer__clock')), timer: r(q('.countdown-timer__timer')),
          toggle: r(q('.countdown-timer__toggle')),
          values: items.map((i) => i.querySelector('.countdown-timer__value').textContent),
          units: items.map((i) => i.querySelector('.countdown-timer__unit').textContent),
          valueCs: cs(q('.countdown-timer__value'), tp), unitCs: cs(q('.countdown-timer__unit'), tp), sepCs: cs(q('.countdown-timer__separator'), tp),
          itemRects: items.map(r), sepRects: seps.map(r),
          unitRects: items.map((i) => r(i.querySelector('.countdown-timer__unit'))), valueRects: items.map((i) => r(i.querySelector('.countdown-timer__value'))),
          scrollW: document.documentElement.scrollWidth, innerW: window.innerWidth,
        };
      }
      return out;
    }, ids);
    result[w] = data;
    // anh tung instance
    for (const id of ids) {
      const loc = page.locator(`.countdown-timer[id$="${id}"]`).first();
      if (await loc.count()) await loc.screenshot({ path: `${outDir}/${id}-${w}.png` });
    }
    if (w === 1440) {
      const box = await page.locator('.countdown-timer[id$="far"]').first().boundingBox();
      await page.screenshot({ path: `${outDir}/far-1440-bar.png`, clip: { x: 0, y: box.y, width: 1440, height: box.height + 8 } });
    }
    await browser.close();
  }
  fs.writeFileSync(`${outDir}/measure.json`, JSON.stringify(result, null, 1));
  console.log('ok', outDir);
})().catch((e) => { console.error(e); process.exit(1); });
