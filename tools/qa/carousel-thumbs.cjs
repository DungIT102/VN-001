/**
 * carousel-thumbs.cjs — AC-T01a-N2: carousel thumbnails (click/Enter/Next sync at 1440; 24x24 + 0 thumb image requests at 375).
 * Chay tu tools/:  STORE_PASSWORD=... QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/carousel-thumbs.cjs "/?view=qa-carousel" qa-car-thumbs [chromium|firefox|webkit]
 * In JSON verdict. Khong ghi mat khau.
 */
const { openPreview, settle } = require('./preview.cjs');

(async () => {
  const [path = '/?view=qa-carousel', id = 'qa-car-thumbs', browserName = 'chromium'] = process.argv.slice(2);
  const out = { id, browserName, desktop: {}, mobile: {} };
  const root = `#${id}`;
  const state = (page) => page.evaluate(async (root) => {
    const tk = document.querySelector(root).querySelector('.carousel__track');
    let prev = -1, same = 0; while (same < 8) { await new Promise(requestAnimationFrame); const l = tk.scrollLeft; same = l === prev ? same + 1 : 0; prev = l; }
    const el = document.querySelector(root), t = el.querySelector('.carousel__track');
    const tr = t.getBoundingClientRect();
    const slides = [...el.querySelectorAll('.carousel__slide')];
    const inView = slides.map((s, i) => { const r = s.getBoundingClientRect(); const w = Math.max(0, Math.min(r.right, tr.right) - Math.max(r.left, tr.left)); return w / r.width > 0.6 ? i + 1 : null; }).filter(Boolean);
    const dots = [...el.querySelectorAll('.carousel__dot--thumb')].map((d) => d.getAttribute('aria-current'));
    return { inView, cur: dots.map((d, i) => d === 'true' ? i + 1 : null).filter(Boolean), dots: dots.length };
  }, root);

  // Desktop
  let { browser, page } = await openPreview({ path, browserName, viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.reload({ waitUntil: 'load' });
  await page.locator(root).scrollIntoViewIfNeeded();
  await page.locator(`${root} .carousel__dot--thumb`).first().waitFor({ state: 'visible' });
  out.desktop.init = await state(page);
  out.desktop.thumbVisible = await page.$$eval(`${root} img.carousel__thumb`, (l) => l.map((i) => getComputedStyle(i).display));
  const dot3 = page.locator(`${root} .carousel__dot--thumb`).nth(2);
  await dot3.click(); await settle(page, id);
  out.desktop.a_click = await state(page);
  await page.locator(`${root} .carousel__dot--thumb`).first().click(); await settle(page, id);
  out.desktop.reset = await state(page);
  await dot3.focus(); await page.keyboard.press('Enter'); await settle(page, id);
  out.desktop.b_enter = await state(page);
  await page.locator(`${root} .carousel__dot--thumb`).first().click(); await settle(page, id);
  const next = page.locator(`${root} .carousel__next`);
  const seq = [];
  for (let i = 0; i < 2; i++) { await next.click(); await settle(page, id); seq.push(await state(page)); }
  out.desktop.c_next = seq;
  out.desktop.errors = errors;
  await browser.close();

  // Mobile: network
  const reqs = [];
  ({ browser, page } = await openPreview({ path: '/', browserName, viewport: { width: 375, height: 812 } }));
  page.on('request', (r) => r.resourceType() === 'image' && reqs.push({ t: Date.now(), url: r.url() }));
  const t0 = Date.now();
  await page.goto(new URL(path, page.url()).href, { waitUntil: 'load' });
  await page.locator(`${root} .carousel__dot--thumb`).first().waitFor({ state: 'attached' });
  const thumbs = await page.$$eval(`${root} img.carousel__thumb`, (l) => l.map((i) => ({ src: i.getAttribute('src'), srcset: i.getAttribute('srcset'), current: i.currentSrc, display: getComputedStyle(i).display })));
  const names = (u) => (u || '').split('?')[0].split('/').pop();
  const hits = (list) => reqs.filter((r) => thumbs.some((t) => [t.src, ...(t.srcset || '').split(',').map((s) => s.trim().split(' ')[0])].filter(Boolean).some((u) => r.url === new URL(u, page.url()).href)));
  await page.waitForTimeout(3000); // cua so quan sat 3 s theo AC
  out.mobile.afterLoad = { thumbs: thumbs.length, display: [...new Set(thumbs.map((t) => t.display))], currentSrc: thumbs.map((t) => t.current), thumbRequests: hits().length, totalImageReqs: reqs.length };
  await page.locator(root).scrollIntoViewIfNeeded();
  await settle(page, id);
  await page.waitForTimeout(3000);
  out.mobile.afterScroll = { thumbRequests: hits().length, totalImageReqs: reqs.length, sampleThumbSrc: thumbs.slice(0, 1).map((t) => t.src) };
  out.mobile.dotRects = await page.$$eval(`${root} .carousel__dot--thumb`, (l) => l.map((d) => { const r = d.getBoundingClientRect(); return [Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10]; }));
  out.mobile.allAtLeast24 = out.mobile.dotRects.every(([w, h]) => w >= 24 && h >= 24);
  out.mobile.elapsedMs = Date.now() - t0;
  await browser.close();
  console.log(JSON.stringify(out, null, 1));
})().catch((e) => { console.error(e); process.exit(1); });
