// PRD-05 AC-T04-P1: CLS theo pha (load, mở/đóng drawer x3, mở/đóng cấp con x3), chặn font, 1440 + 375.
// Chạy (từ tools/): STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/menu-drawer-cls.cjs "/?view=qa-menu-drawer" <outFile.json>
const fs = require('fs');
const { openPreview } = require('./preview.cjs');
const OBS = () => {
  window.__ls = [];
  const d = (n) => (n && n.nodeType === 1 ? n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') + (typeof n.className === 'string' && n.className ? '.' + n.className.trim().split(/\s+/)[0] : '') : null);
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__ls.push({ t: e.startTime, v: e.value, input: e.hadRecentInput, src: (e.sources || []).map((s) => d(s.node)) }); }).observe({ type: 'layout-shift', buffered: true });
};
(async () => {
  const [, , path = '/?view=qa-menu-drawer', outFile = ''] = process.argv;
  const out = [];
  for (const viewport of [{ width: 1440, height: 900 }, { width: 375, height: 812 }]) {
    const { browser, context, page } = await openPreview({ path, viewport });
    await context.route(/\.(woff2?|ttf|otf)(\?.*)?$/, (r) => r.abort());
    await context.route(/fonts\.shopifycdn\.com/, (r) => r.abort());
    await page.reload({ waitUntil: 'load' });
    await page.evaluate(OBS);
    await page.evaluate(() => document.querySelectorAll('[class*=cookie],[id*=cookie],#shopify-pc__banner,[id*=pc__banner]').forEach((e) => e.remove()));
    await page.waitForTimeout(1500);
    const phases = {}; let prev = 0;
    const end = async (name, extra = {}) => { const all = await page.evaluate(() => window.__ls); const s = all.slice(prev); prev = all.length; phases[name] = { sum: +s.reduce((a, e) => a + e.v, 0).toFixed(5), noInput: +s.filter((e) => !e.input).reduce((a, e) => a + e.v, 0).toFixed(5), n: s.length, entries: s, ...extra }; };
    await end('load');
    const opener = page.locator('.site-header__menu').first();
    const opens = [];
    for (let i = 0; i < 3; i++) {
      await opener.click(); await page.waitForTimeout(700);
      opens.push(await page.evaluate(() => !!document.querySelector('dialog[open]')));
      await page.keyboard.press('Escape'); await page.waitForTimeout(700);
      opens.push(await page.evaluate(() => !document.querySelector('dialog[open]')));
    }
    await end('drawer_x3', { openedThenClosedOk: opens });
    await opener.click(); await page.waitForTimeout(700);
    const sums = page.locator('dialog[open] .menu-drawer__summary');
    const cnt = await sums.count();
    const sub = [];
    if (cnt) {
      const first = sums.first();
      for (let i = 0; i < 3; i++) {
        await first.click(); await page.waitForTimeout(500);
        sub.push(await first.evaluate((s) => s.parentElement.open));
        await first.click(); await page.waitForTimeout(500);
        sub.push(await first.evaluate((s) => !s.parentElement.open));
      }
    }
    await end('sublevel_x3', { summaries: cnt, toggledOk: sub });
    out.push({ vw: viewport.width, phases });
    await browser.close();
  }
  const s = JSON.stringify(out, null, 1);
  if (outFile) fs.writeFileSync(outFile, s); else console.log(s);
})().catch((e) => { console.error(e.message); process.exit(1); });
