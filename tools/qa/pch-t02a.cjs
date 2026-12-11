/**
 * PRD-08c product-card-hover Task.02a: hover zone / bar / icon fidelity.
 * Run from tools/: STORE_PASSWORD=... QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/pch-t02a.cjs <outDir> [path=/collections/all]
 */
const { openPreview, settle } = require('./preview.cjs');
const fs = require('fs');

const outDir = process.argv[2];
const path = process.argv[3] || '/collections/all';
fs.mkdirSync(outDir, { recursive: true });

const cardInfo = (card) => {
  const q = (s) => card.querySelector(s);
  const cs = (el, props) => { if (!el) return null; const c = getComputedStyle(el); const o = {}; props.forEach((p) => o[p] = c[p]); return o; };
  const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { x: +b.x.toFixed(1), y: +b.y.toFixed(1), w: +b.width.toFixed(1), h: +b.height.toFixed(1) }; };
  const media = q('.product-card__media');
  const zones = [...card.querySelectorAll('.product-card__zone')];
  const icons = [...card.querySelectorAll('.product-card__icon')];
  const svg = q('.product-card__icon svg');
  return {
    media: r(media),
    icons: { box: cs(q('.product-card__icons'), ['opacity', 'transform']), rect: r(q('.product-card__icons')) },
    iconList: icons.map((i) => ({ cls: i.className.slice(0, 60), rect: r(i), css: cs(i, ['backgroundColor', 'color', 'borderTopColor', 'borderTopWidth', 'boxShadow']) })),
    glyph: svg ? { rect: r(svg), width: getComputedStyle(svg).width } : null,
    zones: zones.map((z) => ({ rect: r(z), border: cs(z, ['borderBottomColor', 'borderBottomWidth']), imgOpacity: getComputedStyle(z.querySelector('.product-card__zone-image')).opacity })),
  };
};

(async () => {
  const res = {};
  // ---- 1440 mouse
  const { browser, page } = await openPreview({ path, viewport: { width: 1440, height: 900 } });
  await page.addStyleTag({ content: 'newsletter-popup{display:none!important}' }).catch(() => {});
  res.hoverMedia = await page.evaluate(() => matchMedia('(hover: hover)').matches);
  const idx = await page.evaluate(() => {
    const cards = [...document.querySelectorAll('[data-product-card]')];
    return cards.map((c, i) => ({ i, z: c.querySelectorAll('.product-card__zone').length, tpl: c.querySelectorAll('.product-card__zone-image template').length }));
  });
  res.cards = idx;
  const five = idx.find((c) => c.z >= 5) || idx.find((c) => c.z >= 2);
  const one = idx.find((c) => c.z === 0);
  res.pick = { five, one };
  // inject templates
  await page.evaluate(() => document.querySelectorAll('.product-card__zone-image template').forEach((t) => t.replaceWith(t.content.cloneNode(true))));
  const sel = (i) => `[data-product-card] >> nth=${i}`;
  if (five) {
    const loc = page.locator('[data-product-card]').nth(five.i);
    await loc.scrollIntoViewIfNeeded();
    await page.mouse.move(5, 5); await settle(page);
    res.rest = await loc.evaluate(cardInfo);
    await page.screenshot({ path: `${outDir}/1440-rest.png`, clip: await loc.evaluate((e) => { const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, width: b.width, height: b.height }; }) });
    for (const z of [1, 4, 5]) {
      if (z > five.z) continue;
      const zr = await loc.locator('.product-card__zone').nth(z - 1).boundingBox();
      await page.mouse.move(zr.x + zr.width / 2, zr.y + zr.height / 2 - 40);
      await settle(page, '[data-product-card]');
      res['hover' + z] = await loc.evaluate(cardInfo);
      const bb = await loc.boundingBox();
      await page.screenshot({ path: `${outDir}/1440-hover-zone${z}.png`, clip: bb });
    }
    // Tab / focus
    await page.mouse.move(5, 5); await settle(page);
    await loc.locator('.product-card__title').focus();
    await page.keyboard.press('Tab'); await settle(page);
    res.tab = await loc.evaluate(cardInfo);
    res.tabActive = await page.evaluate(() => document.activeElement.className);
  }
  if (one) {
    const loc = page.locator('[data-product-card]').nth(one.i);
    await loc.scrollIntoViewIfNeeded();
    const bb0 = await loc.locator('.product-card__media').boundingBox();
    await page.mouse.move(bb0.x + bb0.width / 2, bb0.y + bb0.height / 2); await settle(page, '[data-product-card]');
    res.one = await loc.evaluate(cardInfo);
    await page.screenshot({ path: `${outDir}/1440-hover-1img.png`, clip: await loc.boundingBox() });
  }
  await browser.close();

  // ---- 375 touch
  const t = await openPreview({ path, viewport: { width: 375, height: 800 }, contextOptions: { hasTouch: true, isMobile: true } });
  const p2 = t.page;
  res.touchHover = await p2.evaluate(() => matchMedia('(hover: none)').matches);
  await p2.evaluate(() => document.querySelectorAll('.product-card__zone-image template').forEach((x) => x.replaceWith(x.content.cloneNode(true))));
  const cards2 = await p2.evaluate(() => [...document.querySelectorAll('[data-product-card]')].map((c, i) => ({ i, z: c.querySelectorAll('.product-card__zone').length })));
  const f2 = cards2.find((c) => c.z >= 2) || cards2[0];
  const l2 = p2.locator('[data-product-card]').nth(f2.i);
  await l2.scrollIntoViewIfNeeded(); await settle(p2);
  res.touch = await l2.evaluate(cardInfo);
  res.touchPick = f2;
  await p2.screenshot({ path: `${outDir}/375-touch-rest.png`, clip: await l2.boundingBox() });
  await t.browser.close();

  fs.writeFileSync(`${outDir}/result.json`, JSON.stringify(res, null, 1));
  console.log(JSON.stringify(res, null, 1));
})().catch((e) => { console.error(String(e)); process.exit(1); });
