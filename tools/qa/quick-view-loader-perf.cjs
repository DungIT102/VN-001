// quick-view-loader-perf.cjs — PRD-14 AC-T03a-P2: loader quick-view chỉ nạp khi có ý định (hover/focus), long task do loader (CPU x4).
// Chạy (từ tools/): STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/quick-view-loader-perf.cjs ["/collections/all?view=qa-quick-view&page=2"] [cpu=4] [outFile]
// Kịch bản (mỗi cái reload mới, cache tắt): A idle+cuộn (0 req) · B hover nút 1, rời, hover lại · C baseline (gỡ [data-quick-view-root]) · D Tab qua mọi nút · E rê ngang mọi thẻ.
const { openPreview } = require('./preview.cjs');
(async () => {
  const [, , p = '/collections/all?view=qa-quick-view&page=2', cpu = '4', outFile] = process.argv;
  const { browser, context, page } = await openPreview({ path: p, viewport: { width: 1440, height: 900 } });
  await context.addInitScript(() => {
    window.__lt = [];
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt.push({ start: Math.round(e.startTime), dur: Math.round(e.duration), attr: (e.attribution || []).map((a) => a.containerSrc || a.name) }); }).observe({ type: 'longtask', buffered: true });
  });
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: +cpu });
  let reqs = [];
  page.on('request', (r) => { const u = r.url(); if (/quick-view\.js/.test(u)) reqs.push('module'); else if (/section_id=quick-view/.test(u)) reqs.push('html'); });
  const count = () => ({ module: reqs.filter((x) => x === 'module').length, html: reqs.filter((x) => x === 'html').length });
  const fresh = async (removeRoot) => {
    reqs = [];
    await page.reload({ waitUntil: 'load' });
    await page.addStyleTag({ content: '#shopify-pc__banner,[id*=cookie i],[class*=popup i],[class*=newsletter-modal i]{display:none!important}' });
    if (removeRoot) await page.evaluate(() => document.querySelector('[data-quick-view-root]')?.remove());
    await page.waitForTimeout(3000);
  };
  const lt = () => page.evaluate(() => window.__lt);
  const btnSel = 'a[data-quick-view]';
  const center = async (i) => { const l = page.locator(btnSel).nth(i); await l.scrollIntoViewIfNeeded(); await page.evaluate(() => window.scrollBy(0, 0)); const b = await l.boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
  const out = { cpu: +cpu, url: p };
  // A
  await fresh();
  out.buttons = await page.locator(btnSel).count();
  out.rootPresent = await page.locator('[data-quick-view-root]').count();
  for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, 300); await page.waitForTimeout(250); }
  await page.waitForTimeout(500);
  out.A_idle = { ...count(), longtasks: await lt() };
  // B
  await fresh();
  const c1 = await center(0);
  await page.mouse.move(c1.x, c1.y, { steps: 4 }); await page.waitForTimeout(1500);
  const afterHover = count();
  await page.mouse.move(5, 5); await page.waitForTimeout(400);
  await page.mouse.move(c1.x, c1.y, { steps: 4 }); await page.waitForTimeout(1200);
  out.B_hover = { afterFirstHover: afterHover, afterRehover: count(), longtasks: await lt() };
  // C baseline
  await fresh(true);
  const c2 = await center(0);
  await page.mouse.move(c2.x, c2.y, { steps: 4 }); await page.waitForTimeout(1500);
  await page.mouse.move(5, 5); await page.waitForTimeout(400);
  await page.mouse.move(c2.x, c2.y, { steps: 4 }); await page.waitForTimeout(1200);
  out.C_baselineNoRoot = { ...count(), longtasks: await lt() };
  // D Tab
  await fresh();
  await page.mouse.move(5, 5);
  await page.evaluate(() => { document.activeElement?.blur?.(); window.scrollTo(0, 0); });
  const n = out.buttons; let seen = new Set(); let guard = 0;
  while (seen.size < n && guard++ < 200) {
    await page.keyboard.press('Tab'); await page.waitForTimeout(80);
    const idx = await page.evaluate(() => [...document.querySelectorAll('a[data-quick-view]')].indexOf(document.activeElement));
    if (idx >= 0) { seen.add(idx); await page.waitForTimeout(250); }
  }
  await page.waitForTimeout(1000);
  out.D_tab = { focusedButtons: seen.size, tabPresses: guard, ...count(), longtasks: await lt() };
  // E sweep
  await fresh();
  const cards = page.locator('.product-card');
  const nc = Math.min(await cards.count(), 6);
  await cards.first().scrollIntoViewIfNeeded();
  const boxes = [];
  for (let i = 0; i < nc; i++) { const b = await cards.nth(i).boundingBox(); if (b) boxes.push(b); }
  const y = boxes[0] ? boxes[0].y + boxes[0].height / 2 : 400;
  await page.mouse.move(boxes[0]?.x ?? 0, y);
  for (const b of boxes) { await page.mouse.move(b.x + b.width / 2, y, { steps: 6 }); await page.waitForTimeout(120); }
  await page.waitForTimeout(1500);
  out.E_sweep = { cardsTouched: boxes.length, ...count(), longtasks: await lt() };
  const res = JSON.stringify(out, null, 1);
  if (outFile) require('fs').writeFileSync(outFile, res);
  console.log(res);
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
