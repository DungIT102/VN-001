#!/usr/bin/env node
/*
 * theme-dev-start.cjs - bật `shopify theme dev` an toàn (người dùng duyệt 2026-12-25).
 *
 * Vấn đề: Shopify từ chối một số file ("Invalid request": fetch(, thẻ script, form action...). Chỉ cần MỘT file như vậy
 * khác bản trên cửa hàng là mọi trang trả 500. Script bật, mở thử trang, đọc trang "Upload Errors", bỏ qua đúng các
 * file bị từ chối rồi bật lại, tối đa MAX_STARTS lần.
 *
 * Chạy từ gốc repo, để chạy nền; Ctrl+C là tắt cả theme dev:
 *   node tools/qa/theme-dev-start.cjs [--theme 193003979048] [--store dev-somehow.myshopify.com] [--port 9239]
 *        [--urls "/,/products/qa-3d"] [--retry-blocked]
 *   --path <thư mục nháp>: chạy từ bản sao theme để thử setting mà không đụng repo. Khi đó KHÔNG đồng bộ theme editor:
 *     báo người dùng đừng sửa trong editor, và chạy lại không có --path khi thử xong.
 *   --retry-blocked: quên danh sách file bị từ chối đã nhớ, thử tải lại (dùng khi Shopify gỡ chặn)
 * In "READY" khi mọi URL trả 200; in các file đang bị bỏ qua: chúng CHƯA có trên trang, đừng kiểm chúng ở đây.
 * Mã thoát: 1 = không bật được; 2 = cổng đang bận hoặc bản ghi khóa còn tiến trình sống (không bao giờ tự tắt nó).
 * Trước khi bật: chép mọi file theme đang sửa dở vào .state/theme-dev/backup/ (ghi đè bản trước). Log: .state/theme-dev/log.txt
 */
const fs = require('fs');
const net = require('net');
const path = require('path');
const { spawn, spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '../..');
const STATE = path.join(__dirname, '.state', 'theme-dev');
const BLOCKED = path.join(STATE, 'blocked-files.json');
const LOG = path.join(STATE, 'log.txt');
const CLI = path.join(path.dirname(process.execPath), 'node_modules', '@shopify', 'cli', 'bin', 'run.js');
const THEME_DIRS = ['assets', 'blocks', 'config', 'layout', 'locales', 'sections', 'snippets', 'templates'];
const ALWAYS_IGNORED = ['templates/index.qa-slideshow*.json'];
const MAX_STARTS = 5;
const READY_TIMEOUT = 240000;
const QUIET_TIME = 40000;
const PAGE_TIMEOUT = 45000;
const THEME_FILE = new RegExp(`\\b(?:${THEME_DIRS.join('|')})/[\\w.-]+\\.(?:liquid|json|js|css|svg)\\b`, 'g');

const args = process.argv.slice(2);
const option = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const theme = option('--theme', '193003979048');
const store = option('--store', 'dev-somehow.myshopify.com');
const port = Number(option('--port', '9239'));
const source = path.resolve(option('--path', ROOT));
const urls = option('--urls', '/,/products/qa-3d').split(',');
if (urls.some((url) => !url.startsWith('/'))) {
  // Git Bash rewrites /cart into a Windows path: no page would ever answer, and the script would stop theme dev after 4 minutes
  console.error('--urls: mỗi địa chỉ phải bắt đầu bằng "/". Git Bash: đặt MSYS_NO_PATHCONV=1');
  process.exit(2);
}
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const isPortBusy = () =>
  new Promise((resolve) => {
    const socket = net.connect(port, '127.0.0.1');
    socket.on('connect', () => { socket.destroy(); resolve(true); });
    socket.on('error', () => resolve(false));
  });

const isAlive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error.code === 'EPERM';
  }
};

function backUp() {
  const git = spawnSync('git', ['status', '--porcelain', '-uall', '--', ...THEME_DIRS], { cwd: ROOT, encoding: 'utf8' });
  if (git.status !== 0) throw new Error('git status failed: ' + git.stderr);
  const files = git.stdout.split('\n').map((line) => line.slice(3).trim().replace(/^"|"$/g, ''));
  const present = files.filter((file) => file && fs.existsSync(path.join(ROOT, file)));
  for (const file of present) {
    const target = path.join(STATE, 'backup', file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(path.join(ROOT, file), target);
  }
  return present.length;
}

// The CLI refuses to start next to a record of an earlier run, even when that run is gone
function clearStaleRecords() {
  const dir = path.join(ROOT, '.shopify', 'dev');
  if (!fs.existsSync(dir)) return;
  for (const name of fs.readdirSync(dir).filter((file) => file.includes(`-${theme}-`) && file.endsWith('.json'))) {
    const record = path.join(dir, name);
    const { pid } = JSON.parse(fs.readFileSync(record, 'utf8'));
    if (isAlive(pid)) {
      console.error(`Bản ghi ${name} trỏ tới PID ${pid} còn sống: kiểm tay, script không tắt nó.`);
      process.exit(2);
    }
    fs.renameSync(record, `${record}.stale-${Date.now()}`);
    fs.rmSync(record.replace(/\.json$/, '.lock'), { recursive: true, force: true });
  }
}

let child = null;
const stop = () => { if (child && child.exitCode === null) child.kill(); };
process.on('exit', stop);
['SIGINT', 'SIGTERM'].forEach((signal) => process.on(signal, () => process.exit(0)));

// STORE_PASSWORD (Windows user variable) is enough: the CLI reads its own name for it
const password = process.env.SHOPIFY_FLAG_STORE_PASSWORD || process.env.STORE_PASSWORD;
if (!password) {
  console.error('Thiếu biến môi trường STORE_PASSWORD (mật khẩu cửa hàng): đặt trong Windows rồi mở lại terminal.');
  process.exit(2);
}
const ENV = { ...process.env, SHOPIFY_FLAG_STORE_PASSWORD: password };

function start(ignored) {
  const flags = [...ALWAYS_IGNORED, ...ignored].flatMap((file) => ['--ignore', file]);
  child = spawn(process.execPath, [CLI, 'theme', 'dev', '--path', source, '--store', store, '--theme', theme, '--port', String(port),
    ...(source === ROOT ? ['--theme-editor-sync', '--reconciliation-strategy=keep-local'] : []), ...flags], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'], env: ENV });
  const log = fs.createWriteStream(LOG, { flags: 'a' });
  child.stdout.on('data', (chunk) => log.write(chunk));
  child.stderr.on('data', (chunk) => log.write(chunk));
}

// A request can hang while the CLI uploads: null = no answer yet, ask again
const getPage = async (url) => {
  try {
    const response = await fetch(`http://127.0.0.1:${port}${url}`, { signal: AbortSignal.timeout(PAGE_TIMEOUT) });
    return { status: response.status, html: await response.text() };
  } catch {
    if (child.exitCode !== null) throw new Error(`theme dev thoát với mã ${child.exitCode}, xem ${LOG}`);
    await sleep(2000);
    return null;
  }
};

// { ok } | { blocked: [files] } | { error }
async function probe() {
  const deadline = Date.now() + READY_TIMEOUT;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) return { error: `theme dev thoát với mã ${child.exitCode}, xem ${LOG}` };
    if (await isPortBusy()) break;
    await sleep(1000);
  }
  // The first pages can answer 200 before the refusals arrive, then turn into 500: READY needs QUIET_TIME without a new upload
  let logSize = -1;
  while (Date.now() < deadline) {
    let isWaiting = false;
    for (const url of urls) {
      const page = await getPage(url);
      if (!page) { isWaiting = true; break; }
      if (page.status === 200) continue;
      const blocked = page.html.includes('Upload Errors') ? [...new Set(page.html.match(THEME_FILE) || [])] : [];
      return blocked.length ? { blocked } : { error: `${url} trả ${page.status}, không phải lỗi tải lên` };
    }
    if (isWaiting) continue;
    const uploads = (fs.readFileSync(LOG, 'utf8').match(/Synced/g) || []).length;
    if (uploads === logSize) return { ok: true };
    logSize = uploads;
    await sleep(QUIET_TIME);
  }
  return { error: `Sau ${READY_TIMEOUT / 1000} s vẫn còn đang tải lên, xem ${LOG}` };
}

(async () => {
  if (await isPortBusy()) {
    console.error(`Cổng ${port} đang bận: theme dev khác đang chạy. Script không tắt nó.`);
    process.exit(2);
  }
  fs.mkdirSync(STATE, { recursive: true });
  console.log(`Đã sao lưu ${backUp()} file đang sửa dở vào ${path.join(STATE, 'backup')}`);
  const isRemembered = fs.existsSync(BLOCKED) && !args.includes('--retry-blocked');
  const ignored = new Set(isRemembered ? JSON.parse(fs.readFileSync(BLOCKED, 'utf8')) : []);

  for (let attempt = 1; attempt <= MAX_STARTS; attempt += 1) {
    clearStaleRecords();
    start(ignored);
    const result = await probe();
    if (result.ok) {
      fs.writeFileSync(BLOCKED, JSON.stringify([...ignored], null, 2));
      console.log(`READY http://127.0.0.1:${port} (lần ${attempt}, PID ${child.pid})`);
      console.log(ignored.size ? `Bỏ qua, CHƯA có trên trang:\n  ${[...ignored].join('\n  ')}` : 'Không bỏ qua file nào');
      child.on('exit', (code) => { console.error(`theme dev đã dừng, mã ${code}`); process.exit(1); });
      return;
    }
    const fresh = (result.blocked || []).filter((file) => !ignored.has(file));
    if (!fresh.length) {
      console.error(result.error || `Vẫn lỗi tải lên dù đã bỏ qua: ${result.blocked.join(', ')}`);
      process.exit(1);
    }
    console.log(`Lần ${attempt}: Shopify từ chối ${fresh.join(', ')} → bỏ qua và bật lại`);
    fresh.forEach((file) => ignored.add(file));
    const isGone = new Promise((resolve) => child.once('exit', resolve));
    stop();
    await isGone;
    while (await isPortBusy()) await sleep(500);
  }
  console.error(`Sau ${MAX_STARTS} lần vẫn còn file bị từ chối: ${[...ignored].join(', ')}`);
  process.exit(1);
})().catch((error) => { console.error(error); process.exit(1); });
