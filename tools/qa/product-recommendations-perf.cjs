/**
 * product-recommendations-perf.cjs — PRD-17d AC-T03-04-P2 (request /recommendations/ theo cuộn, so với LCP).
 * Chạy từ tools/:
 *   QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/product-recommendations-perf.cjs <outDir> [375|1440]
 * Kịch bản A (đệm 3000px chèn bằng page.route trước section đầu): load + 3 s không cuộn -> đếm request; cuộn dần bằng wheel,
 *   hook fetch ghi scrollY và khoảng cách mép trên từng instance tới đáy viewport NGAY LÚC request bắn;
 *   cuộn cuối trang và lên lại -> 0 thêm.
 * Kịch bản B (fixture gốc, không đệm): thời điểm fetch đầu vs LCP (tham khảo).
 * Kết quả: <outDir>/perf-<width>.json
 */
const fs = require('fs');
const path = require('path');
const { openPreview, safeGoto, STORE } = require('./preview.cjs');

const FIXTURE = '/products/qa-three-options?view=qa-product-recommendations';
const [outDir = '.', widthArg = '375'] = process.argv.slice(2);
const vp = widthArg === '1440' ? { width: 1440, height: 900 } : { width: 375, height: 812 };
fs.mkdirSync(outDir, { recursive: true });

const HOOK = () => {
  window.__lcp = null;
  window.__fetches = [];
  const orig = window.fetch;
  window.fetch = function (u) {
    if (String(u).includes('/recommendations/')) {
      window.__fetches.push({
        t: Math.round(performance.now()), scrollY: Math.round(scrollY), section: (String(u).match(/section_id=([^&]+)/) || [])[1],
        gapsToViewportBottom: [...document.querySelectorAll('[data-product-recommendations]')].map((r) => Math.round(r.closest('.shopify-section').getBoundingClientRect().top - innerHeight)),
      });
    }
    return orig.apply(this, arguments);
  };
  new PerformanceObserver((l) => {
    const e = l.getEntries().pop();
    window.__lcp = { t: Math.round(e.startTime), el: e.element ? e.element.tagName + '.' + String(e.element.className).slice(0, 60) : null, url: e.url };
  }).observe({ type: 'largest-contentful-paint', buffered: true });
};

const fetches = (page) => page.evaluate(() => window.__fetches);
const recEntries = (page) => page.evaluate(() => performance.getEntriesByType('resource')
  .filter((e) => e.name.includes('/recommendations/')).map((e) => ({ t: Math.round(e.startTime), url: e.name.slice(-70) })));

async function open(pad) {
  const { browser, context, page } = await openPreview({ path: '/', viewport: vp, contextOptions: vp.width < 500 ? { isMobile: true } : {} });
  await page.addInitScript(HOOK);
  if (pad) {
    await context.route('**/products/qa-three-options**', async (route) => {
      if (route.request().resourceType() !== 'document') return route.continue();
      const res = await route.fetch();
      let body = await res.text();
      const i = body.indexOf('data-product-recommendations');
      const k = body.lastIndexOf('<', body.lastIndexOf('id="shopify-section-', i));
      body = body.slice(0, k) + '<div style="height:3000px" data-qa-pad></div>' + body.slice(k);
      await route.fulfill({ response: res, body });
    });
  }
  return { browser, page };
}

async function wheel(page, dy, until, maxSteps = 200) {
  await page.mouse.move(100, 300);
  for (let i = 0; i < maxSteps; i++) {
    if (await until()) return i;
    await page.mouse.wheel(0, dy);
    await page.waitForTimeout(80);
  }
  return -1;
}

(async () => {
  const out = { viewport: vp };
  {
    const { browser, page } = await open(true);
    await safeGoto(page, STORE + FIXTURE + '&pb=0', { waitUntil: 'load' });
    await page.waitForTimeout(3000);
    out.A1_noScroll = { padPresent: await page.evaluate(() => !!document.querySelector('[data-qa-pad]')), scrollY: await page.evaluate(() => scrollY), fetches: await fetches(page), resourceEntries: await recEntries(page) };
    await wheel(page, 150, async () => (await fetches(page)).length >= 2);
    await page.waitForTimeout(1500);
    out.A2_fetches = await fetches(page);
    out.A2_resourceEntries = await recEntries(page);
    await wheel(page, 400, () => page.evaluate(() => Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight - 2));
    await page.waitForTimeout(800);
    await wheel(page, -400, () => page.evaluate(() => scrollY <= 0));
    await page.waitForTimeout(1500);
    out.A3_fetchCountAfterBottomAndBack = (await fetches(page)).length;
    out.A3_resourceEntries = (await recEntries(page)).length;
    await browser.close();
  }
  {
    const { browser, page } = await open(false);
    await safeGoto(page, STORE + FIXTURE + '&pb=0', { waitUntil: 'load' });
    await page.waitForTimeout(3000);
    out.B = { lcp: await page.evaluate(() => window.__lcp), fetches: await fetches(page), resourceEntries: await recEntries(page) };
    await browser.close();
  }
  fs.writeFileSync(path.join(outDir, `perf-${vp.width}.json`), JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out));
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
