/**
 * fix34-dots.cjs — FIX-34 T02-N1: vạch dot của carousel "controls-end" vẫn dọc khi trình duyệt ép button về chiều ngang.
 * Trang: /?view=qa-slideshow-controls (section end_on: ::before và ::after 4x56) và /?view=qa-carousel (#qa-car-hero-end: ::before 4x20).
 *
 * Chạy (từ tools/, theme dev bật):
 *   FORCE_HTB=1 QA_BASE=http://127.0.0.1:9239 QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 timeout 110 node qa/fix34-dots.cjs
 * Env: FORCE_HTB=1 (mặc định; chèn .carousel__dot{writing-mode:horizontal-tb!important}) | 0 (không ép);
 *      ENGINE=chromium (mặc định) | webkit (qua http lỗi đăng nhập thì QA_BASE=https://127.0.0.1:9242); STORE_PASSWORD nếu phiên hết hạn.
 * Viewport: 375, 414 (isMobile + hasTouch), 1440.
 * FORCE_HTB=1 đo cả bản không ép và bản ép trong cùng một lượt đồng bộ (slide hiện tại không đổi giữa hai lần), so lệch <= 0,5px.
 * Hộp vạch = hộp layout của pseudo-element (tính từ computed style + rect của button; không tính clip-path, scale).
 * Ảnh 375: tools/qa/.state/fix34-dots-<engine>-htb<0|1>-<tên>.png.
 * Mã thoát: 0 PASS, 1 FAIL, 2 lỗi công cụ (kể cả không tìm thấy dot, 429, quá 100 s).
 */
const path = require('path');
const { openPreview, settle, safeGoto, STORE } = require('./preview.cjs');

const ENGINE = process.env.ENGINE || 'chromium';
const FORCE = process.env.FORCE_HTB !== '0';
const FORCE_CSS = '.carousel__dot{writing-mode:horizontal-tb!important}';
const TOLERANCE = 0.5;
const CASES = [
  { name: 'end_on', url: '/?view=qa-slideshow-controls', scope: '.shopify-section[id$="__end_on"]', pseudos: ['::before', '::after'], width: 4, height: 56 },
  { name: 'hero-end', url: '/?view=qa-carousel', scope: '#qa-car-hero-end', pseudos: ['::before'], width: 4, height: 20 },
];
let browser = null;
let failures = 0;

const check = (ok, label, data) => {
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label} :: ${JSON.stringify(data)}`);
};

/* Chạy trong trang: đo đồng bộ bản tự nhiên rồi (nếu cần) bản ép. */
function readDots({ scope, pseudos, forceCss }) {
  const root = document.querySelector(scope);
  if (!root) return { error: `không thấy ${scope}` };
  const round = (n) => Math.round(n * 100) / 100;
  const read = () => [...root.querySelectorAll('.carousel__dot')].flatMap((dot, index) => pseudos.map((pseudo) => {
    const cs = getComputedStyle(dot, pseudo);
    const button = dot.getBoundingClientRect();
    const controls = dot.closest('.carousel__controls').getBoundingClientRect();
    const width = parseFloat(cs.width);
    const height = parseFloat(cs.height);
    const isAbsolute = cs.position === 'absolute';
    const left = isAbsolute ? parseFloat(cs.left) + parseFloat(cs.marginLeft) : (button.width - width) / 2;
    const top = isAbsolute ? parseFloat(cs.top) + parseFloat(cs.marginTop) : (button.height - height) / 2;
    const x = button.x + left;
    const y = button.y + top;
    const overflow = Math.max(controls.left - x, controls.top - y, x + width - controls.right, y + height - controls.bottom, 0);
    return {
      id: `${index}${pseudo}`, width: round(width), height: round(height), left: round(left), top: round(top),
      overflow: round(overflow), visible: button.width > 0 && cs.content !== 'none', writingMode: cs.writingMode,
      buttonWritingMode: getComputedStyle(dot).writingMode,
    };
  }));
  const natural = read();
  if (!forceCss) return { natural, measured: natural };
  const style = document.createElement('style');
  style.textContent = forceCss;
  document.head.append(style);
  const measured = read();
  style.remove();
  return { natural, measured };
}

async function shoot(page, item) {
  const style = FORCE ? await page.addStyleTag({ content: FORCE_CSS }) : null;
  await settle(page, item.scope);
  const file = path.join(__dirname, '.state', `fix34-dots-${ENGINE}-htb${FORCE ? 1 : 0}-${item.name}.png`);
  const frame = item.name === 'end_on' ? `${item.scope} carousel-slider` : item.scope;
  await page.locator(frame).first().screenshot({ path: file, timeout: 10000 });
  if (style) await style.evaluate((el) => el.remove());
  console.log(`INFO ảnh ${file}`);
}

async function measureCase(page, viewport, item) {
  await page.locator(item.scope).scrollIntoViewIfNeeded({ timeout: 10000 });
  await settle(page, item.scope);
  const data = await page.evaluate(readDots, { scope: item.scope, pseudos: item.pseudos, forceCss: FORCE ? FORCE_CSS : '' });
  if (data.error) throw new Error(data.error);
  const { natural, measured } = data;
  if (!measured.length || measured.some((m) => !m.visible || Number.isNaN(m.width + m.height + m.left + m.top))) {
    throw new Error(`${item.name} ${viewport}: không đo được dot ${JSON.stringify(measured.slice(0, 2))}`);
  }
  const tag = `${ENGINE} htb=${FORCE ? 1 : 0} ${viewport} ${item.name}`;
  const badSize = measured.filter((m) => Math.abs(m.width - item.width) > TOLERANCE || Math.abs(m.height - item.height) > TOLERANCE);
  check(!badSize.length, `${tag} kích thước ${item.width}x${item.height}`, {
    pseudos: measured.length, bad: badSize.length, sizes: [...new Set(measured.map((m) => `${m.width}x${m.height}`))],
    buttonWritingMode: measured[0].buttonWritingMode, pseudoWritingMode: measured[0].writingMode,
  });
  const worst = Math.max(...measured.map((m) => m.overflow));
  check(worst <= TOLERANCE, `${tag} nằm trong .carousel__controls`, { maxOverflowPx: worst });
  if (FORCE) {
    const delta = Math.max(...measured.flatMap((m, i) => ['width', 'height', 'top', 'left'].map((k) => Math.abs(m[k] - natural[i][k]))));
    check(delta <= TOLERANCE, `${tag} lệch bản không ép <= ${TOLERANCE}px`, { maxDeltaPx: Math.round(delta * 100) / 100, naturalSample: natural[0], forcedSample: measured[0] });
  }
  if (viewport === 375) await shoot(page, item);
}

async function measureViewport(width) {
  const contextOptions = width < 768 ? { isMobile: true, hasTouch: true } : {};
  const opened = await openPreview({ path: CASES[0].url, browserName: ENGINE, viewport: { width, height: 900 }, contextOptions });
  browser = opened.browser;
  for (const [index, item] of CASES.entries()) {
    if (index > 0) await safeGoto(opened.page, `${STORE}${item.url}`, { waitUntil: 'load' });
    if (opened.page.url().includes('/password')) throw new Error('Bị đẩy về /password (WebKit qua http mất cookie phiên: dùng QA_BASE=https://127.0.0.1:9242)');
    await measureCase(opened.page, width, item);
  }
  await browser.close();
  browser = null;
}

const watchdog = setTimeout(async () => {
  console.error('TOOL-ERROR quá 100 s');
  if (browser) await browser.close().catch(() => {});
  process.exit(2);
}, 100000);

(async () => {
  try {
    for (const width of [375, 414, 1440]) await measureViewport(width);
    console.log(`RESULT ${failures ? 'FAIL' : 'PASS'} (${ENGINE}, FORCE_HTB=${FORCE ? 1 : 0}), số điều kiện trượt: ${failures}`);
    process.exitCode = failures ? 1 : 0;
  } catch (e) {
    console.error(`TOOL-ERROR ${e.message}`);
    process.exitCode = 2;
  } finally {
    clearTimeout(watchdog);
    if (browser) await browser.close().catch(() => {});
  }
})();
