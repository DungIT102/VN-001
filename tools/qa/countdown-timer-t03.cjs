/**
 * countdown-timer-t03.cjs — PRD-05c Task.03 (countdown-timer.js), AC-T03-N1/N2/N3.
 * Chạy từ tools/: STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/countdown-timer-t03.cjs <mode> [engine]
 * mode: n1 (page.clock: ±1s, 10 tick, dừng 3s, tiếp) | n2 (chromium: Section Rendering x5 + CDP + đếm setTimeout, 2 instance độc lập)
 *       n3 (2 context timezoneId + phần tử shop tự tạo)
 * Fixture: /?view=qa-countdown-timer (data-tz=local). Mật khẩu chỉ qua env.
 */
const pw = require('@playwright/test');
const { STORE, THEME_ID } = require('./preview.cjs');
const PATH = '/?view=qa-countdown-timer';

async function open(engine, ctxOpts = {}, pre) {
  const browser = await pw[engine].launch();
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...ctxOpts });
  const page = await context.newPage();
  const errs = [];
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errs.push(m.text()); });
  page.on('pageerror', (e) => errs.push('pageerror ' + e.message));
  await page.goto(`${STORE}/password`);
  const input = await page.$('input[type=password]');
  if (input) { await input.fill(process.env.STORE_PASSWORD); await Promise.all([page.waitForNavigation(), input.press('Enter')]); }
  if (pre) await pre(page, context);
  await page.goto(`${STORE}${PATH}&preview_theme_id=${THEME_ID}`, { waitUntil: 'load' });
  await page.evaluate(() => document.querySelectorAll('[id^="shopify-pc"]').forEach((e) => e.remove()));
  await page.waitForFunction(() => customElements.get('countdown-timer') && document.querySelector('countdown-timer .countdown-timer__value'));
  return { browser, context, page, errs };
}

const readCells = (page, idx = 0) => page.evaluate((i) => {
  const el = document.querySelectorAll('countdown-timer')[i];
  const v = (u) => +el.querySelector(`[data-unit="${u}"]`).textContent;
  const shown = v('days') * 86400 + v('hours') * 3600 + v('minutes') * 60 + v('seconds');
  return { shown, now: Date.now(), endMs: el.endMs, expected: Math.floor((el.endMs - Date.now()) / 1000), txt: el.textContent.replace(/\s+/g, ' ').trim().slice(0, 40) };
}, idx);

(async () => {
  const [mode = 'n1', engine = 'chromium'] = process.argv.slice(2);
  const out = { mode, engine };
  if (mode === 'n1') {
    const { browser, page, errs } = await open(engine, {}, async (p) => { await p.clock.install({ time: new Date() }); });
    // chọn instance còn hạn (shown > 100)
    const idx = await page.evaluate(() => [...document.querySelectorAll('countdown-timer')].findIndex((e) => e.endMs - Date.now() > 3600e3 && e.endMs - Date.now() < 90 * 86400e3));
    out.idx = idx;
    out.instances = await page.locator('countdown-timer').count();
    const c0 = await readCells(page, idx);
    out.connect = { ...c0, diff: c0.shown - c0.expected, ok: Math.abs(c0.shown - c0.expected) <= 1 };
    await page.clock.pauseAt(new Date(c0.now + 2000));
    const seq = [];
    for (let i = 0; i < 10; i++) { await page.clock.runFor(1000); seq.push((await readCells(page, idx)).shown); }
    out.ticks = seq;
    out.deltas = seq.slice(1).map((v, i) => seq[i] - v);
    out.n1_10tick = out.deltas.every((d) => d === 1);
    // dừng
    const toggle = page.locator('countdown-timer').nth(idx).locator('.countdown-timer__toggle');
    await toggle.click();
    const before = (await readCells(page, idx)).shown;
    await page.clock.runFor(3000);
    const afterPause = (await readCells(page, idx)).shown;
    out.pause = { before, afterPause, ok: before === afterPause, pressed: await toggle.getAttribute('aria-pressed') };
    await toggle.click();
    const r = await readCells(page, idx);
    out.resume = { ...r, diff: r.shown - r.expected, ok: Math.abs(r.shown - r.expected) <= 1, jumpedBy: afterPause - r.shown, pressed: await toggle.getAttribute('aria-pressed') };
    await page.clock.runFor(1000);
    out.afterResumeTick = (await readCells(page, idx)).shown - r.shown;
    out.errors = errs.slice(0, 5);
    await browser.close();
  }

  if (mode === 'n2') {
    const { browser, context, page, errs } = await open('chromium', {}, async (p) => {
      await p.addInitScript(() => {
        window.__pending = new Set();
        const st = window.setTimeout, ct = window.clearTimeout;
        window.setTimeout = function (fn, ms, ...a) {
          if (!/countdown-timer/.test(new Error().stack || '')) return st(fn, ms, ...a);
          const id = st(function () { window.__pending.delete(id); return fn.apply(this, arguments); }, ms, ...a);
          window.__pending.add(id); return id;
        };
        window.clearTimeout = function (id) { window.__pending.delete(id); return ct(id); };
      });
    });
    const cdp = await context.newCDPSession(page);
    const sid = await page.evaluate(() => {
      const els = [...document.querySelectorAll('countdown-timer')];
      const el = els.find((e) => e.endMs - Date.now() > 3600e3);
      return el.closest('.shopify-section').id.replace('shopify-section-', '');
    });
    out.sectionId = sid;
    const listeners = async (expr) => {
      const { result } = await cdp.send('Runtime.evaluate', { expression: expr });
      if (!result.objectId) return null;
      const { listeners } = await cdp.send('DOMDebugger.getEventListeners', { objectId: result.objectId });
      return listeners.map((l) => l.type);
    };
    out.instances = await page.locator('countdown-timer').count();
    out.pendingInitial = await page.evaluate(() => window.__pending.size);
    out.docVisInitial = (await listeners('document')).filter((t) => t === 'visibilitychange').length;
    const rounds = [];
    for (let i = 0; i < 5; i++) {
      await page.evaluate(() => { const s = document.querySelector('countdown-timer[data-tz]').closest('.shopify-section'); window.__oldEl = [...document.querySelectorAll('countdown-timer')].find((e) => e.closest('.shopify-section').id === window.__sid) ; });
      await page.evaluate((sid) => { window.__sid = 'shopify-section-' + sid; window.__oldEl = document.querySelector('#' + window.__sid + ' countdown-timer'); window.__oldBtn = window.__oldEl.querySelector('button'); }, sid);
      await page.evaluate(async (sid) => {
        const j = await (await fetch(`${window.Shopify.routes.root}?sections=${sid}`)).json();
        const tmp = document.createElement('div'); tmp.innerHTML = j[sid];
        document.getElementById('shopify-section-' + sid).replaceWith(tmp.firstElementChild);
      }, sid);
      await page.waitForFunction((sid) => { const e = document.querySelector('#shopify-section-' + sid + ' countdown-timer'); return e && e !== window.__oldEl && e.timer; }, sid);
      rounds.push({
        i,
        oldElListeners: (await listeners('window.__oldEl')).length,
        oldBtnListeners: (await listeners('window.__oldBtn')).length,
        oldConnected: await page.evaluate(() => window.__oldEl.isConnected),
        oldTimer: await page.evaluate(() => window.__oldEl.timer),
        pending: await page.evaluate(() => window.__pending.size),
        instances: await page.locator('countdown-timer').count(),
        docVis: (await listeners('document')).filter((t) => t === 'visibilitychange').length,
        newBtnListeners: (await listeners('document.querySelector("#shopify-section-' + sid + ' countdown-timer button")')).length,
      });
    }
    out.rounds = rounds;
    out.n2_ok = rounds.every((r) => r.oldElListeners === 0 && r.oldBtnListeners === 0 && r.pending <= r.instances && r.docVis === out.docVisInitial && r.newBtnListeners === 1);
    // 2 instance độc lập
    const pick = await page.evaluate(() => { const a = [...document.querySelectorAll('countdown-timer')].filter((e) => e.endMs - Date.now() > 3600e3); return a.slice(0, 2).map((e) => [...document.querySelectorAll('countdown-timer')].indexOf(e)); });
    const A = page.locator('countdown-timer').nth(pick[0]), B = page.locator('countdown-timer').nth(pick[1]);
    const sec = (l) => l.locator('[data-unit="seconds"]').textContent();
    await A.locator('button').click();
    const a1 = await sec(A), b1 = await sec(B);
    await page.waitForFunction(([i]) => document.querySelectorAll('countdown-timer')[i].querySelector('[data-unit="seconds"]').textContent !== arguments[0], [pick[1]]).catch(() => {});
    await page.waitForTimeout(2500);
    const a2 = await sec(A), b2 = await sec(B);
    out.independent = { pick, a1, a2, b1, b2, aPaused: a1 === a2, bTicked: b1 !== b2 };
    await B.locator('button').click();
    await A.locator('button').click();
    await page.waitForTimeout(1500);
    const a3 = await sec(A), b3 = await sec(B), b4 = (await page.waitForTimeout(1500), await sec(B));
    out.independent2 = { a3, b3, b4, bPausedNow: b3 === b4 };
    out.pendingEnd = await page.evaluate(() => window.__pending.size);
    out.errors = errs.slice(0, 5);
    await browser.close();
  }

  if (mode === 'n3') {
    const FIX_END = 4102444800 - 86400 * 400; // epoch cố định cho nhánh shop (đã định ở node, cùng giá trị cho cả 2 context)
    const res = {};
    for (const tz of ['Asia/Ho_Chi_Minh', 'America/Los_Angeles']) {
      const { browser, page, errs } = await open(engine, { timezoneId: tz });
      const data = await page.evaluate((FIX_END) => {
        const el = [...document.querySelectorAll('countdown-timer')].find((e) => e.endMs - Date.now() > 3600e3 && e.endMs - Date.now() < 90 * 86400e3);
        const v = (u) => +el.querySelector(`[data-unit="${u}"]`).textContent;
        const shown = v('days') * 86400 + v('hours') * 3600 + v('minutes') * 60 + v('seconds');
        const now = Date.now();
        const local = el.dataset.local;
        // phần tử shop tự tạo
        const sh = document.createElement('countdown-timer');
        sh.dataset.tz = 'shop'; sh.dataset.end = String(Math.floor(Date.now() / 1000) + 5 * 86400 + 3 * 3600 + 7 * 60 + 11);
        sh.innerHTML = ['days', 'hours', 'minutes', 'seconds'].map((u) => `<span data-unit="${u}">00</span>`).join('');
        document.body.append(sh);
        return { local, shown, now, derivedEndMs: now + shown * 1000, endMs: el.endMs, tzName: Intl.DateTimeFormat().resolvedOptions().timeZone, shopEnd: +sh.dataset.end, sh, };
      }, FIX_END).catch(async () => null);
      // (sh không serialize được) -> đọc lại phần tử shop
      const shop = await page.evaluate(() => {
        const sh = [...document.querySelectorAll('countdown-timer[data-tz="shop"]')].pop();
        const v = (u) => +sh.querySelector(`[data-unit="${u}"]`).textContent;
        return { shown: v('days') * 86400 + v('hours') * 3600 + v('minutes') * 60 + v('seconds'), now: Date.now(), endMs: sh.endMs, end: +sh.dataset.end };
      });
      const loc = await page.evaluate(() => {
        const el = [...document.querySelectorAll('countdown-timer')].find((e) => e.endMs - Date.now() > 3600e3 && e.endMs - Date.now() < 90 * 86400e3);
        const v = (u) => +el.querySelector(`[data-unit="${u}"]`).textContent;
        return { local: el.dataset.local, shown: v('days') * 86400 + v('hours') * 3600 + v('minutes') * 60 + v('seconds'), now: Date.now(), endMs: el.endMs, tz: Intl.DateTimeFormat().resolvedOptions().timeZone };
      });
      res[tz] = { loc, shop, errs: errs.slice(0, 3) };
      await browser.close();
    }
    const [vn, la] = [res['Asia/Ho_Chi_Minh'].loc, res['America/Los_Angeles'].loc];
    out.local = { sameDataLocal: vn.local === la.local, dataLocal: vn.local };
    // epoch mong đợi từ wall-clock theo offset múi giờ tại thời điểm đó
    const [y, mo, d, h, mi] = vn.local.match(/\d+/g).map(Number);
    const wallUtc = Date.UTC(y, mo - 1, d, h, mi);
    const offset = (tz, ms) => { const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(new Date(ms)); const g = (t) => +f.find((p) => p.type === t).value; return Date.UTC(g('year'), g('month') - 1, g('day'), g('hour'), g('minute')) - ms; };
    const epochIn = (tz) => { let g = wallUtc; for (let i = 0; i < 3; i++) g = wallUtc - offset(tz, g); return g; };
    const expVN = epochIn('Asia/Ho_Chi_Minh'), expLA = epochIn('America/Los_Angeles');
    out.local.vn = { endMs: vn.endMs, expected: expVN, errSec: (vn.endMs - expVN) / 1000, shownVsEnd: vn.shown - Math.floor((vn.endMs - vn.now) / 1000) };
    out.local.la = { endMs: la.endMs, expected: expLA, errSec: (la.endMs - expLA) / 1000, shownVsEnd: la.shown - Math.floor((la.endMs - la.now) / 1000) };
    out.local.diffHours = (la.endMs - vn.endMs) / 3600e3;
    out.local.expectedDiffHours = (expLA - expVN) / 3600e3;
    out.local.ok = vn.local === la.local && Math.abs(vn.endMs - expVN) <= 1000 && Math.abs(la.endMs - expLA) <= 1000 && Math.abs(out.local.vn.shownVsEnd) <= 1 && Math.abs(out.local.la.shownVsEnd) <= 1 && Math.abs((la.endMs - vn.endMs) - (expLA - expVN)) <= 1000;
    const sv = res['Asia/Ho_Chi_Minh'].shop, sl = res['America/Los_Angeles'].shop;
    out.shop = { vn: { shown: sv.shown, endMsMinusEnd: sv.endMs - sv.end * 1000, shownVsExpected: sv.shown - Math.floor((sv.endMs - sv.now) / 1000) }, la: { shown: sl.shown, endMsMinusEnd: sl.endMs - sl.end * 1000, shownVsExpected: sl.shown - Math.floor((sl.endMs - sl.now) / 1000) } };
    out.shop.ok = sv.endMs === sv.end * 1000 && sl.endMs === sl.end * 1000 && Math.abs(out.shop.vn.shownVsExpected) <= 1 && Math.abs(out.shop.la.shownVsExpected) <= 1 && Math.abs(sv.shown - 5 * 86400 - 3 * 3600 - 7 * 60 - 11) <= 1 && Math.abs(sl.shown - 5 * 86400 - 3 * 3600 - 7 * 60 - 11) <= 1;
    out.errors = [...res['Asia/Ho_Chi_Minh'].errs, ...res['America/Los_Angeles'].errs];
  }
  console.log(JSON.stringify(out, null, 1));
})().catch((e) => { console.error('ERR', String(e.stack).slice(0, 600)); process.exit(1); });
