/**
 * slideshow-controls-motion.cjs — PRD-11c T03 (AC-T03-A1): bàn phím, thông báo, giảm chuyển động của carousel__controls.
 * Chạy từ tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=<mk> MSYS_NO_PATHCONV=1 node qa/slideshow-controls-motion.cjs <outDir> keys|reduced|tab|click|axemid
 *   keys    Enter/Space đổi Pause <-> Play + nhãn; 2 lần tự chuyển: [data-carousel-status] không đổi; bấm Next: đổi đúng slide
 *   reduced reducedMotion=reduce: 7 s không tự chuyển, thanh đầy, đổi slide xong < 100 ms
 *   tab     Tab thật từ ngoài vào nút: không data-running, đứng yên >= 6 s
 *   click   chuột bấm Next rồi Tab sang nút kế: dừng, đứng yên >= 6 s
 *   axemid  axe trên end_on khi thanh đang chạy giữa chừng
 * Fixture /?view=qa-slideshow-controls section 0 = end_on. Thoát 1 nếu có FAIL.
 * Env tùy chọn (không đặt = hành vi cũ):
 *   VW, VH      viewport; mặc định các vòng cố định (1440, 768) và cao 900. Đặt VW = chỉ chạy đúng VW đó.
 *   TOUCH=1     hasTouch + isMobile cho mọi ngữ cảnh (mặc định tắt)
 *   FIXTURE     đường dẫn trang; mặc định /?view=qa-slideshow-controls (F1); F2 = "/?view=qa-slideshow-controls-all"
 *   SECTION     chỉ số carousel-slider.carousel--hero (0 = đầu trang) để đo đúng MỘT section thay cho danh sách cố định của F1; trục dọc/ngang lấy theo class carousel--controls-end. Ở script này SECTION mặc định 0 và mọi mode chỉ đo MỘT section; VW mặc định 1440
 */
const path = require('path');
const fs = require('fs');
const { openPreview, settle } = require(path.resolve(__dirname, 'preview.cjs'));
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const OUT = process.argv[2], MODE = process.argv[3];
if (!OUT || !MODE) { console.error('usage: <outDir> keys|reduced|tab|click|axemid'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
let fails = 0;
const chk = (ok, msg) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + msg); };
const VW = process.env.VW ? +process.env.VW : 0;
const VH = process.env.VH ? +process.env.VH : 900;
const TOUCH = process.env.TOUCH === '1';
const FIXTURE = process.env.FIXTURE || '/?view=qa-slideshow-controls';
const SECTION = process.env.SECTION ? +process.env.SECTION : null;
const SEC = SECTION == null ? 0 : SECTION;
const open = async (ctx = {}) => {
  const o = await openPreview({ path: FIXTURE, viewport: { width: VW || 1440, height: VH }, contextOptions: { ...(TOUCH ? { hasTouch: true, isMobile: true } : {}), ...ctx }, noPopup: true });
  await o.page.evaluate((n) => { window.__SEC = n; }, SEC);
  return o;
};
const S = 'carousel-slider.carousel--hero';
const state = (page) => page.evaluate((S) => {
  const c = document.querySelectorAll(S)[window.__SEC];
  return { idx: c.index, running: c.hasAttribute('data-running'), paused: c.hasAttribute('data-paused'), status: c.querySelector('[data-carousel-status]').textContent, label: (c.querySelector('.carousel__pause') || {}).getAttribute && c.querySelector('.carousel__pause').getAttribute('aria-label'), live: c.querySelector('.carousel__track').getAttribute('aria-live'), interval: c.interval, active: document.activeElement.className };
}, S);
const prep = async (page) => {
  await page.evaluate((S) => document.querySelectorAll(S)[window.__SEC].querySelector('.carousel__dots').scrollIntoView({ block: 'center' }), S);
  await page.mouse.move(2, 2); await settle(page);
};
const wait = (page, ms) => page.waitForTimeout(ms);

async function keys() {
  const { browser, page } = await open(); await prep(page);
  const s0 = await state(page); console.log('start', JSON.stringify(s0));
  await page.evaluate((S) => document.querySelectorAll(S)[window.__SEC].querySelector('.carousel__pause').focus(), S);
  // focus bằng script (không :focus-visible với chuột? .focus() sau phím => visible); bấm bằng phím thật
  await page.keyboard.press('Enter'); await wait(page, 150);
  const a = await state(page);
  chk(a.paused && /play/i.test(a.label) && !a.running, 'Enter: Pause -> Play, nhãn "' + a.label + '", paused=' + a.paused + ' running=' + a.running);
  await page.keyboard.press('Space'); await wait(page, 150);
  const b = await state(page);
  chk(!b.paused && /pause/i.test(b.label), 'Space: Play -> Pause, nhãn "' + b.label + '" paused=' + b.paused + ' (focus còn trên nút nên running=' + b.running + ')');
  // đặt lại: rời focus để chạy
  await page.evaluate(() => document.activeElement.blur()); await page.mouse.move(2, 2); await wait(page, 300);
  const c = await state(page); console.log('after blur', JSON.stringify(c));
  const st0 = c.status, i0 = c.idx; const seen = new Set([st0]); let moves = 0, last = c.idx;
  const end = Date.now() + Math.min(2.4 * c.interval + 1500, 40000);
  while (Date.now() < end) { await wait(page, 300); const s = await state(page); seen.add(s.status); if (s.idx !== last) { moves++; last = s.idx; } }
  chk(moves >= 2 && seen.size === 1, 'tự chuyển ' + moves + ' lần (interval ' + c.interval + ' ms, index ' + i0 + '->' + last + '); status giá trị khác nhau=' + seen.size + ' ' + JSON.stringify([...seen]));
  // Next: đổi đúng slide + thông báo
  const before = await state(page);
  await page.evaluate((S) => document.querySelectorAll(S)[window.__SEC].querySelector('.carousel__next').focus(), S);
  await page.keyboard.press('Enter'); await wait(page, 900);
  const after = await state(page);
  const exp = (before.idx + 1) % 5;
  chk(after.idx === exp && after.status.includes(String(exp + 1)), 'Next: index ' + before.idx + ' -> ' + after.idx + ' (mong ' + exp + '), status "' + after.status + '" live=' + after.live);
  await browser.close();
}

async function reduced() {
  const { browser, page } = await open({ reducedMotion: 'reduce' }); await prep(page);
  const s0 = await state(page); console.log('start', JSON.stringify(s0));
  chk(s0.paused && !s0.running, 'reduce: data-paused=' + s0.paused + ' running=' + s0.running + ' nhãn "' + s0.label + '"');
  await wait(page, 7000);
  const s1 = await state(page);
  chk(s1.idx === s0.idx, 'reduce: 7 s không tự chuyển (index ' + s0.idx + ' -> ' + s1.idx + ')');
  const bar = await page.evaluate((S) => { const d = document.querySelectorAll(S)[window.__SEC].querySelector('.carousel__dot[aria-current="true"]'); const cs = getComputedStyle(d, '::after'); const bs = getComputedStyle(d); return { running: document.querySelectorAll(S)[window.__SEC].hasAttribute('data-running'), anims: d.getAnimations({ subtree: true }).map((a) => a.animationName + ':' + a.playState), afterTransform: cs.transform, afterW: cs.width, w: bs.width, afterAnim: cs.animationName + '/' + cs.animationPlayState }; }, S);
  console.log('thanh', JSON.stringify(bar));
  await page.screenshot({ path: OUT + '/reduced-bar.png', clip: await page.evaluate((S) => { const r = document.querySelectorAll(S)[window.__SEC].querySelector('.carousel__controls').getBoundingClientRect(); return { x: r.x - 12, y: r.y - 12, width: r.width + 24, height: r.height + 24 }; }, S) });
  // đổi slide < 100 ms
  const t = await page.evaluate(async (S) => {
    const c = document.querySelectorAll(S)[window.__SEC], tr = c.querySelector('.carousel__track'), from = c.index, t0 = performance.now();
    c.querySelector('.carousel__next').click();
    return await new Promise((res) => { const tick = () => { const sl = c.slides[(from + 1) % c.slides.length].getBoundingClientRect(), tb = tr.getBoundingClientRect(); const ok = Math.abs(sl.left - tb.left) < 2 && Math.abs(sl.top - tb.top) < 2; if (ok) res({ ms: performance.now() - t0, to: c.index }); else if (performance.now() - t0 > 2000) res({ ms: -1, to: c.index }); else requestAnimationFrame(tick); }; tick(); });
  }, S);
  chk(t.ms >= 0 && t.ms < 100, 'reduce: đổi slide xong sau ' + t.ms.toFixed(1) + ' ms (index -> ' + t.to + ')');
  await browser.close();
}

// Tab thật từ ngoài vào nút; đứng yên >= 6 s
async function stopRun(label, setup) {
  const { browser, page } = await open(); await prep(page);
  await page.evaluate((S) => { const c = document.querySelectorAll(S)[window.__SEC]; const a = document.createElement('button'); a.id = 'qa-anchor'; a.textContent = 'x'; c.parentElement.insertBefore(a, c); }, S);
  const s0 = await state(page); console.log('start', JSON.stringify(s0));
  await setup(page);
  const out = [];
  for (let i = 0; i < 4; i++) { await wait(page, 1500); out.push(await state(page)); }
  const first = out[0];
  chk(!first.running && !out[3].running, label + ': không data-running sau Tab (running=' + out.map((o) => o.running).join(',') + ')');
  chk(out.every((o) => o.idx === first.idx), label + ': đứng yên 6 s, index ' + out.map((o) => o.idx).join(',') + ' focus ở ' + first.active);
  await page.screenshot({ path: OUT + '/' + label.replace(/\W+/g, '_') + '.png' });
  await browser.close();
}

async function tab() {
  await stopRun('tab-vao-nut', async (page) => {
    await page.evaluate(() => document.getElementById('qa-anchor').focus());
    await page.keyboard.press('Tab');
    console.log('focus ->', await page.evaluate(() => document.activeElement.className + ' fv=' + document.activeElement.matches(':focus-visible')));
  });
}
async function click() {
  await stopRun('chuot-next-roi-tab', async (page) => {
    const r = await page.evaluate((S) => { const b = document.querySelectorAll(S)[window.__SEC].querySelector('.carousel__next').getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; }, S);
    await page.mouse.click(r.x, r.y);
    const m = await page.evaluate(() => document.activeElement.className + ' fv=' + document.activeElement.matches(':focus-visible'));
    await wait(page, 300);
    const mid = await state(page); console.log('sau bấm chuột', m, JSON.stringify(mid));
    await page.mouse.move(2, 2);
    await page.keyboard.press('Tab');
    console.log('sau Tab ->', await page.evaluate(() => document.activeElement.className + ' fv=' + document.activeElement.matches(':focus-visible')));
  });
}
async function axemid() {
  const { browser, page } = await open(); await prep(page);
  await wait(page, 2200);
  const s = await state(page); console.log('giữa chừng', JSON.stringify(s));
  const id = await page.evaluate((S) => document.querySelectorAll(S)[window.__SEC].closest('.shopify-section').id, S);
  const r = await new AxeBuilder({ page }).include('#' + id).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
  chk(s.running && r.violations.length === 0, 'axe end_on 1440 khi running=' + s.running + ': violations=' + r.violations.length + ' passes=' + r.passes.length + ' ' + r.violations.map((v) => v.id + '(' + v.impact + ')').join(','));
  r.violations.forEach((v) => v.nodes.forEach((n) => console.log('   ', v.id, n.html.slice(0, 160), '|', (n.any[0] || {}).message)));
  await browser.close();
}

(async () => {
  await ({ keys, reduced, tab, click, axemid }[MODE] || (() => { console.error('mode?'); process.exit(2); }))();
  console.log(fails ? 'TỔNG: ' + fails + ' FAIL' : 'TỔNG: PASS');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('ERR', e.stack || e.message); process.exit(2); });
