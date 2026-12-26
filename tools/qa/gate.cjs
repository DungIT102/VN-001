/**
 * gate.cjs — builder tự đo cổng a11y, CLS, DOM trước khi bàn giao; agent kiểm đo lại bằng đúng lệnh này.
 *
 *   node tools/qa/gate.cjs <đích> <selector vùng> [--browser chromium|firefox|webkit] [--width 320,375,1440] [--only a,b] [--out f.json]
 *   node tools/qa/gate.cjs selftest [--browser …] [--only <ca>]     trang đúng + bản hỏng cho từng cổng; đạt khi in "SAI 0"
 *     Chạy trọn selftest khoảng 4 phút. Lệnh bị giới hạn 110 s thì chia bốn (thêm ca mới thì thêm tên vào một nhóm):
 *     --only good,axe-name,contrast-opacity,contrast-image,contrast-over-img,contrast-wide
 *     --only reflow-200,reflow-200-height,reflow-scroll,target-20,focus-ring,focus-covered
 *     --only images-size,images-alt,images-heavy,images-two-high,dom-id,cls-late
 *     --only cls-below-fold,lcp-lazy,lcp-script,longtask-theme,longtask-other,selector-0,selector-sai,vùng-ẩn,404,500,mật-khẩu
 * Đích: file .html (tự phục vụ ở 127.0.0.1; /assets/x không có cạnh file thì lấy assets/ của theme) | http://127.0.0.1:<cổng>/…
 *   | /đường-dẫn cửa hàng (qua preview.cjs: cần lượt trang thật, STORE_PASSWORD, QA_BASE; Git Bash thêm MSYS_NO_PATHCONV=1).
 * In: PASS|FAIL|SKIP <cổng>@<bề rộng> <số đo> | <ngưỡng> | <phần tử>; WARN là cảnh báo, không tính trượt; cuối: FAILED n.
 * Thoát: 0 đạt · 1 có FAIL · 2 môi trường hỏng, selector không khớp, vùng không hiển thị, hoặc không cổng nào đo được.
 * SKIP nghĩa là CHƯA KIỂM: ghi vào báo cáo, không coi là đạt. Dưới 768 px đo ở mật độ 2, từ 768 px ở mật độ 1.
 * Thêm cổng: viết một hàm async (ctx) => verdict(...) rồi thêm một dòng vào GATES, một ca hỏng vào CASES.
 *
 * KHÔNG chứng minh được: giây LCP, TBT, điểm Lighthouse; trạng thái sau thao tác (menu mở, lỗi, đang tải), hover, scheme khác;
 * tương phản của viền, icon, chữ trên ảnh; chữ đè lên nhau; chữ cỡ px khi khách phóng chữ; trình đọc màn hình; forced-colors;
 * thứ tự focus hợp lý; focus sau khi đóng dialog; CLS sau thao tác; vùng nằm trong iframe hoặc shadow DOM.
 */
const fs = require('fs');
const http = require('http');
const nodePath = require('path');
const pw = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');

const THEME_ASSETS = nodePath.resolve(__dirname, '../../assets');
const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const PROXY_PORTS = ['9239', '9242'];
const WATCH_MS = 1500; // cửa sổ quan sát sau load: không có sự kiện nào báo "sẽ không dịch chuyển nữa"
const CLS_REGION = 0.01;
const CLS_PAGE = 0.1;
const LONG_TASK_MS = 50;
const MAX_REMEASURE = 20;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };

class EnvError extends Error {}
/** Kết quả một cổng: có lỗi → FAIL; không lỗi mà còn phần không đo được → SKIP. */
const verdict = ({ measure, limit, fails = [], skips = [], warns = [], info = '' }) => ({ status: fails.length ? 'FAIL' : skips.length ? 'SKIP' : 'PASS', measure, limit, fails, skips, warns, info });
const skip = (reason) => verdict({ measure: 'không đo', limit: '-', skips: [reason] });

/* ---------- Hàm chạy trong trang (init script) ---------- */
function colorLib() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const paper = canvas.getContext('2d', { willReadFrequently: true });
  const cache = {};
  const parse = (css) => {
    if (cache[css]) return { ...cache[css] };
    paper.clearRect(0, 0, 1, 1);
    paper.fillStyle = css;
    paper.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = paper.getImageData(0, 0, 1, 1).data;
    cache[css] = { r, g, b, a: a / 255 };
    return { ...cache[css] };
  };
  const over = (top, under) => {
    const a = top.a + under.a * (1 - top.a);
    const mix = (k) => (a ? (top[k] * top.a + under[k] * under.a * (1 - top.a)) / a : 0);
    return { r: mix('r'), g: mix('g'), b: mix('b'), a };
  };
  const light = ({ r, g, b }) => [r, g, b].map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (one, two) => (Math.max(light(one), light(two)) + 0.05) / (Math.min(light(one), light(two)) + 0.05);
  const coveringPseudo = (el) => ['::before', '::after'].some((pseudo) => {
    const s = getComputedStyle(el, pseudo);
    if (s.content === 'none' || !/absolute|fixed/.test(s.position) || +s.opacity === 0 || /^matrix\(0,/.test(s.transform)) return false;
    return (s.backgroundImage !== 'none' || parse(s.backgroundColor).a > 0) && parseFloat(s.width) * parseFloat(s.height) > el.offsetWidth * el.offsetHeight * 0.5;
  });
  /** Trộn chữ và nền từ phần tử lên gốc; opacity của mỗi tổ tiên áp cho cả nhóm. unknown = nền không tính được. */
  const paint = (el, css) => {
    let bg = { r: 0, g: 0, b: 0, a: 0 };
    let fg = parse(css);
    let opacity = 1;
    let unknown = '';
    for (let e = el; e; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (!unknown && bg.a < 1 && (s.backgroundImage !== 'none' || coveringPseudo(e))) unknown = 'nền ảnh/gradient/pseudo ở ' + window.__gate.name(e);
      if (!unknown && (s.mixBlendMode !== 'normal' || s.filter !== 'none')) unknown = 'blend/filter ở ' + window.__gate.name(e);
      const own = parse(s.backgroundColor);
      bg = over(bg, own);
      fg = over(fg, own);
      bg.a *= +s.opacity;
      fg.a *= +s.opacity;
      opacity *= +s.opacity;
    }
    const white = { r: 255, g: 255, b: 255, a: 1 };
    return { fg: over(fg, white), bg: over(bg, white), opacity, unknown };
  };
  window.__gate = { parse, over, ratio, paint };
}

function domLib(selector) {
  const CONTROLS = 'a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=link],[role=checkbox],[role=radio],[role=switch],[role=tab],[role=menuitem],[role=option],[role=slider],[tabindex]:not([tabindex="-1"])';
  const name = (el) => {
    const cls = String(el.getAttribute('class') || '').trim().split(/\s+/)[0];
    const label = (el.getAttribute('aria-label') || el.getAttribute('alt') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 24);
    return el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (cls ? '.' + cls : '') + (label ? ` "${label}"` : '');
  };
  const regions = () => [...document.querySelectorAll(selector)];
  const inside = (query) => [...new Set(regions().flatMap((root) => [root, ...root.querySelectorAll('*')]))].filter((el) => el.matches(query));
  const shown = (el) => el.checkVisibility({ checkVisibilityCSS: true, visibilityProperty: true }) && el.getClientRects().length > 0;
  /** Ẩn trực quan có chủ ý (chỉ dành cho trình đọc màn hình), tính cả tổ tiên. */
  const srOnly = (el) => {
    for (let e = el; e && e !== document.body; e = e.parentElement) {
      const s = getComputedStyle(e);
      const box = e.getBoundingClientRect();
      if (/absolute|fixed/.test(s.position) && s.overflowX !== 'visible' && box.width <= 1 && box.height <= 1) return true;
      if (/inset\((50|100)%/.test(s.clipPath) || /^rect\((0|1)px,? (0|1)px,? (0|1)px,? (0|1)px\)/.test(s.clip)) return true;
    }
    return false;
  };
  const center = (el) => el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
  const texts = (root) => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const found = [];
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (node.textContent.trim() && !node.parentElement.closest('script,style,noscript,option') && shown(node.parentElement) && !srOnly(node.parentElement)) found.push(node);
    }
    return found;
  };
  const rects = (node) => { const range = document.createRange(); range.selectNodeContents(node); return [...range.getClientRects()].filter((r) => r.width > 0); };
  Object.assign(window.__gate, { CONTROLS, name, regions, inside, shown, srOnly, center, texts, rects });
}

/** Ghi layout-shift, LCP, khung hình dài từ lúc bắt đầu tải; theo dõi chiều cao vùng để biết ai gây dịch chuyển. */
function observeLib(selector) {
  const gate = Object.assign(window.__gate, { shifts: [], frames: [], resizes: [], lcp: null });
  const watch = (type, onEntry) => {
    if (PerformanceObserver.supportedEntryTypes.includes(type)) new PerformanceObserver((list) => list.getEntries().forEach(onEntry)).observe({ type, buffered: true });
  };
  watch('layout-shift', (e) => {
    if (e.hadRecentInput) return;
    const nodes = (e.sources || []).map((s) => s.node).filter(Boolean);
    const inRegion = nodes.some((n) => gate.regions().some((root) => root !== n && root.contains(n)));
    gate.shifts.push({ time: e.startTime, value: e.value, inRegion, nodes: nodes.map((n) => gate.name(n.nodeType === 1 ? n : n.parentElement || document.body)) });
  });
  watch('largest-contentful-paint', (e) => { gate.lcp = e; });
  watch('long-animation-frame', (e) => gate.frames.push({ duration: e.duration, scripts: e.scripts.map((s) => ({ url: s.sourceURL, duration: s.duration })) }));
  const heights = new Map();
  const sizes = new ResizeObserver((entries) => entries.forEach(({ target, contentRect }) => {
    if (heights.has(target) && Math.abs(heights.get(target) - contentRect.height) > 1) gate.resizes.push(performance.now());
    heights.set(target, contentRect.height);
  }));
  const find = () => {
    const found = document.querySelectorAll(selector);
    if (!found.length) return requestAnimationFrame(find);
    found.forEach((root) => sizes.observe(root));
    if (sessionStorage.getItem('gate-scroll')) found[0].scrollIntoView({ block: 'start', behavior: 'instant' });
  };
  requestAnimationFrame(find);
}

/* ---------- Các cổng ---------- */
async function gateLcp({ page, html }) {
  const found = await page.evaluate((source) => {
    const { lcp, name, regions } = window.__gate;
    if (!lcp || !lcp.element) return null;
    const el = lcp.element;
    const server = new DOMParser().parseFromString(source, 'text/html'); // nội dung <template> không nằm trong cây này
    server.querySelectorAll('script,style,noscript').forEach((n) => n.remove());
    const squash = (s) => s.replace(/\s+/g, ' ').trim();
    const file = lcp.url ? new URL(lcp.url).pathname.split('/').pop() : '';
    const fromServer = file
      ? [...server.querySelectorAll('img,source,video,image,[style]')].some((n) => [...n.attributes].some((a) => a.value.includes(file)))
      : squash(server.body.textContent).includes(squash(el.textContent).slice(0, 40));
    return { el: name(el), inRegion: regions().some((r) => r.contains(el)), loading: el.getAttribute('loading') || '-', priority: el.getAttribute('fetchpriority') || '-', isImage: el.tagName === 'IMG', fromServer };
  }, html);
  if (!found) return skip('trình duyệt không báo phần tử LCP');
  const fails = [];
  if (found.inRegion && found.isImage && found.loading === 'lazy') fails.push(found.el + ' loading=lazy');
  if (found.inRegion && !found.fromServer) fails.push(found.el + ' không có trong HTML máy chủ');
  return verdict({ measure: `${found.inRegion ? 'trong' : 'ngoài'} vùng, loading=${found.loading}, fetchpriority=${found.priority}`, limit: 'không lazy, có sẵn trong HTML', fails, info: found.el });
}

async function gateDom({ page }) {
  const d = await page.evaluate(() => {
    const { regions, name } = window.__gate;
    const depth = (root) => { let max = 0; const walk = (el, n) => { max = Math.max(max, n); for (const c of el.children) walk(c, n + 1); }; walk(root, 1); return max; };
    const byId = {};
    document.querySelectorAll('[id]').forEach((el) => (byId[el.id] = byId[el.id] || []).push(el));
    const twice = Object.values(byId).filter((els) => els[0].id && els.length > 1);
    const mine = (els) => els.some((el) => regions().some((r) => r.contains(el)));
    const label = (els) => `id trùng ×${els.length}: ${name(els[0])}`;
    return {
      regions: regions().map((r) => [r.querySelectorAll('*').length + 1, depth(r)]),
      page: [document.querySelectorAll('*').length, depth(document.documentElement)],
      inside: twice.filter(mine).map(label), outside: twice.filter((els) => !mine(els)).map(label),
    };
  });
  const warns = d.outside.map((s) => s + ' (ngoài vùng)');
  if (d.page[0] > 1500 || d.page[1] > 32) warns.push(`trang ${d.page[0]} node, sâu ${d.page[1]} (> 1.500 hoặc > 32)`);
  return verdict({ measure: `vùng ${d.regions.map(([n, deep]) => `${n} node/sâu ${deep}`).join(', ')}; trang ${d.page[0]}/${d.page[1]}`, limit: '0 id trùng', fails: d.inside, warns });
}

async function gateAxe({ page, selector, settle }) {
  const scan = (rules) => { const axe = new AxeBuilder({ page }).include(selector); return (rules ? axe.withRules(rules) : axe.withTags(AXE_TAGS)).analyze(); };
  const flat = (result) => result.violations.flatMap((v) => v.nodes.map((n) => ({ rule: v.id, key: JSON.stringify(n.target), target: n.target })));
  const first = flat(await scan());
  const fails = [];
  const warns = [];
  for (const [index, hit] of first.entries()) {
    const label = `${hit.rule}: ${[hit.target].flat(3).join(' ')}`;
    if (index < MAX_REMEASURE) { // đo lại ở vị trí nghỉ: cả vùng, một luật, để luật theo ngữ cảnh (heading-order) không sạch giả
      await page.locator([hit.target[0]].flat()[0]).first().evaluate((el) => window.__gate.center(el)).catch(() => {});
      await settle(page);
      const again = flat(await scan([hit.rule]));
      if (!again.some((n) => n.key === hit.key)) { warns.push(label + ' (artifact đo: sạch ở vị trí nghỉ)'); continue; }
    }
    fails.push(label);
  }
  return verdict({ measure: `${fails.length} vi phạm`, limit: '0', fails, warns });
}

/** Trong trang: lớp nằm sau chữ mà không phải tổ tiên (ảnh, tấm phủ đặt tuyệt đối). '' = không có. */
function backdropLib() {
  const { rects, name, parse, center } = window.__gate;
  window.__gate.behind = (el, node) => {
    center(el);
    const measureBox = () => (node ? rects(node)[0] : el.getBoundingClientRect());
    let box = measureBox();
    if (!box) return 'không có hộp chữ';
    const dx = box.x + box.width / 2 - innerWidth / 2;
    const dy = box.y + box.height / 2 - innerHeight / 2;
    if (Math.abs(dx) > innerWidth / 2 || Math.abs(dy) > innerHeight / 2) { // phần tử lớn hơn màn hình: giữa phần tử không phải chỗ có chữ
      scrollBy({ left: dx, top: dy, behavior: 'instant' });
      box = measureBox();
    }
    const stack = document.elementsFromPoint(box.x + box.width / 2, box.y + box.height / 2);
    if (!stack.includes(el)) return 'chữ bị cắt hoặc ngoài màn hình';
    for (const layer of stack.slice(stack.indexOf(el))) {
      const s = getComputedStyle(layer);
      const filled = parse(s.backgroundColor).a;
      if (layer.contains(el)) { if (filled === 1) return ''; continue; }
      if (/^(img|video|canvas|iframe|svg|picture)$/i.test(layer.tagName) || s.backgroundImage !== 'none' || filled > 0) return 'nằm trên ' + name(layer);
    }
    return '';
  };
}

async function gateContrast({ page }) {
  await page.evaluate(backdropLib);
  const rows = await page.evaluate(() => {
    const { regions, texts, inside, shown, srOnly, paint, ratio, behind, name } = window.__gate;
    const all = document.createElement('style'); // elementsFromPoint bỏ qua pointer-events: none
    all.textContent = '*{pointer-events:auto!important}';
    document.head.append(all);
    const seen = new Set();
    const items = regions().flatMap(texts).map((node) => ({ node, el: node.parentElement })).filter(({ el }) => !el.closest('svg,select') && !seen.has(el) && seen.add(el));
    const fields = inside('select,textarea,input:not([type=checkbox],[type=radio],[type=range],[type=hidden],[type=color],[type=file],[type=image])').filter((el) => shown(el) && !srOnly(el) && (el.value || el.placeholder));
    const out = [...items, ...fields.map((el) => ({ el, pseudo: el.value ? null : '::placeholder' }))].map(({ node, el, pseudo }) => {
      if (el.closest(':disabled,[aria-disabled=true]')) return null;
      const s = getComputedStyle(el, pseudo);
      const { fg, bg, opacity, unknown } = paint(el, s.color);
      if (opacity === 0) return null;
      const size = parseFloat(s.fontSize);
      const need = size >= 24 || (size >= 18.66 && +s.fontWeight >= 700) ? 3 : 4.5;
      return { el: name(el) + (pseudo || ''), ratio: Math.floor(ratio(fg, bg) * 100) / 100, need, unknown: unknown || behind(el, node) };
    }).filter(Boolean);
    all.remove();
    return out;
  });
  if (!rows.length) return skip('vùng không có chữ');
  const known = rows.filter((r) => !r.unknown);
  const fails = known.filter((r) => r.ratio < r.need).map((r) => `${r.el} ${r.ratio}:1 < ${r.need}`);
  const lowest = known.length ? Math.min(...known.map((r) => r.ratio)) + ':1' : 'không tính được';
  return verdict({ measure: `thấp nhất ${lowest} (${known.length}/${rows.length} chữ)`, limit: '4,5:1; chữ lớn 3:1', fails, skips: rows.filter((r) => r.unknown).map((r) => `${r.el}: ${r.unknown}`) });
}

async function gateTarget({ page }) {
  const rows = await page.evaluate(() => {
    const { CONTROLS, inside, shown, srOnly, center, name } = window.__gate;
    const boxOf = (el) => [el, ...(el.labels || [])].filter((e) => shown(e) && !srOnly(e)).map((e) => e.getBoundingClientRect()).sort((a, b) => b.width * b.height - a.width * a.height)[0];
    const reach = (el, half) => { // vùng bấm nới bằng pseudo không nằm trong hộp của phần tử
      center(el);
      const b = boxOf(el);
      return [[-half, 0], [half, 0], [0, -half], [0, half]].every(([dx, dy]) => { const hit = document.elementFromPoint(b.x + b.width / 2 + dx, b.y + b.height / 2 + dy); return hit && el.contains(hit); });
    };
    const under = (el, size) => { const b = boxOf(el); return (b.width < size - 0.5 || b.height < size - 0.5) && !reach(el, size / 2 - 0.5); };
    const inline = (el) => getComputedStyle(el).display === 'inline' && el.parentElement.textContent.trim().length > el.textContent.trim().length && !el.closest('nav');
    const usable = (el) => shown(el) && !el.closest(':disabled,[inert]') && boxOf(el);
    const everything = [...document.querySelectorAll(CONTROLS)].filter(usable);
    const crowded = (el) => { // WCAG 2.5.8: vòng tròn 24 px quanh tâm không chạm mục tiêu khác
      const b = boxOf(el); const x = b.x + b.width / 2; const y = b.y + b.height / 2;
      return everything.some((other) => {
        if (other === el || other.contains(el) || el.contains(other)) return false;
        const o = boxOf(other);
        const small = o.width < 24 || o.height < 24;
        return Math.hypot(Math.max(o.left - x, 0, x - o.right), Math.max(o.top - y, 0, y - o.bottom)) < 12 || (small && Math.hypot(o.x + o.width / 2 - x, o.y + o.height / 2 - y) < 24);
      });
    };
    return inside(CONTROLS).filter(usable).map((el) => {
      const b = boxOf(el);
      const level = inline(el) ? 'ok' : under(el, 24) && crowded(el) ? 'fail' : under(el, 44) ? 'warn' : 'ok';
      return { level, side: Math.round(Math.min(b.width, b.height)), label: `${name(el)} ${Math.round(b.width)}×${Math.round(b.height)}` };
    });
  });
  if (!rows.length) return skip('vùng không có điều khiển');
  const pick = (level) => rows.filter((r) => r.level === level).map((r) => r.label);
  return verdict({ measure: `${rows.length} điều khiển, cạnh nhỏ nhất ${Math.min(...rows.map((r) => r.side))} px`, limit: '24×24 hoặc đủ khoảng cách', fails: pick('fail'), warns: pick('warn').map((s) => s + ' < 44') });
}

/** Trong trang: cuộn ngang và chữ bị cắt. Trượt ẩn/hiện của carousel, vùng aria-hidden và line-clamp không tính là lỗi. */
function readReflow() {
  const { regions, inside, texts, rects, shown, srOnly, name } = window.__gate;
  const root = document.documentElement;
  const wide = root.scrollWidth - root.clientWidth;
  const clip = (value) => /hidden|clip/.test(value);
  const cut = { fails: [], warns: [] };
  for (const box of inside('*')) {
    const s = getComputedStyle(box);
    const x = clip(s.overflowX) && box.scrollWidth > box.clientWidth + 1;
    const y = clip(s.overflowY) && box.scrollHeight > box.clientHeight + 1;
    if ((!x && !y) || !shown(box) || srOnly(box) || box.matches('input,textarea,select,svg,html,body')) continue;
    const b = box.getBoundingClientRect();
    const nodes = texts(box).filter((n) => { const item = n.parentElement.closest('[aria-roledescription=slide],[data-slide],[inert],[aria-hidden=true]'); return !item || item === box || !box.contains(item); }).map(rects);
    const inX = (r) => r.right > b.left + 1 && r.left < b.right - 1;
    const inY = (r) => r.bottom > b.top + 1 && r.top < b.bottom - 1;
    const cutX = x && nodes.some((list) => list.some((r) => inX(r) && (r.right > b.right + 1 || r.left < b.left - 1)));
    const outY = (r) => inX(r) && (r.bottom > b.bottom + r.height / 4 || r.top < b.top - r.height / 4);
    const cutY = y && nodes.flat().some((r) => inY(r) && inX(r)) && nodes.flat().some(outY);
    if (cutX || cutY) cut[s.webkitLineClamp !== 'none' && !cutX ? 'warns' : 'fails'].push(`${name(box)} cắt chữ ${cutX ? `ngang +${box.scrollWidth - box.clientWidth}` : `dọc +${box.scrollHeight - box.clientHeight}`} px`);
  }
  if (wide > 1) {
    const past = inside('*').filter((el) => shown(el) && el.getBoundingClientRect().right > root.clientWidth + 1);
    const old = regions().map((r) => r.style.display);
    regions().forEach((r) => { r.style.display = 'none'; });
    const without = root.scrollWidth - root.clientWidth;
    regions().forEach((r, i) => { r.style.display = old[i]; });
    if (without < wide) cut.fails.push(`cuộn ngang +${wide} px do ${past.length ? name(past[past.length - 1]) : 'vùng'}`);
    else cut.warns.push(`trang cuộn ngang +${wide} px do phần ngoài vùng`);
  }
  return { ...cut, wide };
}

async function gateReflow({ page, width, first, settle }) {
  const fails = [];
  const warns = [];
  const measure = [];
  const read = async (label) => {
    const r = await page.evaluate(readReflow);
    measure.push(`${label}: cuộn ngang ${r.wide} px, ${r.fails.length} lỗi`);
    fails.push(...r.fails.map((s) => `[${label}] ${s}`));
    warns.push(...r.warns.map((s) => `[${label}] ${s}`));
  };
  await read(String(width));
  if (first) { // chữ 200 % chỉ có nghĩa ở 375, đo một lần cho cả lệnh
    const { height } = page.viewportSize();
    await page.setViewportSize({ width: 375, height });
    await page.evaluate(() => { const root = document.documentElement; root.style.setProperty('font-size', parseFloat(getComputedStyle(root).fontSize) * 2 + 'px', 'important'); });
    await settle(page);
    await read('375 chữ 200%');
    await page.evaluate(() => document.documentElement.style.removeProperty('font-size'));
    await page.setViewportSize({ width, height });
    await settle(page);
  }
  return verdict({ measure: measure.join('; '), limit: '0', fails, warns });
}

async function gateImages({ page }) {
  const rows = await page.evaluate(async () => {
    const { inside, shown, center, name } = window.__gate;
    const late = (promise) => Promise.race([promise.catch(() => {}), new Promise((done) => setTimeout(done, 4000))]);
    const held = (el) => {
      if (el.hasAttribute('width') && el.hasAttribute('height')) return true;
      for (let e = el, i = 0; e && i < 4; e = e.parentElement, i += 1) if (/\d/.test(getComputedStyle(e).aspectRatio)) return true;
      return /absolute|fixed/.test(getComputedStyle(el).position);
    };
    const density = async (img) => { // số pixel thật của file, vì naturalWidth đã chia theo sizes/mật độ
      const raw = new Image();
      raw.src = img.currentSrc;
      await late(raw.decode());
      const box = { w: img.clientWidth * devicePixelRatio, h: img.clientHeight * devicePixelRatio };
      const scale = [box.w / raw.naturalWidth, box.h / raw.naturalHeight];
      const fit = getComputedStyle(img).objectFit;
      const asked = +new URL(img.currentSrc, location.href).searchParams.get('width');
      return { times: 1 / (fit === 'cover' ? Math.max(...scale) : fit === 'contain' ? Math.min(...scale) : scale[0]), smallSource: asked > raw.naturalWidth };
    };
    const out = [];
    for (const el of inside('img,video,iframe')) {
      const row = { el: name(el), fails: [], warns: [], times: null };
      out.push(row);
      if (!held(el)) row.fails.push('thiếu width/height hoặc aspect-ratio');
      if (el.tagName !== 'IMG') continue;
      if (!el.hasAttribute('alt')) row.fails.push('thiếu alt');
      if (!shown(el) || !el.clientWidth) continue;
      center(el);
      if (!el.complete) await late(new Promise((done) => { el.onload = el.onerror = done; }));
      if (!el.naturalWidth) { row.fails.push('ảnh không tải được'); continue; }
      if (/\.svg(\?|$)|^data:image\/svg/.test(el.currentSrc)) continue;
      const { times, smallSource } = await density(el);
      row.times = Math.round(times * 100) / 100;
      if (row.times < 0.97 && smallSource) row.warns.push(`ảnh gốc nhỏ, chỉ ${row.times} lần pixel cần`);
      else if (row.times < 0.97 || row.times > 1.5) row.fails.push(`tải ${row.times} lần pixel cần`);
    }
    return { out, high: [...document.querySelectorAll('img[fetchpriority=high]')].map(name) };
  });
  const list = (kind) => rows.out.flatMap((r) => r[kind].map((s) => `${r.el} ${s}`));
  const fails = list('fails');
  if (rows.high.length > 1) fails.push(`${rows.high.length} ảnh fetchpriority=high trên trang: ${rows.high.join(', ')}`);
  if (!rows.out.length && !fails.length) return skip('vùng không có ảnh');
  const times = rows.out.map((r) => r.times).filter(Boolean);
  return verdict({ measure: `${rows.out.length} ảnh, tải ${times.length ? `${Math.min(...times)}–${Math.max(...times)}` : '-'} lần pixel cần, ${rows.high.length} high`, limit: 'có kích thước, alt; 1–1,5 lần; ≤ 1 high', fails, warns: list('warns') });
}

/** Trong trang: chuẩn bị đo focus. Ghi kiểu lúc nghỉ của điều khiển và các phần tử có thể mang dấu hiệu thay nó. */
function focusLib() {
  const { CONTROLS, regions, shown, srOnly, paint, parse, over, ratio, name } = window.__gate;
  const KEYS = ['outlineStyle', 'outlineWidth', 'outlineColor', 'boxShadow', 'backgroundColor', 'color', 'borderTopColor', 'borderBottomColor', 'borderTopWidth', 'borderBottomWidth', 'textDecorationLine', 'content', 'opacity'];
  const groups = new Set();
  const tabbable = (el) => shown(el) && el.tabIndex >= 0 && !el.closest(':disabled,[inert]') && !(el.type === 'radio' && el.name && (groups.has(el.name + el.form?.id) || !groups.add(el.name + el.form?.id)));
  const lists = regions().map((root) => [root, ...root.querySelectorAll('*')].filter((el) => el.matches(CONTROLS) && tabbable(el)));
  const carriers = (el) => {
    const parents = [];
    for (let e = el.parentElement; e && e.querySelectorAll(CONTROLS).length === 1; e = e.parentElement) parents.push(e);
    return [el, ...(el.labels || []), ...(el.nextElementSibling ? [el.nextElementSibling] : []), ...el.children, ...parents.slice(0, 3)];
  };
  const snap = (el) => carriers(el).flatMap((e) => [null, '::before', '::after'].map((pseudo) => { const s = getComputedStyle(e, pseudo); return { e, pseudo, ...Object.fromEntries(KEYS.map((k) => [k, s[k]])) }; }));
  const signals = (was, now) => {
    if (now.pseudo && now.content === 'none') return false;
    const back = [paint(now.e, 'transparent'), paint(now.e.parentElement || now.e, 'transparent')];
    const clear = (css) => back.some((p) => p.unknown || ratio(over(parse(css), p.bg), p.bg) >= 3);
    const moved = (k) => was[k] !== now[k];
    const recolored = (k) => moved(k) && ratio(over(parse(was[k]), back[1].bg), over(parse(now[k]), back[1].bg)) >= 3;
    if (now.outlineStyle !== 'none' && parseFloat(now.outlineWidth) >= 1 && ['outlineStyle', 'outlineWidth', 'outlineColor'].some(moved) && (now.outlineStyle === 'auto' || clear(now.outlineColor))) return true;
    if (moved('boxShadow') && (now.boxShadow.match(/[a-z-]+\([^)]*\)/g) || []).some(clear)) return true;
    if (now.pseudo && +was.opacity < 0.1 && +now.opacity > 0.5) return true;
    return ['backgroundColor', 'color', 'borderTopColor', 'borderBottomColor'].some(recolored) || ['borderTopWidth', 'borderBottomWidth'].some((k) => parseFloat(now[k]) > parseFloat(was[k])) || (moved('textDecorationLine') && now.textDecorationLine !== 'none');
  };
  const covered = (el) => {
    const target = srOnly(el) || +getComputedStyle(el).opacity === 0 ? (el.labels || [])[0] || el.nextElementSibling || el : el;
    const b = target.getBoundingClientRect();
    const spots = [0.1, 0.5, 0.9].flatMap((fx) => [0.15, 0.5, 0.85].map((fy) => document.elementFromPoint(b.x + b.width * fx, b.y + b.height * fy)));
    if (spots.every((hit) => !hit)) return 'nằm ngoài màn hình khi có focus';
    if (spots.some((hit) => hit && (target.contains(hit) || hit.contains(target)))) return '';
    let bar = spots.find(Boolean);
    while (bar && !/fixed|sticky/.test(getComputedStyle(bar).position)) bar = bar.parentElement;
    return !bar || /preview-bar|shopify-pc__/.test(bar.id) ? '' : 'bị che hết bởi ' + name(bar);
  };
  const rest = new Map(lists.flat().map((el) => [el, snap(el)]));
  const visited = new Set();
  Object.assign(window.__gate, { focus: { lists, rest, visited, snap, signals, covered } });
  return lists.map((list) => list.length);
}

/** Trong trang: kiểm phần tử đang có focus. */
async function readFocus(index) {
  const { focus, regions, name } = window.__gate;
  const el = document.activeElement;
  if (!el || !regions()[index].contains(el)) return { left: true };
  if (focus.visited.has(el)) return { left: true };
  focus.visited.add(el);
  const finite = document.getAnimations().filter((a) => a.effect?.getComputedTiming().endTime !== Infinity);
  await Promise.race([Promise.all(finite.map((a) => a.finished.catch(() => {}))), new Promise((done) => setTimeout(done, 1000))]);
  if (!focus.rest.has(el)) return {};
  const rest = focus.rest.get(el);
  const marked = focus.snap(el).some((now, i) => rest[i] && rest[i].e === now.e && focus.signals(rest[i], now));
  const problems = [marked ? '' : 'không có dấu hiệu focus nhìn thấy', focus.covered(el)].filter(Boolean);
  return { problems: problems.map((p) => `${name(el)} ${p}`) };
}

async function gateFocus({ page, browserName }) {
  const counts = await page.evaluate(focusLib);
  const total = counts.reduce((sum, n) => sum + n, 0);
  if (!total) return skip('vùng không có điều khiển nhận focus');
  const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab'; // WebKit: Tab thường bỏ qua link
  const fails = [];
  for (const [index, count] of counts.entries()) {
    if (!count) continue;
    const start = () => page.evaluate((i) => window.__gate.focus.lists[i][0].focus({ preventScroll: true }), index);
    await start();
    await page.keyboard.press(tab.replace('Tab', 'Shift+Tab'));
    await page.keyboard.press(tab);
    if (!(await page.evaluate((i) => window.__gate.focus.lists[i][0] === document.activeElement, index))) await start();
    for (let step = 0; step < count + 10; step += 1) {
      const result = await page.evaluate(readFocus, index);
      if (result.left) break;
      fails.push(...(result.problems || []));
      await page.keyboard.press(tab);
    }
  }
  const missed = await page.evaluate(() => { const { focus, name } = window.__gate; return focus.lists.flat().filter((el) => !focus.visited.has(el)).map((el) => name(el) + ' Tab không tới được'); });
  return verdict({ measure: `${total - missed.length}/${total} điều khiển Tab tới, ${fails.length} lỗi`, limit: 'thấy được, không bị che hết', fails: [...fails, ...missed] });
}

async function gateCls({ page, browserName, load }) {
  if (browserName !== 'chromium') return skip('layout-shift chỉ có ở Chromium');
  const read = async (scroll) => {
    await load({ blockFonts: true, scroll });
    return page.evaluate(() => {
      const { shifts, resizes, regions } = window.__gate;
      const own = shifts.filter((s) => s.inRegion || resizes.some((time) => Math.abs(time - s.time) < 100));
      const sum = (list) => list.reduce((total, s) => total + s.value, 0);
      return { page: sum(shifts), region: sum(own), own: own.flatMap((s) => s.nodes), all: shifts.flatMap((s) => s.nodes), below: regions().some((r) => r.getBoundingClientRect().bottom > innerHeight) };
    });
  };
  const top = await read(false);
  const near = top.below ? await read(true) : top; // trình duyệt chỉ ghi dịch chuyển trong màn hình
  const region = Math.max(top.region, near.region);
  const fails = [];
  if (region > CLS_REGION) fails.push('trong vùng: ' + [...new Set([...top.own, ...near.own])].slice(0, 3).join(', '));
  if (top.page > CLS_PAGE) fails.push('cả trang: ' + [...new Set(top.all)].slice(0, 3).join(', '));
  return verdict({ measure: `vùng ${region.toFixed(4)}, trang ${top.page.toFixed(4)}`, limit: `vùng ≤ ${CLS_REGION}, trang ≤ ${CLS_PAGE}`, fails });
}

async function gateLongtask({ page, browserName, load }) {
  if (browserName !== 'chromium') return skip('long-animation-frame chỉ có ở Chromium');
  const isTheme = (url) => /\/(compiled_)?assets\/[^/?]+\.js/.test(url) && !/shopifycloud|\/extensions\//.test(url);
  const read = async () => {
    await load({ cpu: 4 });
    const frames = await page.evaluate(() => window.__gate.frames);
    const scripts = frames.flatMap((f) => f.scripts).filter((s) => s.duration > LONG_TASK_MS).map((s) => ({ ms: Math.round(s.duration), file: s.url.split('?')[0].split('/').pop() || '(không rõ nguồn)', theme: isTheme(s.url) }));
    return { theme: scripts.filter((s) => s.theme), other: scripts.filter((s) => !s.theme), longest: Math.round(Math.max(0, ...frames.map((f) => f.duration))) };
  };
  let run = await read();
  if (run.theme.length) { const again = await read(); if (again.theme.length < run.theme.length) run = again; } // loại lượt nhiễu
  const label = (s) => `${s.file} ${s.ms} ms`;
  return verdict({ measure: `${run.theme.length} tác vụ của theme, khung dài nhất ${run.longest} ms (CPU ×4)`, limit: `≤ ${LONG_TASK_MS} ms`, fails: run.theme.map(label), info: run.other.length ? 'không phải theme: ' + run.other.map(label).join(', ') : '' });
}

// Thứ tự có nghĩa: lcp đọc trước khi cuộn; cls và longtask tải lại trang nên đứng cuối.
const GATES = { lcp: gateLcp, dom: gateDom, axe: gateAxe, contrast: gateContrast, target: gateTarget, reflow: gateReflow, images: gateImages, focus: gateFocus, cls: gateCls, longtask: gateLongtask };

/* ---------- Mở trang ---------- */
function serve(handler) {
  return new Promise((done) => { const server = http.createServer(handler).listen(0, '127.0.0.1', () => done({ server, origin: `http://127.0.0.1:${server.address().port}` })); });
}

function serveFolder(folder) {
  return serve((req, res) => {
    const name = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const local = nodePath.join(folder, name);
    const file = [local, name.startsWith('/assets/') ? nodePath.join(THEME_ASSETS, nodePath.basename(name)) : ''].find((f) => f && fs.existsSync(f) && fs.statSync(f).isFile());
    if (!file) { res.writeHead(name === '/favicon.ico' ? 204 : 404); return res.end(); }
    res.writeHead(200, { 'content-type': TYPES[nodePath.extname(file).toLowerCase()] || 'application/octet-stream' });
    return fs.createReadStream(file).pipe(res);
  });
}

async function resolveTarget(target) {
  if (/^https?:/.test(target)) {
    const url = new URL(target);
    if (!/^(127\.0\.0\.1|localhost)$/.test(url.hostname)) throw new EnvError('chỉ nhận http://127.0.0.1 hoặc đường dẫn cửa hàng bắt đầu bằng /');
    if (!PROXY_PORTS.includes(url.port)) return { url: target };
    process.env.QA_BASE = url.origin; // đặt trước khi nạp preview.cjs
    return { path: url.pathname + url.search };
  }
  if (target.startsWith('/')) return { path: target };
  if (/\.html?$/i.test(target) && fs.existsSync(target)) {
    const { server, origin } = await serveFolder(nodePath.dirname(nodePath.resolve(target)));
    return { url: `${origin}/${encodeURIComponent(nodePath.basename(target))}`, server };
  }
  throw new EnvError(`không hiểu đích "${target}" (Git Bash đổi /đường-dẫn: đặt MSYS_NO_PATHCONV=1)`);
}

async function openPage(where, { browserName, width, selector }) {
  const viewport = { width, height: width < 768 ? 812 : 900 };
  const contextOptions = { deviceScaleFactor: width < 768 ? 2 : 1 };
  if (where.url) {
    const browser = await pw[browserName].launch();
    const context = await browser.newContext({ viewport, ...contextOptions });
    const page = await context.newPage();
    return { browser, context, page, go: () => page.goto(where.url, { waitUntil: 'load' }) };
  }
  const { openPreview, safeGoto, STORE, QA_BASE, THEME_ID } = require('./preview.cjs');
  const opened = await openPreview({ path: where.path, browserName, viewport, contextOptions, noPopup: !/newsletter/.test(selector) });
  const url = STORE + where.path + (QA_BASE ? '' : `${where.path.includes('?') ? '&' : '?'}preview_theme_id=${THEME_ID}`);
  return { ...opened, go: () => safeGoto(opened.page, url, { waitUntil: 'load' }) };
}

/** Tải lại trang rồi chắc chắn đang đo đúng trang và vùng có thật; sai thì ném EnvError. Trả HTML máy chủ. */
async function loadPage({ page, context, go, selector, browserName }, { blockFonts = false, scroll = false, cpu = 1 } = {}) {
  const fonts = /\.(woff2?|ttf|otf)(\?.*)?$/;
  await page.evaluate((on) => (on ? sessionStorage.setItem('gate-scroll', '1') : sessionStorage.removeItem('gate-scroll')), scroll).catch(() => {});
  if (blockFonts) await context.route(fonts, (route) => route.abort());
  const cdp = browserName === 'chromium' ? await context.newCDPSession(page) : null;
  if (cdp) await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  try {
    const response = await go();
    if (!response || response.status() >= 400) throw new EnvError(`trang trả ${response ? response.status() : 'không có phản hồi'}`);
    if (/\/password\/?$/.test(new URL(page.url()).pathname) || (await page.locator('form[action*="/password"] input[type=password]').count())) throw new EnvError('đang ở trang mật khẩu');
    await page.waitForSelector(selector, { state: 'attached', timeout: 5000 }).catch((e) => { throw new EnvError(`selector "${selector}" không khớp phần tử nào (${e.message.split('\n')[0]})`); });
    await page.evaluate(() => Promise.race([document.fonts.ready, new Promise((done) => setTimeout(done, 3000))]));
    await page.waitForTimeout(WATCH_MS);
    if (!(await page.evaluate(() => window.__gate.regions().some((r) => window.__gate.shown(r) && r.getBoundingClientRect().height > 0)))) throw new EnvError(`"${selector}" có trong trang nhưng không hiển thị`);
    return await response.text();
  } finally {
    if (cdp) { await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }).catch(() => {}); await cdp.detach().catch(() => {}); }
    if (blockFonts) await context.unroute(fonts);
  }
}

/* ---------- Chạy và in ---------- */
function print(result) {
  const few = (list) => list.slice(0, 4).join('; ') + (list.length > 4 ? `; +${list.length - 4}` : '');
  const { status, gate, width, measure, limit, fails, skips, warns, info } = result;
  const items = [few(fails), skips.length ? 'chưa đo: ' + few(skips) : '', info].filter(Boolean).join(' · ');
  console.log(`${status} ${gate}@${width} ${measure} | ${limit} | ${items || '-'}`);
  if (warns.length) console.log(`  WARN ${gate}@${width} ${few(warns)}`);
}

async function measureWidth(where, options, width, first) {
  const { settle } = require('./preview.cjs');
  const opened = await openPage(where, { ...options, width });
  const { page, context, browser } = opened;
  const ctx = { ...opened, ...options, width, first, settle };
  ctx.load = (how) => loadPage(ctx, how);
  const results = [];
  // Trang sập thì một số lệnh Playwright chờ mãi không trả lỗi: đua với sự kiện crash để luôn thoát 2 và nói rõ đang ở cổng nào.
  let current = 'tải trang';
  const crashed = new Promise((_, reject) => { page.on('crash', () => reject(new EnvError(`trang sập (Page crashed) ở ${current}@${width}`))); });
  const measureAll = async () => {
    await context.addInitScript(colorLib);
    await context.addInitScript(domLib, options.selector);
    await context.addInitScript(observeLib, options.selector);
    ctx.html = await ctx.load();
    for (const gate of options.gates) {
      current = gate;
      await page.evaluate(() => { document.activeElement?.blur?.(); scrollTo({ top: 0, left: 0, behavior: 'instant' }); });
      if (!['cls', 'longtask', 'lcp'].includes(gate)) await settle(page);
      const started = Date.now();
      const result = { gate, width, ...(await GATES[gate](ctx)), ms: 0 };
      result.ms = Date.now() - started;
      results.push(result);
      if (!options.quiet) print(result);
    }
  };
  try { await Promise.race([measureAll(), crashed]); } finally { await browser.close(); }
  return results;
}

/** Trả { code, results, error }; không tự thoát để selftest gọi lại được. */
async function run(target, options) {
  let where;
  const results = [];
  try {
    where = await resolveTarget(target);
    for (const [index, width] of options.widths.entries()) results.push(...(await measureWidth(where, options, width, index === 0)));
    if (results.every((r) => r.status === 'SKIP')) throw new EnvError('không cổng nào đo được');
    return { code: results.some((r) => r.status === 'FAIL') ? 1 : 0, results };
  } catch (error) {
    return { code: 2, results, error: error.message.split('\n')[0] };
  } finally { if (where?.server) where.server.close(); }
}

/* ---------- Tự kiểm ---------- */
const CARD = (id, extra = '') => `<section class="region" aria-labelledby="t${id}"><h2 id="t${id}">Card ${id}</h2><p class="copy">Plain readable copy</p>
<img src="/img/300x200.bmp" srcset="/img/300x200.bmp 1x, /img/600x400.bmp 2x" width="300" height="200" alt="Product ${id}"${extra}><p><button class="btn" type="button">Add ${id}</button> <a class="btn" href="#t${id}">View ${id}</a></p>
<label for="q${id}">Quantity</label> <input class="btn" id="q${id}" value="1"><!--slot${id}--></section>`;
const GOOD = `<!doctype html><html lang="en"><head><title>Gate</title><meta name="viewport" content="width=device-width"><link rel="icon" href="data:,"><style>body{margin:0;font:1rem/1.5 Arial;color:#111;background:#fff}img{display:block;width:300px;height:200px}.btn{display:inline-block;min-width:44px;min-height:44px;box-sizing:border-box}:focus-visible{outline:2px solid #111;outline-offset:2px}</style></head><body><main><h1>Shop</h1>${CARD(1, ' fetchpriority="high"')}${CARD(2)}</main></body></html>`;
const css = (rules) => (html) => html.replace('</style>', rules + '</style>');
const slot = (markup) => (html) => html.replace('<!--slot1-->', markup);
const swap = (from, to) => (html) => html.replace(from, to);
// expect: cổng PHẢI trượt; allow: cổng khác cũng bắt được cùng lỗi (thường là axe); skip: cổng phải SKIP.
// Màn hình đầu của mỗi trang mẫu phải có chữ hoặc ảnh, nếu không trình duyệt không có phần tử LCP để báo.
const CASES = {
  good: { edit: (html) => html },
  'axe-name': { edit: slot('<button class="btn" type="button"></button>'), expect: ['axe'] },
  'contrast-opacity': { edit: css('main{background:#fff}.region{opacity:.45}'), expect: ['contrast'], allow: ['axe', 'focus'] },
  'contrast-image': { edit: css('.region{background:linear-gradient(#fff,#eee)}'), skip: ['contrast'] },
  'contrast-over-img': { edit: slot('<div style="position:relative"><img src="/img/600x400.bmp" width="300" height="200" alt="Look"><b style="position:absolute;top:9px;left:9px">Over</b></div>'), skip: ['contrast'], allow: ['images'] },
  'contrast-wide': { edit: slot('<div style="width:1600px;color:#999">Wide</div>'), expect: ['contrast', 'reflow'], allow: ['axe'] },
  'reflow-200': { edit: slot('<div class="cut" style="width:150px;overflow:hidden;white-space:nowrap">Fits at normal</div>'), expect: ['reflow'] },
  'reflow-200-height': { edit: slot('<div class="cut" style="height:30px;overflow:hidden">One line only here</div>'), expect: ['reflow'] },
  'reflow-scroll': { edit: slot('<div style="width:1600px">Wide</div>'), expect: ['reflow'] },
  'target-20': { edit: slot('<div style="display:flex">' + ['A', 'B'].map((n) => `<button type="button" style="width:20px;height:20px;padding:0">${n}</button>`).join('') + '</div>'), expect: ['target'], allow: ['axe'] },
  'focus-ring': { edit: css('.region a:focus-visible{outline:none}'), expect: ['focus'] },
  'focus-covered': { edit: (html) => css('.bar{position:fixed;inset:0 0 auto;height:500px;background:#eee}')(html).replace('</main>', '</main><div class="bar" aria-hidden="true"></div>'), expect: ['focus'], allow: ['axe', 'lcp'] },
  'images-size': { edit: (html) => swap(' width="300" height="200"', '')(css('img{height:auto}')(html)), expect: ['images'], allow: ['cls'] },
  'images-alt': { edit: swap(' alt="Product 1"', ''), expect: ['images'], allow: ['axe'] },
  'images-heavy': { edit: swap('/img/600x400.bmp 2x', '/img/1200x800.bmp 2x'), expect: ['images'] },
  'images-two-high': { edit: swap('alt="Product 2"', 'alt="Product 2" fetchpriority="high"'), expect: ['images'] },
  'dom-id': { edit: slot('<p id="t2">Same id</p>'), expect: ['dom'], allow: ['axe'] },
  'cls-late': { edit: swap('</main>', '</main><script>setTimeout(()=>document.querySelector(".region h2").insertAdjacentHTML("afterend","<div style=height:200px>Late</div>"),400)</script>'), expect: ['cls'] },
  'cls-below-fold': { edit: (html) => html.replace('<h1>', '<div style="height:2000px"><p>Intro</p></div><h1>').replace('</main>', '</main><script>setTimeout(()=>document.querySelector(".region h2").insertAdjacentHTML("afterend","<div style=height:200px>Late</div>"),400)</script>'), expect: ['cls'] },
  'lcp-lazy': { edit: swap(' fetchpriority="high"', ' loading="lazy"'), expect: ['lcp'] },
  'lcp-script': { edit: (html) => html.replace(/<img [^>]*high">/, '<div id="hero" style="height:200px"></div>').replace('</main>', '</main><script>hero.innerHTML=\'<img src="/img/js1x.bmp" srcset="/img/js2x.bmp 2x" width="300" height="200" alt="Late">\'.replace(/js1x/,"3"+"01x201").replace(/js2x/,"6"+"01x401")</script>'), expect: ['lcp'], allow: ['images'] },
  'longtask-theme': { edit: swap('</main>', '</main><script src="/assets/slow.js" defer></script>'), expect: ['longtask'] },
  'longtask-other': { edit: swap('</main>', '</main><script src="/vendor/slow.js" defer></script>') },
};

const ENV_CASES = { 'selector-0': ['/good', '.missing'], 'selector-sai': ['/good', '..x'], 'vùng-ẩn': ['/hidden', '.region'], 404: ['/none', '.region'], 500: ['/error', '.region'], 'mật-khẩu': ['/locked', 'body'] };

/** Ảnh BMP không nén: Chromium bỏ qua ảnh quá ít byte khi chọn LCP. */
function bitmap(width, height) {
  const row = Math.ceil((width * 3) / 4) * 4;
  const file = Buffer.alloc(54 + row * height, 0x99);
  file.fill(0, 0, 54);
  file.write('BM');
  [[2, file.length], [10, 54], [14, 40], [18, width], [22, height], [34, row * height]].forEach(([at, value]) => file.writeUInt32LE(value, at));
  file.writeUInt16LE(1, 26);
  file.writeUInt16LE(24, 28);
  return file;
}

function selftestServer() {
  return serve((req, res) => {
    const name = decodeURIComponent(req.url.slice(1));
    const send = (status, type, body) => { res.writeHead(status, { 'content-type': type }); res.end(body); };
    const size = name.match(/^img\/(\d+)x(\d+)\.bmp$/);
    if (size) return send(200, 'image/bmp', bitmap(+size[1], +size[2]));
    if (name.endsWith('slow.js')) return send(200, 'text/javascript', 'const end = performance.now() + 120; while (performance.now() < end);');
    if (name === 'hidden') return send(200, TYPES['.html'], css('.region{display:none}')(GOOD));
    if (name === 'error') return send(500, TYPES['.html'], GOOD);
    if (name === 'locked') return send(200, TYPES['.html'], '<form action="/password"><input type="password"></form>');
    return CASES[name] ? send(200, TYPES['.html'], CASES[name].edit(GOOD)) : send(404, TYPES['.html'], GOOD);
  });
}

function judge({ expect = [], allow = [], skip: skipped = [] }, { code, results, error }, browserName) {
  const blind = (gate) => browserName !== 'chromium' && ['cls', 'longtask', 'lcp'].includes(gate);
  const names = (status) => results.filter((r) => r.status === status).map((r) => r.gate);
  const wrong = [];
  if (error) wrong.push('lỗi: ' + error);
  expect.filter((g) => !blind(g) && !names('FAIL').includes(g)).forEach((g) => wrong.push(`${g} đáng FAIL mà không`));
  names('FAIL').filter((g) => !expect.includes(g) && !allow.includes(g)).forEach((g) => wrong.push(`${g} FAIL thừa: ${results.find((r) => r.gate === g).fails[0]}`));
  skipped.filter((g) => !names('SKIP').includes(g)).forEach((g) => wrong.push(`${g} đáng SKIP mà không`));
  names('SKIP').filter((g) => !skipped.includes(g) && !blind(g)).forEach((g) => wrong.push(`${g} SKIP thừa`));
  if (!error && code !== (names('FAIL').length ? 1 : 0)) wrong.push('mã thoát ' + code);
  return { wrong, seen: names('FAIL') };
}

async function selftest(options, only) {
  const { server, origin } = await selftestServer();
  const base = { ...options, selector: '.region', widths: [375], quiet: true };
  const wanted = (name) => !only.length || only.includes(name);
  let bad = 0;
  const report = (name, wrong, note) => { bad += wrong.length ? 1 : 0; console.log(`${wrong.length ? 'SAI ' : 'ĐÚNG'} ${name} ${wrong.join('; ') || note}`); };
  for (const [name, spec] of Object.entries(CASES).filter(([n]) => wanted(n))) {
    const widths = name === 'good' ? [375, 1440] : [375];
    const { wrong, seen } = judge(spec, await run(`${origin}/${name}`, { ...base, widths }), options.browserName);
    report(name, wrong, seen.length ? 'FAIL ở ' + seen.join(', ') : 'không FAIL');
  }
  for (const [name, [path, selector]] of Object.entries(ENV_CASES).filter(([n]) => wanted(n))) {
    const { code, error } = await run(origin + path, { ...base, selector, gates: ['dom'] });
    report('thoát-2 ' + name, code === 2 ? [] : ['mã thoát ' + code], error);
  }
  server.close();
  console.log('SAI ' + bad);
  return bad ? 1 : 0;
}

function readArgs(argv) {
  const flags = {};
  const rest = [];
  for (let i = 0; i < argv.length; i += 1) {
    const [key, value] = argv[i].startsWith('--') ? argv[i].slice(2).split(/=(.*)/s) : [];
    if (key) flags[key] = value ?? argv[(i += 1)]; else rest.push(argv[i]);
  }
  return { flags, rest };
}

async function main() {
  const { flags, rest: [target, selector] } = readArgs(process.argv.slice(2));
  const only = (flags.only || '').split(',').filter(Boolean);
  const browserName = flags.browser || 'chromium';
  const widths = (flags.width || '320,375,1440').split(',').map(Number);
  const isSelftest = target === 'selftest';
  const strange = [...Object.keys(flags).filter((f) => !['browser', 'width', 'only', 'out'].includes(f)), ...(isSelftest ? [] : only.filter((g) => !GATES[g]))];
  if (!target || (!isSelftest && !selector) || strange.length || !['chromium', 'firefox', 'webkit'].includes(browserName) || widths.some((w) => !(w >= 200))) {
    console.error(`Tham số sai${strange.length ? ': ' + strange.join(', ') : ''}. Cổng: ${Object.keys(GATES).join(', ')}. Cách dùng: đầu file gate.cjs`);
    return 2;
  }
  if (isSelftest) return selftest({ browserName, gates: Object.keys(GATES) }, only);
  const started = Date.now();
  const gates = Object.keys(GATES).filter((g) => !only.length || only.includes(g));
  const { code, results, error } = await run(target, { browserName, selector, widths, gates });
  if (flags.out) fs.writeFileSync(flags.out, JSON.stringify({ target, selector, browserName, widths, code, error, results }, null, 1));
  const count = (status) => results.filter((r) => r.status === status).length;
  if (error) console.log('MÔI TRƯỜNG HỎNG: ' + error);
  console.log(`FAILED ${count('FAIL')} | SKIP ${count('SKIP')} (chưa kiểm) | ${browserName} | ${((Date.now() - started) / 1000).toFixed(1)} s`);
  return code;
}

if (require.main === module) main().then((code) => process.exit(Math.max(code, process.exitCode || 0)), (error) => { console.error(error.message); process.exit(2); });
module.exports = { run, GATES };
