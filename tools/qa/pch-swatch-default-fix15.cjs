/**
 * FIX-15 swatch-default T01 N1/N2: mọi thẻ có swatch: radio checked khi tải, viền ô, ảnh đầu (alt/src), data-swatch-selected; n2 chọn màu khác rồi chọn lại.
 * Chạy từ tools/: STORE_PASSWORD=… QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/pch-swatch-default-fix15.cjs <outDir> <n1|n2> [path=/collections/qa-test] [width=1440]
 */
const { openPreview, settle } = require('./preview.cjs');
const fs = require('fs');
const [, , outDir, mode = 'n1', path = '/collections/qa-test', w = '1440'] = process.argv;
fs.mkdirSync(outDir, { recursive: true });
const HIDE = '[class*="shopify-pc"],[class*="cookie" i],[id*="cookie" i],[class*="consent" i],#shopify-pc__banner,newsletter-popup{display:none!important}';
const state = () => [...document.querySelectorAll('[data-product-card]')].filter((c) => c.querySelector('.product-card__swatch')).map((c, i) => {
  const inputs = [...c.querySelectorAll('.product-card__swatch-input')];
  const chk = inputs.filter((x) => x.checked);
  const lab = chk[0] && c.querySelector('label[for="' + chk[0].id + '"]');
  const ls = lab && getComputedStyle(lab);
  const img = c.querySelector('.product-card__media img');
  const a = c.querySelector('a[href*="/products/"]');
  return { i, href: a && a.getAttribute('href'), total: inputs.length, checkedN: chk.length, checked: chk.map((x) => x.value),
    border: ls && ls.borderTopColor, bw: ls && ls.borderTopWidth, shadow: ls && ls.boxShadow.slice(0, 80), selAttr: c.hasAttribute('data-swatch-selected'),
    imgAlt: img && img.alt, imgSrc: img && img.currentSrc.split('/').pop().split('?')[0], values: inputs.map((x) => x.value) };
});
(async () => {
  const mobile = +w < 600;
  const { browser, page } = await openPreview({ path, viewport: { width: +w, height: 900 }, contextOptions: mobile ? { isMobile: true, hasTouch: true } : {} });
  await page.addStyleTag({ content: HIDE }).catch(() => {});
  await page.evaluate(() => document.querySelectorAll('newsletter-popup').forEach((e) => e.remove()));
  await settle(page);
  const s0 = await page.evaluate(state);
  fs.writeFileSync(outDir + '/' + mode + '-' + path.replace(/\W+/g, '_') + '-' + w + '.json', JSON.stringify(s0, null, 1));
  if (mode === 'n1') console.log(JSON.stringify(s0.map((c) => ({ h: c.href, tot: c.total, n: c.checkedN, ck: c.checked, b: c.border, bw: c.bw, sel: c.selAttr, alt: c.imgAlt, src: c.imgSrc }))));
  if (mode === 'n2') {
    const idx = s0.findIndex((c) => c.checkedN === 1 && c.total > 1);
    if (idx < 0) console.log('NO checked card');
    else {
      const out = { card: s0[idx].href, initial: s0[idx] };
      const card = page.locator('[data-product-card]:has(.product-card__swatch)').nth(idx);
      await card.scrollIntoViewIfNeeded(); await settle(page);
      const snap = async (tag) => {
        await settle(page, '[data-product-card]');
        out[tag] = await card.evaluate((c) => { const chk = [...c.querySelectorAll('.product-card__swatch-input:checked')]; const lab = chk[0] && c.querySelector('label[for="' + chk[0].id + '"]'); const img = c.querySelector('.product-card__media img'); const sizes = [...c.querySelectorAll('.product-card__size')].map((e) => e.textContent.trim() + (e.disabled ? '(x)' : '')).join(','); return { ck: chk.map((x) => x.value), border: lab && getComputedStyle(lab).borderTopColor, selAttr: c.getAttribute('data-swatch-selected'), alt: img && img.alt, src: img && img.currentSrc.split('/').pop().split('?')[0], sizes }; });
      };
      const labels = card.locator('.product-card__swatch');
      const n = await labels.count();
      const cur = s0[idx].checked[0];
      const vals = []; for (let k = 0; k < n; k++) vals.push(await labels.nth(k).locator('xpath=preceding-sibling::input[1]').getAttribute('value'));
      const other = vals.findIndex((v) => v !== cur), first = vals.findIndex((v) => v === cur);
      out.vals = vals;
      await card.screenshot({ path: outDir + '/n2-' + w + '-0-load.png' });
      if (mobile) await labels.nth(other).tap({ force: true }); else { await labels.nth(other).hover(); await labels.nth(other).click(); }
      await snap('afterOther'); await card.screenshot({ path: outDir + '/n2-' + w + '-1-other.png' });
      if (mobile) await labels.nth(first).tap({ force: true }); else await labels.nth(first).click();
      await snap('afterBack'); await card.screenshot({ path: outDir + '/n2-' + w + '-2-back.png' });
      console.log(JSON.stringify(out, null, 1));
      fs.writeFileSync(outDir + '/n2-' + w + '.json', JSON.stringify(out, null, 1));
    }
  }
  await browser.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
