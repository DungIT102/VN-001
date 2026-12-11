// FIX-11 baseline (PRD-08b): chup anh + outerHTML the S1-S6 (?view=qa-product-card) va 4 the dau /collections/all, 1440/375, chua tuong tac + hover S1,S4 (1440).
// Chay (tu tools/): STORE_PASSWORD=... MSYS_NO_PATHCONV=1 QA_BASE=http://127.0.0.1:9239 node qa/product-card-swatch-fix11-baseline.cjs <outDir>
// Chay truoc khi sua (baseline) va sau khi sua (outDir khac) de so anh + outerHTML (template[data-swatch-images] da bi rong hoa).
const { openPreview, settle } = require('./preview.cjs');
const fs = require('fs'), path = require('path'), cp = require('child_process');
const VPS = [{ w: 1440, h: 900, touch: false }, { w: 375, h: 812, touch: true }];
const QA = '[data-qa-swatch-cases] [data-qa-case="';

const info = (el) => el.evaluate((e) => {
  const c = e.cloneNode(true);
  c.querySelectorAll('template[data-swatch-images]').forEach((t) => { t.innerHTML = ''; });
  const card = e.querySelector('[data-product-card]') || e;
  const title = e.querySelector('.product-card__title, [class*="title"] a, a');
  return { html: c.outerHTML, imgs: e.querySelectorAll('img').length, title: title ? title.textContent.trim().replace(/\s+/g, ' ') : null, cardTag: card.tagName };
});

(async () => {
  const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
  let commit = ''; try { commit = cp.execSync('git -C "' + path.resolve(__dirname, '..', '..') + '" rev-parse --short HEAD').toString().trim(); } catch (e) { commit = 'unknown'; }
  const meta = { commit, time: new Date().toISOString(), base: process.env.QA_BASE, viewports: VPS, cards: {} };
  for (const vp of VPS) {
    const tag = String(vp.w), html = {};
    const ctx = vp.touch ? { hasTouch: true, isMobile: true } : {};
    // fixture
    let { browser, page } = await openPreview({ path: '/?view=qa-product-card', viewport: { width: vp.w, height: vp.h }, contextOptions: ctx });
    await page.evaluate(() => document.querySelectorAll('#shopify-pc__banner,[id*=newsletter],[class*=newsletter]').forEach((e) => e.remove())).catch(() => {});
    for (let i = 1; i <= 6; i++) {
      if (i === 5) { meta.cards[tag + '-s5'] = { skipped: 'S5 khong co du lieu trong fixture (khong co mau het hang)' }; continue; }
      const sel = QA + 's' + i + '"]', li = page.locator(sel).first();
      await li.scrollIntoViewIfNeeded();
      await page.mouse.move(2, 2); await settle(page, sel);
      await li.screenshot({ path: path.join(out, `${tag}-s${i}-rest.png`) });
      const d = await info(li); html['s' + i] = d.html;
      meta.cards[tag + '-s' + i] = { url: '/?view=qa-product-card', selector: sel, title: d.title, imgOutsideTemplate: d.imgs };
      if (!vp.touch && (i === 1 || i === 4)) {
        const b = await li.locator('.product-card__media').boundingBox();
        await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await settle(page, sel);
        await li.screenshot({ path: path.join(out, `${tag}-s${i}-hover.png`) });
        await page.mouse.move(2, 2); await settle(page, sel);
      }
    }
    await browser.close();
    // luoi /collections/all
    ({ browser, page } = await openPreview({ path: '/collections/all', viewport: { width: vp.w, height: vp.h }, contextOptions: ctx }));
    const cards = page.locator('[data-product-card]');
    for (let i = 0; i < 4; i++) {
      const c = cards.nth(i), li = c.locator('xpath=ancestor-or-self::li[1]');
      const host = (await li.count()) ? li.first() : c;
      await host.scrollIntoViewIfNeeded(); await page.mouse.move(2, 2); await settle(page);
      await host.screenshot({ path: path.join(out, `${tag}-grid${i + 1}-rest.png`) });
      const d = await info(host); html['grid' + (i + 1)] = d.html;
      meta.cards[tag + '-grid' + (i + 1)] = { url: '/collections/all', selector: '[data-product-card] nth(' + i + ') -> ancestor li', title: d.title, imgOutsideTemplate: d.imgs };
    }
    await browser.close();
    fs.writeFileSync(path.join(out, `outerhtml-${tag}.json`), JSON.stringify(html, null, 1));
  }
  fs.writeFileSync(path.join(out, 'meta.json'), JSON.stringify(meta, null, 1));
  console.log(JSON.stringify(meta, null, 1));
})().catch((e) => { console.error(e.stack || e.message); process.exit(1); });
