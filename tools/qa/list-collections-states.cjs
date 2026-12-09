/**
 * list-collections-states.cjs — PRD-13 T02 AC-N1/N2: hover + focus-visible (scale ảnh, gạch chân mọi dòng, transition),
 * khung không ảnh (gỡ img), tên 1,5x ở 320 (thay DOM). Ảnh + result-n2.json.
 * Chạy từ tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/list-collections-states.cjs <outDir>
 */
const { openPreview } = require('./preview.cjs');
const fs = require('fs'); const path = require('path');
const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
const R = {};
const LONG = 'MAXI MIDI MINI LONG DRESSES'; // 2 dòng ở thẻ hẹp
const read = () => {
  const c = document.querySelector('.collection-card');
  const t = c.querySelector('.collection-card__title-text');
  const im = c.querySelector('img');
  const ci = im && getComputedStyle(im); const ct = getComputedStyle(t);
  const rects = [...t.getClientRects()].map((r) => +r.width.toFixed(1));
  return {
    focusVisible: c.matches(':focus-visible'), hover: c.matches(':hover'), lines: rects.length, lineWidths: rects,
    imgTransform: ci && ci.transform, imgTransition: ci && [ci.transitionProperty, ci.transitionDuration, ci.transitionTimingFunction].join(' '),
    bgSize: ct.backgroundSize, bgPos: ct.backgroundPosition, bgImage: ct.backgroundImage.slice(0, 40), decoBreak: ct.boxDecorationBreak,
    titleTransition: [ct.transitionProperty, ct.transitionDuration, ct.transitionTimingFunction].join(' '),
    dur: getComputedStyle(document.documentElement).getPropertyValue('--stf-duration-base').trim(),
    ease: getComputedStyle(document.documentElement).getPropertyValue('--stf-ease-out').trim(),
  };
};
(async () => {
  // --- N2: hover/focus, 1440 outside (tên 1 dòng) và dense (tên 2 dòng, thay DOM) ---
  for (const [tag, p, long] of [['outside1', '/collections', false], ['dense2', '/collections?view=qa-dense', true], ['inside1', '/collections?view=qa', false]]) {
    const { browser, page } = await openPreview({ path: p, browserName: 'chromium', viewport: { width: 1440, height: 900 } });
    await page.evaluate(() => { document.querySelector('newsletter-popup')?.remove(); window.scrollTo(0, 0); });
    if (long) await page.evaluate((s) => { document.querySelector('.collection-card__title-text').textContent = s; }, LONG);
    await page.waitForTimeout(600);
    R[tag + '.base'] = await page.evaluate(read);
    const box = await (await page.$('.collection-card')).boundingBox();
    // hover thật vào vùng ảnh
    await page.mouse.move(box.x + 20, box.y + 20);
    await page.waitForTimeout(900);
    R[tag + '.hover'] = await page.evaluate(read);
    const tb = await (await page.$('.collection-card__title')).boundingBox();
    await page.screenshot({ path: path.join(out, 'n2-' + tag + '-hover.png'), clip: { x: Math.max(0, box.x - 4), y: Math.max(0, tb.y - 30), width: box.width + 8, height: 120 } });
    await page.mouse.move(2, 2);
    await page.waitForTimeout(900);
    R[tag + '.unhover'] = await page.evaluate(read);
    // focus-visible bằng Tab thật
    for (let i = 0; i < 40; i++) { await page.keyboard.press('Tab'); if (await page.evaluate(() => document.activeElement.classList.contains('collection-card'))) break; }
    await page.waitForTimeout(900);
    R[tag + '.focus'] = await page.evaluate(read);
    await page.screenshot({ path: path.join(out, 'n2-' + tag + '-focus.png'), clip: { x: Math.max(0, box.x - 4), y: Math.max(0, tb.y - 30), width: box.width + 8, height: 120 } });
    await browser.close();
  }
  // --- N1: khung không ảnh (gỡ img + chèn placeholder đúng markup) ---
  {
    const { browser, page } = await openPreview({ path: '/collections', browserName: 'chromium', viewport: { width: 1440, height: 900 } });
    await page.evaluate(() => { document.querySelector('newsletter-popup')?.remove(); });
    R.noimg = await page.evaluate(() => {
      const cards = [...document.querySelectorAll('.collection-card')];
      const m = cards[0].querySelector('.collection-card__media');
      const before = m.getBoundingClientRect();
      m.innerHTML = '<span class="collection-card__placeholder" aria-hidden="true"></span>';
      const after = m.getBoundingClientRect(); const ph = m.firstElementChild; const pr = ph.getBoundingClientRect();
      const ref = cards[1].querySelector('.collection-card__media').getBoundingClientRect();
      return { beforeWH: [before.width, before.height], afterWH: [after.width, after.height], neighbourWH: [ref.width, ref.height], phWH: [pr.width, pr.height], phBg: getComputedStyle(ph).backgroundColor, secBg: getComputedStyle(document.documentElement).getPropertyValue('--stf-scheme-bg-secondary').trim(), cardH: [cards[0].getBoundingClientRect().height, cards[1].getBoundingClientRect().height] };
    });
    await page.screenshot({ path: path.join(out, 'n1-noimg.png'), clip: { x: 0, y: 200, width: 1440, height: 700 } });
    await browser.close();
  }
  // --- N1: tên 1,5x ở 320 (30 ký tự có dấu cách; từ dài 30 ký tự) ---
  for (const [tag, p] of [['outside', '/collections'], ['inside', '/collections?view=qa'], ['dense', '/collections?view=qa-dense']]) {
    const { browser, page } = await openPreview({ path: p, browserName: 'chromium', viewport: { width: 320, height: 700 } });
    await page.evaluate(() => { document.querySelector('newsletter-popup')?.remove(); });
    for (const [k, s] of [['spaced', 'MAXI MIDI MINI DRESSES AND BAGS'], ['oneword', 'SUPERCALIFRAGILISTICEXPIALIDOCIOUS']]) {
      R['long320.' + tag + '.' + k] = await page.evaluate((s) => {
        const c = document.querySelector('.collection-card'); const t = c.querySelector('.collection-card__title');
        c.querySelector('.collection-card__title-text').textContent = s;
        const tr = t.getBoundingClientRect(); const cr = c.getBoundingClientRect(); const tx = c.querySelector('.collection-card__title-text');
        const rects = [...tx.getClientRects()];
        return { docScrollW: document.documentElement.scrollWidth, innerW: innerWidth, titleScrollW: t.scrollWidth, titleClientW: t.clientWidth, titleInsideCard: tr.left >= cr.left - 0.5 && tr.right <= cr.right + 0.5, maxLineRight: Math.max(...rects.map((r) => r.right)), cardRight: cr.right, lines: rects.length, titleH: tr.height, cardH: cr.height };
      }, s);
    }
    await page.screenshot({ path: path.join(out, 'n1-long320-' + tag + '.png') });
    await browser.close();
  }
  fs.writeFileSync(path.join(out, 'result-n2.json'), JSON.stringify(R, null, 1));
  console.log('done');
})().catch((e) => { console.error('ERR', e.message); fs.writeFileSync(path.join(out, 'result-n2.json'), JSON.stringify(R, null, 1)); process.exit(1); });
