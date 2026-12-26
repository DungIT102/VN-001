/**
 * preview.cjs — mở trang theme dev qua storefront có mật khẩu (Playwright).
 *
 * Lý do: proxy local http://127.0.0.1:9239 hay rơi về /password sau một thời gian.
 * Cách ổn định: đăng nhập /password trên store thật, rồi mở URL kèm preview_theme_id
 * của theme dev (theme dev đồng bộ file lên theme này theo thời gian thực).
 *
 * Mật khẩu KHÔNG ghi trong file: truyền qua biến môi trường STORE_PASSWORD.
 *
 * Dùng trong script:
 *   const { openPreview } = require('./qa/preview.cjs');   // chạy từ thư mục tools/
 *   const { browser, page } = await openPreview({ path: '/?view=qa-overlay-dialog', browserName: 'chromium', viewport: { width: 1440, height: 900 } });
 *
 * Phiên lưu ở tools/qa/.auth/storefront-<host>.json (chỉ POST /password khi bị đẩy về /password);
 * cầu dao 429: tools/qa/.state/blocked.json (15 phút/origin, ném 'BLOCKED_429 ...'); giãn cách >= 1,5 s giữa điều hướng cùng origin.
 * Helper export: safeGoto(page,url,opts), safeRequest(ctx.request,'get',url,opts), check429(status,url),
 *   settle(page, scope?) — chờ hết transition/animation trước khi chạy axe/đo computed/chụp ảnh SAU tương tác.
 *
 * Dòng lệnh (kiểm nhanh, in số dialog/section):
 *   STORE_PASSWORD=... node qa/preview.cjs "/?view=qa-overlay-dialog" [chromium|firefox|webkit]
 */
const pw = require('@playwright/test');
const fs = require('fs');
const nodePath = require('path');
const { spawnSync } = require('child_process');

// QA_BASE (vd http://127.0.0.1:9239 = proxy shopify theme dev): dùng origin đó, KHÔNG thêm preview_theme_id
const QA_BASE = process.env.QA_BASE || '';
const STORE = QA_BASE || process.env.STORE_URL || 'https://dev-somehow.myshopify.com';
const THEME_ID = process.env.PREVIEW_THEME_ID || '193003979048';

// --- Phiên đăng nhập lưu lại (.auth/) và cầu dao 429 (.state/blocked.json); không commit ---
const AUTH_DIR = nodePath.join(__dirname, '.auth');
const STATE_DIR = nodePath.join(__dirname, '.state');
const BLOCK_FILE = nodePath.join(STATE_DIR, 'blocked.json');
const BLOCK_MS = 15 * 60 * 1000;
const MIN_GAP_MS = 1500;
const lastNav = {};

const originOf = (u) => new URL(u).origin;
const authFile = (origin = STORE) => nodePath.join(AUTH_DIR, 'storefront-' + new URL(origin).host.replace(/[^a-z0-9.-]/gi, '_') + '.json');

function readBlock(origin) {
  try {
    const b = JSON.parse(fs.readFileSync(BLOCK_FILE, 'utf8'));
    if (b && b.origin === origin && b.until > Date.now()) return b;
  } catch (e) { /* không có file */ }
  return null;
}
/** Ném BLOCKED_429 nếu origin đang bị chặn (không gửi request). */
function assertNotBlocked(url) {
  const b = readBlock(originOf(url));
  if (b) throw new Error('BLOCKED_429 until ' + new Date(b.until).toISOString() + ' (' + b.origin + ', url ' + b.url + ', at ' + new Date(b.at).toISOString() + ')');
}
function markBlocked(url) {
  fs.mkdirSync(STATE_DIR, { recursive: true });
  const now = Date.now();
  fs.writeFileSync(BLOCK_FILE, JSON.stringify({ origin: originOf(url), until: now + BLOCK_MS, url, at: now }));
  throw new Error('BLOCKED_429 ' + url + ' trả 429; chặn origin ' + originOf(url) + ' 15 phút (tools/qa/.state/blocked.json)');
}
/** Gọi trước mỗi request/điều hướng: kiểm cầu dao + giãn cách tối thiểu 1,5 s cùng origin. */
async function guardRequest(url) {
  assertNotBlocked(url);
  const o = originOf(url);
  const wait = (lastNav[o] || 0) + MIN_GAP_MS - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastNav[o] = Date.now();
}
/** Điều hướng có cầu dao: 429 -> ghi blocked.json, ném BLOCKED_429. */
async function safeGoto(page, url, opts) {
  await guardRequest(url);
  const res = await page.goto(url, opts);
  if (res && res.status() === 429) markBlocked(url);
  return res;
}
/** Request qua APIRequestContext (context.request) có cầu dao. */
async function safeRequest(requestCtx, method, url, opts) {
  await guardRequest(url);
  const res = await requestCtx[method.toLowerCase()](url, opts);
  if (res.status() === 429) markBlocked(url);
  return res;
}
/** Kết quả fetch trong trang: status 429 -> ghi chặn và ném. */
function check429(status, url) { if (status === 429) markBlocked(url); }

// File Shopify từ chối nhận (người dùng 2026-12-25: không chờ gỡ chặn, thử ở local): trang vẫn lấy từ theme dev, trình duyệt kiểm thử
// dùng bản ở máy. Env QA_LOCAL_FILES="assets/quick-view.js,snippets/carousel.liquid", QA_LOCAL_ROOT=<thư mục theme> (mặc định repo).
// assets/*.js: thay cả file. *.liquid: CHỈ thay khối {% stylesheet %} (bản HEAD → bản ở máy) trong styles.css; markup vẫn là bản trên theme.
const REPO = nodePath.resolve(__dirname, '../..');
const LOCAL_ROOT = process.env.QA_LOCAL_ROOT || REPO;
const localFiles = (process.env.QA_LOCAL_FILES || '').split(',').map((file) => file.trim()).filter(Boolean);
const stylesheetOf = (liquid) => (liquid.match(/\{%-?\s*stylesheet\s*-?%\}([\s\S]*?)\{%-?\s*endstylesheet/) || ['', ''])[1].replace(/\r\n/g, '\n').trim();
async function useLocalFiles(context) {
  const read = (file) => fs.readFileSync(nodePath.join(LOCAL_ROOT, file), 'utf8');
  for (const file of localFiles.filter((name) => name.startsWith('assets/'))) {
    const name = file.slice('assets/'.length);
    await context.route((url) => url.pathname.endsWith('/assets/' + name), (route) => {
      console.error('[preview] dùng bản ở máy:', file);
      return route.fulfill({ contentType: name.endsWith('.css') ? 'text/css' : 'text/javascript', body: read(file) });
    });
  }
  const liquid = localFiles.filter((name) => name.endsWith('.liquid'));
  if (!liquid.length) return;
  const blocks = liquid.map((file) => {
    const shown = spawnSync('git', ['show', 'HEAD:' + file], { cwd: REPO, encoding: 'utf8' });
    return { file, before: stylesheetOf(shown.stdout || ''), after: stylesheetOf(read(file)) };
  });
  await context.route((url) => url.pathname.endsWith('/compiled_assets/styles.css'), async (route) => {
    const response = await route.fetch();
    let css = (await response.text()).replace(/\r\n/g, '\n');
    for (const { file, before, after } of blocks) {
      if (!before || !css.includes(before)) {
        console.error(`[preview] LỖI: không thấy CSS bản HEAD của ${file} trong styles.css, KHÔNG thay được; kết quả đo không dùng được`);
        process.exitCode = 2;
        continue;
      }
      css = css.replace(before, () => after);
      console.error('[preview] dùng CSS ở máy:', file);
    }
    await route.fulfill({ response, body: css });
  });
}

// noPopup (opt-in, lỗi lặp PRD-18 T03a 2026-12-15): gỡ <newsletter-popup> lúc DOMContentLoaded ở MỌI trang của context,
// vì popup tự mở theo hẹn giờ che nút (TimeoutError khi click mở drawer). Mặc định false để script kiểm chính popup không đổi.
// Env QA_NO_POPUP=1 bật cho script cũ không truyền noPopup (lần 2, mốc template 2026-12-20: drawer WebKit lệch vì popup).
async function openPreview({ path = '/', browserName = 'chromium', viewport, launchOptions = {}, contextOptions = {}, reuseAuth = true, noPopup = process.env.QA_NO_POPUP === '1' } = {}) {
  assertNotBlocked(STORE);
  const af = authFile();
  const hasAuth = reuseAuth && fs.existsSync(af);
  // Touch in the old headless shell leaves a swipe unfinished (8/8 on a page without theme code, 0/8 here): use the full browser, still without a window
  if (browserName === 'chromium' && contextOptions.hasTouch && !launchOptions.channel) launchOptions = { ...launchOptions, channel: 'chromium' };
  const browser = await pw[browserName].launch(launchOptions);
  // WebKit không gửi cookie Secure qua http → chạy qua proxy HTTPS cục bộ (gzip-proxy H2=1, cert tự ký): QA_BASE=https://127.0.0.1:9242
  const context = await browser.newContext({ viewport, ...(STORE.startsWith('https://127.0.0.1') ? { ignoreHTTPSErrors: true } : {}), ...(hasAuth ? { storageState: af } : {}), ...contextOptions });
  if (localFiles.length) await useLocalFiles(context);
  if (noPopup) await context.addInitScript(() => document.addEventListener('DOMContentLoaded', () => document.querySelectorAll('newsletter-popup').forEach((n) => n.remove())));
  const page = await context.newPage();
  const target = QA_BASE ? `${STORE}${path}` : `${STORE}${path}${path.includes('?') ? '&' : '?'}preview_theme_id=${THEME_ID}`;
  let res = await safeGoto(page, target, { waitUntil: 'load' });
  if (page.url().includes('/password')) {
    const password = process.env.STORE_PASSWORD;
    if (!password) { await browser.close(); throw new Error('Thiếu STORE_PASSWORD'); }
    const input = await page.$('input[type=password]');
    if (!input) { await browser.close(); throw new Error('Trang /password không có ô mật khẩu'); }
    console.error('[preview] POST /password (phiên chưa có hoặc hết hạn)');
    await input.fill(password);
    await Promise.all([page.waitForNavigation(), input.press('Enter')]);
    if (QA_BASE) await page.waitForURL((u) => !u.pathname.includes('/password'), { timeout: 30000 });
    await page.waitForLoadState('load');
    if (page.url().includes('/password')) { await browser.close(); throw new Error('Đăng nhập storefront thất bại'); }
    fs.mkdirSync(AUTH_DIR, { recursive: true });
    await context.storageState({ path: af });
    res = await safeGoto(page, target, { waitUntil: 'load' });
    if (page.url().includes('/password')) { await browser.close(); throw new Error('Đăng nhập storefront thất bại (bị đẩy về /password sau khi đăng nhập)'); }
  }
  return { browser, context, page, status: res ? res.status() : null, reusedAuth: hasAuth };
}

/**
 * settle(page, scope?, { timeout = 1500, extra = 50 }) — chờ mọi CSS transition/animation trong `scope`
 * (selector, mặc định 'body') chạy xong rồi mới đo (axe color-contrast, computed style, ảnh chụp).
 * Lý do (lỗi lặp PRD-08b T01/T03): axe chạy ngay sau Tab/hover đo trúng phần tử đang fade opacity → color-contrast giả.
 * Dùng: await settle(page); hoặc await settle(page, '[data-qa-case="s4"]'); trả số animation đã chờ.
 */
async function settle(page, scope = 'body', { timeout = 1500, extra = 50 } = {}) {
  const n = await page.evaluate(async ({ scope, timeout }) => {
    const root = document.querySelector(scope) || document.body;
    const anims = document.getAnimations().filter((a) => {
      const t = a.effect && a.effect.target;
      const el = t && (t.nodeType === 1 ? t : t.parentElement);
      return el && (root.contains(el) || el.contains(root)) && a.playState === 'running';
    });
    await Promise.race([Promise.all(anims.map((a) => a.finished.catch(() => {}))), new Promise((r) => setTimeout(r, timeout))]);
    return anims.length;
  }, { scope, timeout });
  await page.waitForTimeout(extra);
  return n;
}

module.exports = { openPreview, settle, STORE, THEME_ID, QA_BASE, safeGoto, safeRequest, guardRequest, assertNotBlocked, markBlocked, check429, authFile };

if (require.main === module) {
  (async () => {
    const [path = '/', browserName = 'chromium'] = process.argv.slice(2);
    const { browser, page, status } = await openPreview({ path, browserName });
    const info = await page.evaluate(() => ({
      dialogs: document.querySelectorAll('dialog').length,
      sections: document.querySelectorAll('.shopify-section').length,
    }));
    console.log(JSON.stringify({ status, url: page.url(), ...info }));
    await browser.close();
  })().catch((e) => { console.error(e.message); process.exit(1); });
}
