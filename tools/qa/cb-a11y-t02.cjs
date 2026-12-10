// PRD-15 collection-banner T02 AC-A1/A2. Run (from tools/):
//   STORE_PASSWORD=… QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/cb-a11y-t02.cjs <contrast|axe|reflow> [outFile.json]
// contrast: swaps class color-scheme-N on the banner root via DOM (not fixture), sets overlay var per Liquid rule
//   (text brightness <=125 => --stf-color-on-media, else default), reads computed colours, ratio vs image #FFF/#000.
// axe: plain + image x 375/1440 after settle(), scoped to banner and whole page; link sizes.
// reflow: 320px, h1 of 60 chars (spaces / single word, DOM tmp), scrollWidth vs clientWidth.
const fs = require('fs');
const { openPreview, settle } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const IMG = '/collections/all-dresses?view=qa-collection-banner';
const PLAIN = '/collections/all-dresses?view=qa-collection-banner-plain';
const [, , mode = 'contrast', out] = process.argv;
const lum = ([r, g, b]) => { const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const rgb = (s) => (s.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
const mix = (o, a, i) => o.map((c, k) => c * a + i[k] * (1 - a));
const hex = (a) => '#' + a.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('');
const R = (n) => Math.round(n * 100) / 100;

async function contrast() {
  const res = { plain: [], image: [] };
  for (const [kind, p] of [['plain', PLAIN], ['image', IMG]]) {
    const { browser, page } = await openPreview({ path: p, viewport: { width: 1440, height: 900 } });
    await page.waitForTimeout(800);
    for (let n = 1; n <= 4; n++) {
      const d = await page.evaluate((n) => {
        const b = document.querySelector('.collection-banner');
        b.className = b.className.replace(/color-scheme-\d+/, 'color-scheme-' + n);
        const probe = b.querySelector('h1');
        const tb = (() => { const c = getComputedStyle(probe).color.match(/[\d.]+/g).map(Number); return 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]; })();
        const ov = b.querySelector('.collection-banner__overlay');
        if (ov) b.style.setProperty('--stf-collection-banner-overlay', tb <= 125 ? 'var(--stf-color-on-media)' : 'var(--stf-color-overlay)');
        const cs = (e) => e && getComputedStyle(e);
        const desc = b.querySelector('.collection-banner__description'); const link = b.querySelector('.collection-banner__link');
        return { brightness: Math.round(tb), bg: cs(b).backgroundColor, h1: cs(probe).color, desc: desc && cs(desc).color, link: link && cs(link).color, ovBg: ov && cs(ov).backgroundColor, ovOp: ov && cs(ov).opacity, schemeText: cs(b).getPropertyValue('--stf-scheme-text').trim(), hasDesc: !!desc };
      }, n);
      // focus ring via keyboard
      await page.keyboard.press('Tab');
      const ring = await page.evaluate(() => { const l = document.querySelector('.collection-banner__link'); if (!l) { const b = document.querySelector('.collection-banner'); return { fv: null, noLink: true, color: getComputedStyle(b.querySelector('h1')).color, w: 'n/a', style: 'no link in plain fixture; ring colour = --stf-scheme-text' }; } l.focus(); const c = getComputedStyle(l); return { fv: l.matches(':focus-visible'), color: c.outlineColor, w: c.outlineWidth, style: c.outlineStyle }; });
      await settle(page, '.collection-banner');
      const text = rgb(d.h1), desc = d.desc ? rgb(d.desc) : null, link = d.link ? rgb(d.link) : null, rc = rgb(ring.color);
      if (kind === 'plain') {
        const bg = rgb(d.bg);
        res.plain.push({ scheme: n, ...d, ring, bgHex: hex(bg), h1: R(ratio(text, bg)), link: link && R(ratio(link, bg)), desc: desc && R(ratio(desc, bg)), ringR: R(ratio(rc, bg)) });
      } else {
        const o = rgb(d.ovBg), a = +d.ovOp;
        for (const [name, im] of [['#FFF', [255, 255, 255]], ['#000', [0, 0, 0]]]) {
          const eff = mix(o, a, im);
          res.image.push({ scheme: n, img: name, overlay: hex(o) + '@' + a, effBg: hex(eff), textHex: hex(text), h1: R(ratio(text, eff)), link: link && R(ratio(link, eff)), desc: desc && R(ratio(desc, eff)), ringHex: hex(rc), ring: R(ratio(rc, eff)), ringFv: ring.fv, ringW: ring.w, hasDesc: d.hasDesc, brightness: d.brightness });
        }
      }
    }
    await browser.close();
  }
  return res;
}

async function axe() {
  const res = {};
  for (const [kind, p] of [['plain', PLAIN], ['image', IMG]]) {
    for (const w of [375, 1440]) {
      const { browser, page } = await openPreview({ path: p, viewport: { width: w, height: 900 } });
      await page.waitForTimeout(800);
      await page.evaluate(() => { document.querySelectorAll('newsletter-popup').forEach((e) => e.remove()); document.querySelector('.collection-banner').scrollIntoView({ block: 'center' }); });
      await settle(page, '.collection-banner');
      const id = await page.evaluate(() => document.querySelector('.collection-banner').id);
      const sum = (r) => ({ violations: r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target.join(' ') + ' | ' + n.html.slice(0, 120)) })), incomplete: r.incomplete.map((v) => v.id + ':' + v.nodes.length), passes: r.passes.length });
      const scoped = await new AxeBuilder({ page }).withTags(TAGS).include('#' + id).analyze();
      const full = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      const links = await page.evaluate(() => [...document.querySelectorAll('.collection-banner__link')].map((a) => { const r = a.getBoundingClientRect(); return [Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10]; }));
      res[`${kind}@${w}`] = { scoped: sum(scoped), full: sum(full), links, h1Count: await page.evaluate(() => document.querySelectorAll('h1').length) };
      await browser.close();
    }
  }
  return res;
}

async function reflow() {
  const res = {};
  const T60 = 'Summer collection of long flowing dresses and tops'.padEnd(60, 'x').slice(0, 60);
  for (const [kind, p] of [['plain', PLAIN], ['image', IMG]]) {
    for (const [lab, title] of [['words60', T60.replace(/x+$/, '').padEnd(60, ' ab').slice(0, 60)], ['oneword60', 'A'.repeat(60)]]) {
      const { browser, page } = await openPreview({ path: p, viewport: { width: 320, height: 568 } });
      await page.waitForTimeout(800);
      await page.evaluate((t) => { document.querySelector('.collection-banner h1').textContent = t; }, title);
      await settle(page, '.collection-banner');
      res[`${kind}:${lab}`] = await page.evaluate(() => { const d = document.documentElement; const b = document.querySelector('.collection-banner'); return { title: document.querySelector('.collection-banner h1').textContent.length, docScroll: [d.scrollWidth, d.clientWidth], bodyScroll: [document.body.scrollWidth, document.body.clientWidth], bannerScroll: [b.scrollWidth, b.clientWidth], bannerRect: Math.round(b.getBoundingClientRect().width) }; });
      await browser.close();
    }
  }
  return res;
}

(async () => {
  const r = await ({ contrast, axe, reflow }[mode])();
  const s = JSON.stringify(r, null, 1);
  if (out) fs.writeFileSync(out, s);
  console.log(s);
})();
