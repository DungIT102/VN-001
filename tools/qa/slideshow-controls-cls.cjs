/* PRD-11c AC-T03-P2: layout shift whose source sits in .carousel__controls must be 0 while the bar runs.
   Run from tools/: QA_BASE=... STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/slideshow-controls-cls.cjs
   Fixture /?view=qa-slideshow-controls, 1440, observer starts after load (fonts settled), 12 s autoplay + Next x3 + Pause/Play, sections 0 and 1.
   Env (optional, unset = old behaviour): VW, VH (default 1440x900), TOUCH=1 (hasTouch + isMobile), FIXTURE (default /?view=qa-slideshow-controls; F2 = /?view=qa-slideshow-controls-all),
   SECTION (index of .slideshow carousel-slider; replaces the fixed list [0, 1]).
   Shifts right after input are counted too (hadRecentInput is ignored). Exit 1 on any controls shift. */
const { openPreview, settle } = require('./preview.cjs');

const VW = process.env.VW ? +process.env.VW : 1440;
const VH = process.env.VH ? +process.env.VH : 900;
const TOUCH = process.env.TOUCH === '1';
const FIXTURE = process.env.FIXTURE || '/?view=qa-slideshow-controls';
const INDEXES = process.env.SECTION ? [+process.env.SECTION] : [0, 1];

(async () => {
  let failed = false;
  for (const index of INDEXES) {
    const { browser, page } = await openPreview({ path: FIXTURE, viewport: { width: VW, height: VH }, noPopup: true, ...(TOUCH ? { contextOptions: { hasTouch: true, isMobile: true } } : {}) });
    const root = page.locator('.slideshow carousel-slider').nth(index);
    await root.evaluate((element) => element.scrollIntoView({ block: 'center' }));
    await settle(page, '.slideshow');
    await root.evaluate((element) => {
      window.__shifts = [];
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          const inControls = entry.sources.some((source) => {
            const node = source.node && (source.node.nodeType === 1 ? source.node : source.node.parentElement);
            return node && node.closest('.carousel__controls');
          });
          window.__shifts.push({ value: entry.value, inControls });
        }
      }).observe({ type: 'layout-shift' });
    });
    await page.mouse.move(2, 2);
    await page.waitForTimeout(12000);
    for (let i = 0; i < 3; i += 1) {
      await root.locator('.carousel__next').click();
      await page.waitForTimeout(800);
    }
    await root.locator('.carousel__pause').click();
    await page.waitForTimeout(500);
    await root.locator('.carousel__pause').click();
    await page.waitForTimeout(1000);
    const shifts = await page.evaluate(() => window.__shifts);
    const controls = shifts.filter((shift) => shift.inControls);
    if (controls.length) failed = true;
    console.log(`${controls.length ? 'FAIL' : 'PASS'} section ${index}: controls shifts ${controls.length} (vw ${VW}), all shifts ${shifts.length}`);
    await browser.close();
  }
  process.exit(failed ? 1 : 0);
})();
