/**
 * slideshow-controls-regress.cjs — PRD-11c Bước 0: baseline/hồi quy của carousel__controls.
 *
 * Chạy từ tools/ (mỗi lệnh < 110 s; tách phần bằng --parts):
 *   QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/slideshow-controls-regress.cjs capture <dir> [--parts H,C,T,A]
 *   QA_BASE=... node qa/slideshow-controls-regress.cjs compare <baselineDir> <newDir> [--parts H,C,T]
 *   compare chỉ tham số 1 thư mục: <dir> = baseline, và đo mới rồi so ngay (tự capture vào <dir>-cmp): `compare <dir>`
 *     (dùng khi cần so với trang đang chạy; ghi bản mới vào <dir>-new).
 *
 * Phần (mặc định H,C,T):
 *   H  HTML thô từ máy chủ của mọi <carousel-slider>…</carousel-slider> ở /, /?view=qa-carousel, /products/<h>,
 *      /products/<h>?section_id=quick-view, /?view=qa-slideshow-controls. Bỏ v=… trong URL; BỎ carousel id="qa-car-hero-start".
 *      compare: fixture được phép khác đúng: class `carousel--controls-minimal`, thuộc tính `data-progress`.
 *   C  computed (mọi thuộc tính + rect tương đối khung carousel) của .carousel__controls và con cháu, kể cả ::before/::after;
 *      slide 1, không hover, sau settle. Fixture: 375x812, 767x900; /, qa-carousel, product, quick view (dialog): 375, 1440.
 *   T  mốc đổi aria-current của chấm: fixture end_on @767 và #qa-car-hero-end @1440: 3 chu kỳ, rồi hover ở giây 2 sau
 *      lần đổi thứ 3 trong 2 s, rời chuột, chờ đổi tiếp. compare: cùng dãy chỉ số, lệch từng khoảng <= 200 ms.
 *   A  chạy carousel-autoplay.cjs "/?view=qa-carousel" (~100 s, tách lệnh riêng), ghi <dir>/autoplay.json (chỉ capture).
 * Thoát: 0 = không khác, 1 = có khác (compare). Ghi ra ngoài thư mục theme.
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { openPreview, settle, safeRequest, QA_BASE, STORE } = require('./preview.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const HANDLE = 'short-sequinned-strappy-dress';
const FIXTURE = '/?view=qa-slideshow-controls';
const QV_PATH = '/collections/all?view=qa-quick-view&page=3';
const DLG = '[data-quick-view-root] dialog[open]';
const SKIP_ID = 'qa-car-hero-start';
const T_TOLERANCE_MS = 200;

const H_URLS = ['/', '/?view=qa-carousel', `/products/${HANDLE}`, `/products/${HANDLE}?section_id=quick-view`, FIXTURE];
const C_CELLS = [
  { key: 'fixture@375', url: FIXTURE, vw: 375, vh: 812 },
  { key: 'fixture@767', url: FIXTURE, vw: 767, vh: 900 },
  ...[375, 1440].flatMap((vw) => [
    { key: `home@${vw}`, url: '/', vw, vh: 900 },
    { key: `qa-carousel@${vw}`, url: '/?view=qa-carousel', vw, vh: 900 },
    { key: `product@${vw}`, url: `/products/${HANDLE}`, vw, vh: 900 },
    { key: `quickview@${vw}`, url: QV_PATH, vw, vh: 900, qv: HANDLE },
  ]),
];

// ---------- H ----------
function normalizeHtml(s) {
  return s.replace(/([?&])v=\d+&(amp;)?/g, '$1').replace(/[?&]v=\d+/g, '');
}
async function captureH() {
  const { browser, context } = await openPreview({ path: '/', noPopup: true });
  const out = {};
  try {
    for (const p of H_URLS) {
      const res = await safeRequest(context.request, 'get', STORE + p);
      const html = await res.text();
      const list = (html.match(/<carousel-slider[\s\S]*?<\/carousel-slider>/g) || [])
        .filter((h) => !h.includes(`id="${SKIP_ID}"`)).map(normalizeHtml);
      out[p] = { status: res.status(), carousels: list };
    }
  } finally { await browser.close(); }
  return out;
}

// ---------- C ----------
function measureInPage({ rootSel, i, skipId }) {
  const root = document.querySelector(rootSel) || document.body;
  const el = [...root.querySelectorAll('carousel-slider')].filter((c) => c.id !== skipId)[i];
  const frame = el.getBoundingClientRect();
  const f = (n) => Math.round(n * 100) / 100;
  const rect = (e) => { const b = e.getBoundingClientRect(); return { x: f(b.x - frame.x), y: f(b.y - frame.y), w: f(b.width), h: f(b.height) }; };
  const dump = (cs) => { const o = {}; for (const p of cs) o[p] = cs.getPropertyValue(p); return o; };
  const items = {};
  const keyOf = (e, top) => { const parts = []; for (let n = e; n && n !== top.parentElement; n = n.parentElement) { const idx = n.parentElement ? [...n.parentElement.children].indexOf(n) : 0; parts.unshift(`${n.tagName.toLowerCase()}.${[...n.classList].join('.')}[${idx}]`); } return parts.join('>'); };
  el.querySelectorAll('.carousel__controls').forEach((c, ci) => {
    [c, ...c.querySelectorAll('*')].forEach((e) => {
      const k = `${ci}:${keyOf(e, c)}`;
      items[k] = { rect: rect(e), style: dump(getComputedStyle(e)), before: dump(getComputedStyle(e, '::before')), after: dump(getComputedStyle(e, '::after')) };
    });
  });
  const sec = el.closest('.shopify-section');
  return { label: (sec ? sec.id.split('__').pop() : '') + '|' + (el.id || ''), idx: el.index, frame: { w: f(frame.width), h: f(frame.height) }, items };
}
async function captureC() {
  const out = {};
  for (const cell of C_CELLS) {
    const { browser, page } = await openPreview({ path: cell.url, viewport: { width: cell.qv ? Math.max(cell.vw, 1440) : cell.vw, height: cell.vh }, noPopup: true });
    try {
      let rootSel = 'body';
      if (cell.qv) {
        await page.locator(`a[data-quick-view][href*="/products/${cell.qv}"]`).first().click({ force: true });
        await page.locator(DLG).waitFor({ state: 'visible', timeout: 15000 });
        await page.locator(DLG + ' carousel-slider').first().waitFor({ timeout: 10000 });
        rootSel = DLG;
        // FIX-34: dưới 48em nút quick view ẩn → mở ở 1440 rồi thu về cỡ cần đo
        if (page.viewportSize().width !== cell.vw) await page.setViewportSize({ width: cell.vw, height: cell.vh });
      }
      await settle(page, rootSel);
      const n = await page.evaluate(({ rootSel, skipId }) => [...document.querySelector(rootSel).querySelectorAll('carousel-slider')].filter((c) => c.id !== skipId).length, { rootSel, skipId: SKIP_ID });
      const list = [];
      for (let i = 0; i < n; i++) {
        await page.evaluate(({ rootSel, i, skipId }) => [...document.querySelector(rootSel).querySelectorAll('carousel-slider')].filter((c) => c.id !== skipId)[i].scrollIntoView({ block: 'center' }), { rootSel, i, skipId: SKIP_ID });
        await page.mouse.move(2, 2);
        await settle(page, rootSel);
        list.push(await page.evaluate(measureInPage, { rootSel, i, skipId: SKIP_ID }));
      }
      out[cell.key] = list;
    } finally { await browser.close(); }
  }
  return out;
}

// ---------- T ----------
const T_CELLS = [
  { key: 'fixture-end_on@767', url: FIXTURE, vw: 767, vh: 900, sel: '[id$="__end_on"] carousel-slider' },
  { key: 'qa-car-hero-end@1440', url: '/?view=qa-carousel', vw: 1440, vh: 900, sel: '#qa-car-hero-end' },
];
async function captureTCell(cell) {
  const { browser, page } = await openPreview({ path: cell.url, viewport: { width: cell.vw, height: cell.vh }, noPopup: true });
  try {
    const el = page.locator(cell.sel).first();
    await el.evaluate((e) => e.scrollIntoView({ block: 'center' }));
    await page.mouse.move(2, 2);
    await settle(page);
    await page.evaluate((sel) => {
      const c = document.querySelector(sel);
      const dots = [...c.querySelectorAll('.carousel__dot')];
      window.__ev = []; window.__t0 = performance.now();
      new MutationObserver((ms) => ms.forEach((m) => {
        if (m.target.getAttribute('aria-current') === 'true') window.__ev.push({ t: Math.round(performance.now() - window.__t0), idx: dots.indexOf(m.target) });
      })).observe(c, { subtree: true, attributes: true, attributeFilter: ['aria-current'] });
    }, cell.sel);
    const count = () => page.evaluate(() => window.__ev.length);
    await page.waitForFunction(() => window.__ev.length >= 3, null, { timeout: 25000, polling: 50 });
    const t3 = await page.evaluate(() => window.__ev[2].t + window.__t0);
    // hover ở giây 2 sau lần đổi thứ 3, giữ 2 s, rồi rời chuột
    await page.waitForFunction((t) => performance.now() >= t + 2000, t3, { timeout: 5000, polling: 50 });
    const box = await el.locator('.carousel__track').boundingBox();
    const hoverAt = await page.evaluate(() => Math.round(performance.now() - window.__t0));
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForFunction((t) => performance.now() >= t + 2000, await page.evaluate(() => performance.now()), { timeout: 5000, polling: 50 });
    const leaveAt = await page.evaluate(() => Math.round(performance.now() - window.__t0));
    await page.mouse.move(2, 2);
    const before = await count();
    await page.waitForFunction((n) => window.__ev.length > n, before, { timeout: 12000, polling: 50 }).catch(() => {});
    const events = await page.evaluate(() => window.__ev);
    return { events, hoverAt, leaveAt };
  } finally { await browser.close(); }
}
async function captureT() {
  const out = {};
  for (const c of T_CELLS) out[c.key] = await captureTCell(c);
  return out;
}

// ---------- A ----------
// carousel-autoplay.cjs không bật noPopup: bọc openPreview để popup newsletter không chắn nút Pause
const AUTOPLAY_WRAPPER = `const d = process.argv[1]; const p = require(d + '/preview.cjs'); const o = p.openPreview; p.openPreview = (a) => o({ ...a, noPopup: true }); process.argv = [process.argv[0], 'x', '/?view=qa-carousel']; require(d + '/carousel-autoplay.cjs');`;
function captureA(dir) {
  const r = spawnSync(process.execPath, ['-e', AUTOPLAY_WRAPPER, __dirname], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  fs.writeFileSync(path.join(dir, 'autoplay.json'), r.stdout || '');
  if (r.stderr) fs.writeFileSync(path.join(dir, 'autoplay.err.txt'), r.stderr);
  let res = null; try { res = JSON.parse(r.stdout); } catch (e) { /* in log thô */ }
  console.log('A: autoplay pass=' + (res ? res.pass.length : '?') + ' fail=' + (res ? res.fail.length : '?'));
}

// ---------- capture / compare ----------
const PARTS = { H: captureH, C: captureC, T: captureT };
async function capture(dir, parts) {
  fs.mkdirSync(dir, { recursive: true });
  for (const p of parts) {
    if (p === 'A') { captureA(dir); continue; }
    const t0 = Date.now();
    const data = await PARTS[p]();
    fs.writeFileSync(path.join(dir, p + '.json'), JSON.stringify(data, null, 1));
    console.log(`${p}: ghi ${path.join(dir, p + '.json')} (${Math.round((Date.now() - t0) / 1000)} s)`);
  }
}

function allowFixtureH(s) {
  return s.replace(/ carousel--controls-minimal\b/g, '').replace(/\sdata-progress(="[^"]*")?/g, '');
}
function firstDiff(a, b) {
  let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return `@${i}: «${a.slice(Math.max(0, i - 40), i + 80)}» -> «${b.slice(Math.max(0, i - 40), i + 80)}»`;
}
function cmpH(a, b, diffs) {
  for (const p of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[p], y = b[p];
    if (!x || !y) { diffs.push(`H ${p}: thiếu một phía`); continue; }
    if (x.status !== y.status) diffs.push(`H ${p}: status ${x.status} -> ${y.status}`);
    const fix = p === FIXTURE;
    const xs = fix ? x.carousels.map(allowFixtureH) : x.carousels, ys = fix ? y.carousels.map(allowFixtureH) : y.carousels;
    if (xs.length !== ys.length) diffs.push(`H ${p}: số carousel ${xs.length} -> ${ys.length}`);
    for (let i = 0; i < Math.min(xs.length, ys.length); i++) if (xs[i] !== ys[i]) diffs.push(`H ${p} carousel#${i}: ${firstDiff(xs[i], ys[i])}`);
  }
}
function cmpMap(tag, x, y, diffs) {
  for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) {
    if (!(k in x) || !(k in y)) { diffs.push(`${tag} ${k}: thiếu một phía`); continue; }
    if (typeof x[k] === 'object' && x[k] && typeof y[k] === 'object' && y[k]) cmpMap(`${tag} ${k}`, x[k], y[k], diffs);
    else if (x[k] !== y[k]) diffs.push(`${tag} ${k}: ${JSON.stringify(x[k])} -> ${JSON.stringify(y[k])}`);
  }
}
function cmpC(a, b, diffs) {
  for (const cell of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[cell], y = b[cell];
    if (!x || !y) { diffs.push(`C ${cell}: thiếu một phía`); continue; }
    if (x.length !== y.length) diffs.push(`C ${cell}: số carousel ${x.length} -> ${y.length}`);
    for (let i = 0; i < Math.min(x.length, y.length); i++) cmpMap(`C ${cell} [${x[i].label}]`, { ...x[i], items: x[i].items }, { ...y[i], items: y[i].items }, diffs);
  }
}
function cmpT(a, b, diffs) {
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[k], y = b[k];
    if (!x || !y) { diffs.push(`T ${k}: thiếu một phía`); continue; }
    const ex = x.events, ey = y.events;
    if (ex.length !== ey.length) diffs.push(`T ${k}: số lần đổi ${ex.length} -> ${ey.length}`);
    for (let i = 0; i < Math.min(ex.length, ey.length); i++) {
      if (ex[i].idx !== ey[i].idx) diffs.push(`T ${k} #${i}: chỉ số ${ex[i].idx} -> ${ey[i].idx}`);
      const gx = i ? ex[i].t - ex[i - 1].t : ex[i].t, gy = i ? ey[i].t - ey[i - 1].t : ey[i].t;
      if (Math.abs(gx - gy) > T_TOLERANCE_MS) diffs.push(`T ${k} #${i}: khoảng ${gx} ms -> ${gy} ms (lệch ${Math.abs(gx - gy)} > ${T_TOLERANCE_MS})`);
    }
  }
}
function compareDirs(base, now, parts) {
  const diffs = [];
  const fns = { H: cmpH, C: cmpC, T: cmpT };
  for (const p of parts) {
    const fa = path.join(base, p + '.json'), fb = path.join(now, p + '.json');
    if (!fs.existsSync(fa) || !fs.existsSync(fb)) { diffs.push(`${p}: thiếu file ${!fs.existsSync(fa) ? fa : fb}`); continue; }
    fns[p](JSON.parse(fs.readFileSync(fa, 'utf8')), JSON.parse(fs.readFileSync(fb, 'utf8')), diffs);
  }
  diffs.forEach((d) => console.log('DIFF ' + d));
  console.log(diffs.length ? `FAIL: ${diffs.length} khác biệt (${parts.join(',')})` : `PASS: 0 khác biệt (${parts.join(',')})`);
  return diffs.length ? 1 : 0;
}

(async () => {
  const args = process.argv.slice(2);
  const pi = args.indexOf('--parts');
  const parts = pi >= 0 ? args.splice(pi, 2)[1].split(',').map((s) => s.trim().toUpperCase()) : ['H', 'C', 'T'];
  const [mode, dir, dir2] = args;
  if (mode === 'capture' && dir) return capture(dir, parts);
  if (mode === 'compare' && dir) {
    const now = dir2 || dir.replace(/[\\/]+$/, '') + '-new';
    if (!dir2) await capture(now, parts.filter((p) => p !== 'A'));
    process.exitCode = compareDirs(dir, now, parts.filter((p) => p !== 'A'));
    return;
  }
  console.error('Dùng: capture <dir> [--parts H,C,T,A] | compare <baselineDir> [<newDir>] [--parts H,C,T]');
  process.exitCode = 2;
})().catch((e) => { console.error(e); process.exit(2); });
