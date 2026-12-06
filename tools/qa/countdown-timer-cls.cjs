// PRD-05c AC-T04-P1: CLS theo pha cho countdown-timer, chặn font, 1440/375.
// Pha: load · tick30 (31s thật) · toggle_x3 (dừng/tiếp) · cross_leave_zero · cross_hide_timer · cross_hide_section
// Qua mốc: thay <countdown-timer> bằng bản clone có data-tz=local, data-local = bây giờ+3s, data-expiry đổi (chỉ DOM, không sửa theme).
// Ghi CLS web-vitals (loại hadRecentInput) + thô + nguồn shift.
// Chạy (từ tools/): STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/countdown-timer-cls.cjs <outFile.json> ["/?view=qa-countdown-timer"]
const fs = require('fs');
const { openPreview } = require('./preview.cjs');
const OBS = () => {
  window.__ls = [];
  const d = (n) => {
    if (!n || n.nodeType !== 1) return n && n.parentElement ? 'text<' + n.parentElement.tagName.toLowerCase() + '.' + String(n.parentElement.className).trim().split(/\s+/)[0] : null;
    const sec = n.closest && n.closest('.shopify-section');
    return (sec ? sec.id + ' > ' : '') + n.tagName.toLowerCase() + (typeof n.className === 'string' && n.className ? '.' + n.className.trim().split(/\s+/)[0] : '');
  };
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__ls.push({ t: Math.round(e.startTime), v: e.value, input: e.hadRecentInput, src: (e.sources || []).map((s) => d(s.node)) }); }).observe({ type: 'layout-shift', buffered: true });
};
const CROSS = (arg) => {
  const sec = document.querySelector(`[id$="__${arg.sec}"]`);
  const el = sec && sec.querySelector('countdown-timer');
  if (!el) return 'no-element';
  const c = el.cloneNode(true);
  const t = new Date(Date.now() + 3000); const z = (n) => String(n).padStart(2, '0');
  c.dataset.tz = 'local'; delete c.dataset.end;
  c.dataset.local = `${t.getFullYear()}-${z(t.getMonth() + 1)}-${z(t.getDate())}T${z(t.getHours())}:${z(t.getMinutes())}`.replace(/:\d\d$/, `:${z(t.getMinutes())}`);
  // local chỉ chính xác đến phút: dùng mốc = phút kế tiếp; trả về ms còn lại
  const tm = new Date(t.getFullYear(), t.getMonth(), t.getDate(), t.getHours(), t.getMinutes() + 1);
  c.dataset.local = `${tm.getFullYear()}-${z(tm.getMonth() + 1)}-${z(tm.getDate())}T${z(tm.getHours())}:${z(tm.getMinutes())}`;
  c.dataset.expiry = arg.mode;
  el.replaceWith(c);
  return tm.getTime() - Date.now();
};
(async () => {
  const [, , outFile = '', p = '/?view=qa-countdown-timer'] = process.argv;
  const out = [];
  for (const viewport of [{ width: 1440, height: 900 }, { width: 375, height: 812 }]) {
    const { browser, context, page } = await openPreview({ path: p, viewport });
    await context.route(/\.(woff2?|ttf|otf)(\?.*)?$/, (r) => r.abort());
    await context.route(/fonts\.shopifycdn\.com/, (r) => r.abort());
    await page.addInitScript(OBS);
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(2000);
    const phases = {}; let prev = 0;
    const end = async (name, extra = {}) => {
      const all = await page.evaluate(() => window.__ls); const s = all.slice(prev); prev = all.length;
      phases[name] = { raw: +s.reduce((a, e) => a + e.v, 0).toFixed(5), webVitals: +s.filter((e) => !e.input).reduce((a, e) => a + e.v, 0).toFixed(5), n: s.length, entries: s, ...extra };
    };
    await end('load');
    // 30 tick thật
    const before = await page.evaluate(() => document.querySelector('[data-unit="seconds"]')?.textContent);
    await page.waitForTimeout(31000);
    const after = await page.evaluate(() => document.querySelector('[data-unit="seconds"]')?.textContent);
    await end('tick30', { secondsBefore: before, secondsAfter: after });
    // dừng/tiếp x3
    const tg = page.locator('.countdown-timer__toggle').first();
    const states = [];
    for (let i = 0; i < 3; i++) {
      await tg.click(); await page.waitForTimeout(1500);
      states.push(await tg.getAttribute('aria-pressed'));
      await tg.click(); await page.waitForTimeout(1500);
      states.push(await tg.getAttribute('aria-pressed'));
    }
    await end('toggle_x3', { pressedStates: states });
    // qua mốc
    for (const [name, sec, mode] of [['cross_leave_zero', 'far', 'leave_zero'], ['cross_hide_timer', 'near', 'hide_timer'], ['cross_hide_section', 'long_heading', 'hide_section']]) {
      const ms = await page.evaluate(CROSS, { sec, mode });
      await page.waitForTimeout(typeof ms === 'number' ? ms + 3500 : 500);
      const st = await page.evaluate((s) => {
        const e = document.querySelector(`[id$="__${s}"]`); const t = e?.querySelector('countdown-timer');
        return { sectionHidden: e?.querySelector('.countdown-timer')?.hidden ?? null, timerHidden: t?.hidden ?? null, secs: t?.querySelector('[data-unit="seconds"]')?.textContent, mins: t?.querySelector('[data-unit="minutes"]')?.textContent };
      }, sec);
      await end(name, { msToCross: ms, state: st });
    }
    out.push({ vw: viewport.width, phases });
    await browser.close();
  }
  const s = JSON.stringify(out, null, 1);
  if (outFile) fs.writeFileSync(outFile, s); else console.log(s);
})().catch((e) => { console.error(e.message); process.exit(1); });
