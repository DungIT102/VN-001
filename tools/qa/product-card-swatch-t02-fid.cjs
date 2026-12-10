// PRD-08b T02 fidelity: cỡ swatch (thật + mô phỏng 16/24/40), 3 vị trí (mô phỏng bằng dời DOM), click JS tắt, justify-content, chồng lấn, ảnh.
// Chạy (từ tools/): export STORE_PASSWORD=... MSYS_NO_PATHCONV=1 QA_BASE=http://127.0.0.1:9239 && node qa/product-card-swatch-t02-fid.cjs <outDir>
const { openPreview } = require('./preview.cjs');
const fs = require('fs'), path = require('path');
const CASES = ['s1', 's2', 's3', 's4', 's6'];
const rm = (page) => page.evaluate(() => document.querySelector('newsletter-popup, #NewsletterPopup')?.remove());

async function measure(page, id) {
  return page.evaluate((id) => {
    const li = document.querySelector(`[data-qa-swatch-cases] [data-qa-case="${id}"]`);
    if (!li) return null;
    const fs_ = li.querySelector('.product-card__swatches');
    if (!fs_) return { noFieldset: true };
    const R = (e) => { const r = e.getBoundingClientRect(); return { x: +r.x.toFixed(1), y: +r.y.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1), r: +r.right.toFixed(1), b: +r.bottom.toFixed(1) }; };
    const labels = [...fs_.querySelectorAll('.product-card__swatch')];
    const cs = getComputedStyle(fs_), l0 = labels[0] && getComputedStyle(labels[0]);
    const media = li.querySelector('.product-card__media');
    const mr = media && R(media);
    const fr = R(fs_);
    const lr = labels.map(R);
    const steps = lr.slice(1).map((r, i) => +((r.x + r.w / 2) - (lr[i].x + lr[i].w / 2)).toFixed(1));
    const hits = labels.map((l) => { const r = l.getBoundingClientRect(); const e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return e && (e === l || l.contains(e)) ? 'label' : (e && e.className) || String(e); });
    // thành phần có thể bị đè
    const over = {};
    for (const [k, sel] of Object.entries({ arrows: '.carousel__button, [class*="carousel"] button', quick: '.product-card__button, .product-card__quick-add', badge: '.product-card__badges, .badge' })) {
      over[k] = [...li.querySelectorAll(sel)].filter((e) => e.offsetParent !== null || getComputedStyle(e).position === 'fixed').map((e) => { const r = e.getBoundingClientRect(); const o = !(r.right <= fr.x || r.x >= fr.r || r.bottom <= fr.y || r.y >= fr.b); return { cls: e.className.toString().slice(0, 40), rect: R(e), overlapsFieldset: o }; });
    }
    return { fieldset: fr, media: mr, justify: cs.justifyContent, position: cs.position, gap: cs.gap, label: { w: l0 && l0.width, h: l0 && l0.height, border: l0 && l0.borderTopWidth, radius: l0 && l0.borderRadius, shadow: l0 && l0.boxShadow }, centerSteps: steps, rightInsetToMedia: mr ? +(mr.r - fr.r).toFixed(1) : null, topInsetToMedia: mr ? +(fr.y - mr.y).toFixed(1) : null, hits, over, align: getComputedStyle(document.documentElement).getPropertyValue('--stf-card-content-align') };
  }, id);
}

(async () => {
  const out = process.argv[2];
  fs.mkdirSync(out, { recursive: true });
  const res = {};
  for (const vw of [1440, 375]) {
    const { browser, page } = await openPreview({ path: '/?view=qa-product-card', viewport: { width: vw, height: 900 } });
    await rm(page);
    const sel = (id) => page.locator(`[data-qa-swatch-cases] [data-qa-case="${id}"]`).first();
    res[vw] = { real: {}, sizes: {}, pos: {} };
    for (const id of CASES) {
      const li = sel(id);
      if (!(await li.count())) continue;
      await li.scrollIntoViewIfNeeded();
      res[vw].real[id] = await measure(page, id);
      await li.screenshot({ path: path.join(out, `${vw}-${id}-real.png`) });
    }
    // hover tren the S1 / S4 (mui ten, nut)
    for (const id of ['s1', 's4']) {
      { const b = await sel(id).locator('.product-card__media').boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); }
      await sel(id).screenshot({ path: path.join(out, `${vw}-${id}-hover.png`) });
    }
    // mo phong 3 co tren S1 (ghi de bien tren the)
    for (const px of [16, 24, 40]) {
      await page.evaluate((px) => { const li = document.querySelector('[data-qa-swatch-cases] [data-qa-case="s1"]'); li.style.setProperty('--stf-card-swatch-width', px + 'px'); li.style.setProperty('--stf-card-swatch-height', px + 'px'); }, px);
      res[vw].sizes[px] = await measure(page, 's1');
      await sel('s1').screenshot({ path: path.join(out, `${vw}-s1-size${px}.png`) });
    }
    await page.evaluate(() => { const li = document.querySelector('[data-qa-swatch-cases] [data-qa-case="s1"]'); li.style.removeProperty('--stf-card-swatch-width'); li.style.removeProperty('--stf-card-swatch-height'); });
    // mo phong vi tri top / bottom: dời fieldset sang .product-card__info, bỏ modifier image-top-right (class do markup sinh theo vị trí)
    for (const where of ['top', 'bottom']) {
      await page.evaluate((where) => {
        const li = document.querySelector('[data-qa-swatch-cases] [data-qa-case="s4"]');
        const f = li.querySelector('.product-card__swatches'); const info = li.querySelector('.product-card__info');
        f.className = 'product-card__swatches product-card__swatches--' + where;
        if (where === 'top') info.prepend(f); else info.append(f);
      }, where);
      res[vw].pos[where] = await measure(page, 's4');
      await sel('s4').screenshot({ path: path.join(out, `${vw}-s4-pos-${where}.png`) });
    }
    await browser.close();
  }
  // click JS tat
  res.click = {};
  for (const vw of [1440, 375]) {
    const { browser, page } = await openPreview({ path: '/?view=qa-product-card', viewport: { width: vw, height: 900 }, contextOptions: { javaScriptEnabled: false } });
    await rm(page).catch(() => {});
    const url0 = page.url();
    res.click[vw] = {};
    for (const id of CASES) {
      const li = page.locator(`[data-qa-swatch-cases] [data-qa-case="${id}"]`).first();
      if (!(await li.count())) continue;
      const labels = li.locator('.product-card__swatches label');
      const n = await labels.count(); const rows = [];
      for (let i = 0; i < n; i++) {
        const l = labels.nth(i); await l.scrollIntoViewIfNeeded();
        const b = await l.boundingBox();
        const hit = await l.evaluate((el) => { const r = el.getBoundingClientRect(); const e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return e && (e === el || el.contains(e)) ? 'label' : (e && e.className); });
        await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
        const checked = await li.locator('.product-card__swatch-input').nth(i).isChecked();
        rows.push({ i, hit, checked, urlSame: page.url() === url0 });
      }
      res.click[vw][id] = rows;
    }
    await browser.close();
  }
  fs.writeFileSync(path.join(out, 'fid.json'), JSON.stringify(res, null, 1));
  console.log('done', path.join(out, 'fid.json'));
})().catch((e) => { console.error(e.message); process.exit(1); });
