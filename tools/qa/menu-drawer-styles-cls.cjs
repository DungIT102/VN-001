// PRD-05b AC-T04-P1: CLS theo pha (load, mở/đóng x3, đổi cấp x3 drill-down) x Sidebar/Below x 1440/375, chặn font.
// Sửa TẠM sections/header-group.json cho Below, luôn trả về trong finally.
// Chạy (từ tools/): STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/menu-drawer-styles-cls.cjs <outFile.json> ["/?view=qa-menu-drawer"]
const fs = require('fs'); const path = require('path');
const { openPreview } = require('./preview.cjs');
const OBS = () => {
  window.__ls = [];
  const d = (n) => (n && n.nodeType === 1 ? n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') + (typeof n.className === 'string' && n.className ? '.' + n.className.trim().split(/\s+/)[0] : '') : null);
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__ls.push({ t: e.startTime, v: e.value, input: e.hadRecentInput, src: (e.sources || []).map((s) => d(s.node)) }); }).observe({ type: 'layout-shift', buffered: true });
};
const hg = path.resolve(__dirname, '../../sections/header-group.json');
async function measure(style, p) {
  const out = [];
  for (const viewport of [{ width: 1440, height: 900 }, { width: 375, height: 812 }]) {
    const { browser, context, page } = await openPreview({ path: p, viewport });
    await context.route(/\.(woff2?|ttf|otf)(\?.*)?$/, (r) => r.abort());
    await context.route(/fonts\.shopifycdn\.com/, (r) => r.abort());
    await page.reload({ waitUntil: 'load' });
    await page.evaluate(OBS);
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
    const enhanced = await page.evaluate(() => !!document.querySelector('dialog[open] [data-enhanced]'));
    const btns = page.locator('dialog[open] .menu-drawer__nav .menu-drawer__open');
    const cnt = await btns.count();
    const lv = [];
    for (let i = 0; i < 3 && cnt; i++) {
      await btns.first().click(); await page.waitForTimeout(600);
      lv.push(await page.evaluate(() => document.querySelector('dialog[open] [data-level]')?.getAttribute('data-level')));
      await page.locator('dialog[open] .menu-drawer__back:visible').first().click(); await page.waitForTimeout(600);
      lv.push(await page.evaluate(() => document.querySelector('dialog[open] [data-level]')?.getAttribute('data-level')));
    }
    await end('level_x3', { enhanced, openButtons: cnt, levelsSeen: lv });
    out.push({ style, vw: viewport.width, phases });
    await browser.close();
  }
  return out;
}
(async () => {
  const [, , outFile = '', p = '/?view=qa-menu-drawer'] = process.argv;
  const orig = fs.readFileSync(hg); const res = [];
  try {
    res.push(...await measure('sidebar', p));
    const txt = orig.toString('utf8'); const re = /"settings": \{\}(\s*\}\s*\},\s*"order")/;
    if (!re.test(txt)) throw new Error('không tìm thấy settings site-header');
    fs.writeFileSync(hg, txt.replace(re, '"settings": { "drawer_style": "below" }$1'));
    await new Promise((r) => setTimeout(r, 15000));
    res.push(...await measure('below', p));
  } finally { fs.writeFileSync(hg, orig); }
  const s = JSON.stringify(res, null, 1);
  if (outFile) fs.writeFileSync(outFile, s); else console.log(s);
})().catch((e) => { console.error(e.message); process.exit(1); });
