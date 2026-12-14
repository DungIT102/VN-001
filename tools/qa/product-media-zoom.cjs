/* PRD-17a T01b AC-N2: nút Zoom -> dialog :modal, Esc đóng, dialog 0 video.
 * Chạy từ tools/: STORE_PASSWORD=... QA_BASE=http://127.0.0.1:PORT MSYS_NO_PATHCONV=1 node qa/product-media-zoom.cjs [out.json]
 * Trang: short-sequinned-strappy-dress (12 ảnh) và qa-video (video+ảnh) với ?view=qa-main-product, 1440x900 Chromium. */
const fs = require('fs');
const { openPreview, settle } = require('./preview.cjs');

const PAGES = [
  { path: '/products/short-sequinned-strappy-dress?view=qa-main-product', name: 'multi' },
  { path: '/products/qa-video?view=qa-main-product', name: 'video' },
];

(async () => {
  const out = {};
  for (const p of PAGES) {
    const { browser, page, status } = await openPreview({ path: p.path, viewport: { width: 1440, height: 900 } });
    const errors = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    await page.reload({ waitUntil: 'load' });
    const r = { status, url: page.url() };
    await page.evaluate(() => document.querySelectorAll('.shopify-pc__banner__dialog, dialog.overlay-dialog:not(.product-media__dialog)').forEach((d) => d.remove()));
    const btn = page.locator('button.product-media__zoom').first();
    await btn.scrollIntoViewIfNeeded();
    r.main = await page.evaluate(() => ({
      iframes: [...document.querySelectorAll('.product-media iframe')].map((f) => f.getAttribute('src') || f.getAttribute('data-src')),
      videos: document.querySelectorAll('.product-media video').length,
    }));
    r.button = await btn.evaluate((b) => ({ name: b.getAttribute('aria-label') || b.textContent.trim(), command: b.getAttribute('command'), commandfor: b.getAttribute('commandfor'), haspopup: b.getAttribute('aria-haspopup') }));
    await btn.focus();
    await page.keyboard.press('Enter');
    const dlg = page.locator('dialog.product-media__dialog').first();
    await page.waitForFunction(() => document.querySelector('dialog.product-media__dialog')?.open);
    await settle(page);
    r.opened = await page.evaluate(() => {
      const d = document.querySelector('dialog.product-media__dialog');
      return { open: d.open, modal: d.matches(':modal'), focusInside: d.contains(document.activeElement), active: document.activeElement.tagName + '.' + document.activeElement.className };
    });
    r.content = await page.evaluate(() => {
      const d = document.querySelector('dialog.product-media__dialog');
      return { media: d.querySelectorAll('video, iframe, model-viewer').length, slides: d.querySelectorAll('.product-media__slide').length, images: d.querySelectorAll('img.product-media__zoom-image').length, follow: d.querySelector('carousel-slider')?.hasAttribute('data-carousel-follow') };
    });
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('dialog.product-media__dialog').open);
    await settle(page);
    r.closed = await page.evaluate(() => ({ open: document.querySelector('dialog.product-media__dialog').open, focusOnZoom: document.activeElement.classList.contains('product-media__zoom') }));
    r.errors = errors;
    out[p.name] = r;
    await browser.close();
  }
  const s = JSON.stringify(out, null, 2);
  if (process.argv[2]) fs.writeFileSync(process.argv[2], s);
  console.log(s);
})().catch((e) => { console.error('FAIL', e.message); process.exit(1); });
