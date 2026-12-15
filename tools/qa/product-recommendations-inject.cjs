/**
 * product-recommendations-inject.cjs — PRD-17d T02: chen tay phan hoi Section Rendering (chua co JS T03)
 * vao moi instance product-recommendations, roi do luoi/khe/tieu de/DOM/sizes va chup anh.
 *
 * Chay tu thu muc tools/ (CHI Chromium qua proxy theme dev):
 *   QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 \
 *     node qa/product-recommendations-inject.cjs <outDir> <width> <height> [limit=] [tag=] [path=/products/qa-three-options?view=qa-product-recommendations]
 * limit: neu co thi thay limit= trong data-url (vd 10). tag: hau to ten file.
 * Ghi <outDir>/pr-<tag>-<width>.json + .png (full page).
 */
const { openPreview, settle } = require('./preview.cjs');
const fs = require('fs');
const nodePath = require('path');

(async () => {
  const [outDir, w, h, limit, tag, pathArg] = process.argv.slice(2);
  const path = pathArg || '/products/qa-three-options?view=qa-product-recommendations';
  fs.mkdirSync(outDir, { recursive: true });
  const { browser, page } = await openPreview({ path, browserName: 'chromium', viewport: { width: +w, height: +h } });
  const result = await page.evaluate(async (limit) => {
    const out = [];
    const secs = [...document.querySelectorAll('[data-product-recommendations]')];
    for (const sec of secs) {
      let url = sec.dataset.url;
      if (limit) url = url.replace(/limit=\d+/, 'limit=' + limit);
      const wrapId = sec.closest('.shopify-section').id;
      const res = await fetch(url);
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const src = doc.getElementById(wrapId) || doc.querySelector('.shopify-section');
      const wrap = document.getElementById(wrapId);
      wrap.innerHTML = src ? src.innerHTML : '';
      const s = wrap.querySelector('[data-product-recommendations]');
      if (s) s.hidden = false;
      out.push({ id: wrapId, status: res.status, url, hasSection: !!s, styleInResp: !!(src && src.querySelector('style')) });
    }
    return out;
  }, limit || '');
  await page.waitForTimeout(800);
  await settle(page, '[data-product-recommendations]');
  const m = await page.evaluate(() => {
    const evalSizes = (sizes) => {
      const parts = sizes.split(/,(?![^(]*\))/).map((s) => s.trim()).filter(Boolean);
      for (const p of parts) {
        const mm = p.match(/^(\([^)]*\))\s+(.*)$/);
        const cond = mm ? mm[1] : null;
        const val = mm ? mm[2] : p;
        if (cond && !matchMedia(cond).matches) continue;
        const expr = val.replace(/(\d+(\.\d+)?)vw/g, (_, n) => '(' + n + '*' + innerWidth / 100 + ')').replace(/calc/g, '');
        try { return { picked: p, px: Function('return ' + expr.replace(/px/g, ''))() }; } catch (e) { return { picked: p, px: null }; }
      }
      return null;
    };
    const probe = document.createElement('div');
    probe.style.cssText = 'position:absolute;visibility:hidden;width:var(--stf-product-grid-gap)';
    document.body.appendChild(probe);
    const tokenGap = probe.getBoundingClientRect().width;
    probe.remove();
    return [...document.querySelectorAll('[data-product-recommendations]')].map((sec) => {
      const grid = sec.querySelector('.product-recommendations__grid');
      const cs = grid && getComputedStyle(grid);
      const cards = [...sec.querySelectorAll('[data-product-card]')];
      const cardDesc = cards.reduce((a, c) => a + c.querySelectorAll('*').length, 0);
      const all = sec.querySelectorAll('*').length;
      const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { x: +b.x.toFixed(1), y: +b.y.toFixed(1), w: +b.width.toFixed(1), h: +b.height.toFixed(1) }; };
      const heading = [...sec.querySelectorAll('h1,h2,h3')].find((x) => !x.closest('[data-product-card]'));
      const hcs = heading && getComputedStyle(heading);
      const img = cards[0] && cards[0].querySelector('img');
      const secCs = getComputedStyle(sec);
      return {
        id: sec.id, hidden: sec.hidden, scheme: sec.className,
        section: r(sec), padding: [secCs.paddingTop, secCs.paddingRight, secCs.paddingBottom, secCs.paddingLeft],
        gridCols: cs ? cs.gridTemplateColumns.split(' ').length : null,
        gridColsPx: cs ? cs.gridTemplateColumns : null,
        colGap: cs && cs.columnGap, rowGap: cs && cs.rowGap, tokenGapPx: tokenGap,
        cardCount: cards.length, cardWidths: cards.map((c) => +c.getBoundingClientRect().width.toFixed(1)),
        cardRows: [...new Set(cards.map((c) => Math.round(c.getBoundingClientRect().top)))].length,
        heading: heading && { text: heading.textContent.trim(), rect: r(heading), fs: hcs.fontSize, lh: hcs.lineHeight, fw: hcs.fontWeight, ta: hcs.textAlign, tt: hcs.textTransform, color: hcs.color },
        sectionBg: secCs.backgroundColor,
        domAll: all, domInCards: cardDesc, domOutside: all - cardDesc, domOutsideInclCardRoots: all - cardDesc - cards.length,
        img: img && { w: +img.getBoundingClientRect().width.toFixed(1), sizes: img.sizes || img.getAttribute('sizes'), sizesAttr: img.getAttribute('sizes'), expected: evalSizes(img.getAttribute('sizes') || '') },
        overflowX: document.documentElement.scrollWidth > innerWidth,
      };
    });
  });
  const name = 'pr-' + (tag || 'default') + '-' + w;
  fs.writeFileSync(nodePath.join(outDir, name + '.json'), JSON.stringify({ result, m }, null, 1));
  await page.screenshot({ path: nodePath.join(outDir, name + '.png'), fullPage: true });
  console.log(JSON.stringify({ result, m }, null, 1));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
