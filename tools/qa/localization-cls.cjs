// PRD-06 AC-T04-P1: CLS theo pha (tải chặn font; mở/đóng bộ chọn x3 ở header 1440; drawer 375: mở drawer x3 riêng, rồi mở drawer->bộ chọn->đóng->đóng drawer x3), tách hadRecentInput + nguồn.
// Chạy (từ tools/): STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/localization-cls.cjs "/" <out.json>
const fs = require('fs');
const { openPreview } = require('./preview.cjs');
const OBS = () => {
  window.__ls = [];
  const d = (n) => (n && n.nodeType === 1 ? n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') + (typeof n.className === 'string' && n.className ? '.' + n.className.trim().split(/\s+/)[0] : '') : null);
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__ls.push({ t: e.startTime, v: e.value, input: e.hadRecentInput, src: (e.sources || []).map((s) => d(s.node)) }); }).observe({ type: 'layout-shift', buffered: true });
};
(async () => {
  const [, , path = '/', outFile = ''] = process.argv;
  const out = [];
  for (const viewport of [{ width: 1440, height: 900 }, { width: 375, height: 812 }]) {
    const mobile = viewport.width < 768;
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
    const L = 'dialog[id^="Localization-"]';
    const isOpen = () => page.evaluate((s) => !!document.querySelector(s + '[open]'), L);
    const info = { dialogs: await page.locator(L).count() };
    if (!mobile) {
      const t = page.locator('.localization-form__trigger--header .localization-form__toggle:visible').first();
      info.headerToggleVisible = await t.count();
      const ok = [];
      for (let i = 0; i < 3; i++) {
        await t.click(); await page.waitForTimeout(700); ok.push(await isOpen());
        await page.keyboard.press('Escape'); await page.waitForTimeout(700); ok.push(!(await isOpen()));
      }
      await end('header_selector_x3', { ok, ...info });
    } else {
      const menu = page.locator('.site-header__menu').first();
      const D = 'dialog[id^="MenuDrawer-"]';
      const ok1 = [];
      for (let i = 0; i < 3; i++) {
        await menu.click(); await page.waitForTimeout(700); ok1.push(await page.evaluate((s) => !!document.querySelector(s + '[open]'), D));
        await page.keyboard.press('Escape'); await page.waitForTimeout(700); ok1.push(await page.evaluate((s) => !document.querySelector(s + '[open]'), D));
      }
      await end('drawer_only_x3', { ok: ok1, ...info });
      const ok = [];
      for (let i = 0; i < 3; i++) {
        await menu.click(); await page.waitForTimeout(700);
        const t = page.locator(D + ' .localization-form__toggle');
        ok.push(await t.count() > 0);
        await t.first().click(); await page.waitForTimeout(700); ok.push(await isOpen());
        await page.keyboard.press('Escape'); await page.waitForTimeout(700); ok.push(!(await isOpen()));
        await page.keyboard.press('Escape'); await page.waitForTimeout(700);
        ok.push(await page.evaluate((s) => !document.querySelector(s + '[open]'), D));
      }
      await end('drawer_selector_x3', { ok });
    }
    out.push({ vw: viewport.width, phases });
    await browser.close();
  }
  const s = JSON.stringify(out, null, 1);
  if (outFile) fs.writeFileSync(outFile, s); else console.log(s);
})().catch((e) => { console.error(e.message); process.exit(1); });
