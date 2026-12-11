// PRD-08c T02b: do luoi size the san pham (rect/computed/anh) 1440 + 375 tren /collections/all; N2 nhan ban o len 10.
// Chay (tu tools/): STORE_PASSWORD=... MSYS_NO_PATHCONV=1 QA_BASE=http://127.0.0.1:9239 node qa/pch-t02b-fid.cjs <outDir>
const { openPreview, settle } = require('./preview.cjs');
const fs = require('fs'), path = require('path');
const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
const measure = (card) => card.evaluate((c) => {
  const q = (s) => c.querySelector(s);
  const rc = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; };
  const media = q('.product-card__media'), sizes = q('.product-card__sizes'), act = q('.product-card__action'), ic = q('.product-card__icons');
  const cells = [...c.querySelectorAll('.product-card__size')];
  const cs = (e, p) => getComputedStyle(e)[p];
  const first = cells[0];
  const lens = ic && ic.querySelector('.product-card__icon');
  return {
    media: rc(media), sizes: rc(sizes), action: rc(act),
    actionBg: act && cs(act, 'backgroundColor'), actionBgImg: act && cs(act, 'backgroundImage'),
    sizesBg: sizes && cs(sizes, 'backgroundColor'),
    lens: rc(lens),
    cells: cells.map((e) => { const r = e.getBoundingClientRect(); return { t: e.textContent.trim(), x: r.x, y: r.y, w: r.width, h: r.height, dis: e.disabled }; }),
    cell: first && { bg: cs(first, 'backgroundColor'), color: cs(first, 'color'), border: cs(first, 'borderTopWidth') + ' ' + cs(first, 'borderTopColor'), fs: cs(first, 'fontSize'), lh: cs(first, 'lineHeight'), fw: cs(first, 'fontWeight'), tt: cs(first, 'textTransform'), br: cs(first, 'borderRadius'), shadow: cs(first, 'boxShadow') },
    scrollW: document.documentElement.scrollWidth, innerW: innerWidth, cardRect: rc(c),
  };
});
(async () => {
  const res = {};
  for (const vp of [{ w: 1440, h: 900, touch: false }, { w: 375, h: 812, touch: true }]) {
    const tag = String(vp.w);
    const ctx = vp.touch ? { hasTouch: true, isMobile: true } : {};
    const { browser, page } = await openPreview({ path: '/collections/all', viewport: { width: vp.w, height: vp.h }, contextOptions: ctx });
    await page.evaluate(() => document.querySelectorAll('#shopify-pc__banner,[id*=newsletter],[class*=newsletter]').forEach((e) => e.remove())).catch(() => {});
    const cards = page.locator('[data-product-card]');
    const n = await cards.count(); res[tag] = { count: n, cards: [] };
    for (let i = 0; i < n; i++) {
      const c = cards.nth(i);
      if (!(await c.locator('.product-card__sizes').count())) continue;
      await c.scrollIntoViewIfNeeded(); await page.mouse.move(2, 2); await settle(page);
      const media = c.locator('.product-card__media');
      if (!vp.touch) { const b = await media.boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height * 0.3); await settle(page); }
      const m = await measure(c); m.idx = i; m.title = ((await c.locator('a').first().textContent()) || '').trim().slice(0, 40);
      res[tag].cards.push(m);
      await c.screenshot({ path: path.join(out, tag + '-card' + i + '.png') });
      if (!vp.touch) {
        const cell = c.locator('.product-card__size:not(:disabled)').first();
        if (await cell.count()) {
          await cell.hover(); await settle(page);
          m.hoverCell = await cell.evaluate((e) => { const s = getComputedStyle(e); return { bg: s.backgroundColor, color: s.color }; });
          await c.screenshot({ path: path.join(out, tag + '-card' + i + '-cellhover.png') });
        }
      }
    }
    if (res[tag].cards.length) {
      const idx = res[tag].cards.slice().sort((a, b) => b.cells.length - a.cells.length)[0].idx;
      const c = cards.nth(idx);
      await c.scrollIntoViewIfNeeded();
      await c.evaluate((card) => {
        const set = card.querySelector('.product-card__sizes-set');
        const bs = [...set.querySelectorAll('.product-card__size')]; let k = 0;
        while (set.querySelectorAll('.product-card__size').length < 10) { const b = bs[k++ % bs.length].cloneNode(true); b.textContent = 'S' + k; set.appendChild(b); }
      });
      if (!vp.touch) { const b = await c.locator('.product-card__media').boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height * 0.3); }
      await settle(page);
      res[tag].n2 = await measure(c); res[tag].n2idx = idx;
      await c.screenshot({ path: path.join(out, tag + '-n2-10sizes.png') });
    }
    await browser.close();
  }
  fs.writeFileSync(path.join(out, 'measure.json'), JSON.stringify(res, null, 1));
  const f = (v) => +v.toFixed(1);
  for (const t of Object.keys(res)) {
    console.log('== ' + t, 'cards with grid:', res[t].cards.map((c) => c.idx + ':' + c.cells.length).join(' '));
    const show = (m, label) => {
      const rows = [...new Set(m.cells.map((c) => Math.round(c.y)))];
      const med = m.media;
      console.log(label, '| media', [med.x, med.y, med.width, med.height].map(f).join(','), '| sizes', m.sizes && [m.sizes.x, m.sizes.y, m.sizes.width, m.sizes.height].map(f).join(','), '| bottomGap', m.cells.length ? f(med.y + med.height - Math.max(...m.cells.map((c) => c.y + c.h))) : '-', '| rows', rows.length, '| cell0 x,w,h', m.cells[0] && [m.cells[0].x, m.cells[0].w, m.cells[0].h].map(f).join(','), '| lens', m.lens && [m.lens.x, m.lens.y, m.lens.width, m.lens.height].map(f).join(','), '| actionBg', m.actionBg, m.actionBgImg, '| scrollW', m.scrollW, m.innerW);
      const last = m.cells[m.cells.length - 1];
      if (last) console.log('   maxRight', f(Math.max(...m.cells.map((c) => c.x + c.w))), 'mediaRight', f(med.x + med.width), 'minLeft', f(Math.min(...m.cells.map((c) => c.x))), 'gap', m.cells[1] ? f(m.cells[1].x - m.cells[0].x - m.cells[0].w) : '-');
      console.log('   cell', JSON.stringify(m.cell), m.hoverCell ? 'hover ' + JSON.stringify(m.hoverCell) : '');
    };
    res[t].cards.forEach((m) => show(m, 'card' + m.idx + ' ' + m.title));
    if (res[t].n2) show(res[t].n2, 'N2 clone10 (card ' + res[t].n2idx + ')');
  }
})().catch((e) => { console.error(e.stack || e.message); process.exit(1); });
