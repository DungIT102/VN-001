// script-redeclare.cjs — FIX-29: script cổ điển (defer, không module) in hai lần không được ném "already been declared".
// Chạy (từ tools/): QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/script-redeclare.cjs
// (a) tĩnh: mọi asset mà sections/blocks/snippets/layout in bằng <script …asset_url… defer> (không type="module") nạp HAI lần vào trang trống.
// (b) thật: /?view=qa-header-layouts (nhiều header/footer) phải có 0 pageerror "already been declared".
// In PASS/FAIL theo file; mã thoát 1 khi có FAIL.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { openPreview } = require('./preview.cjs');

const THEME_ROOT = path.resolve(__dirname, '..', '..');
const SOURCE_DIRS = ['sections', 'blocks', 'snippets', 'layout'];
const REDECLARE = /already been declared/;
let failed = 0;
const report = (ok, name, detail) => { if (!ok) failed++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} ${detail ? JSON.stringify(detail) : ''}`); };

function classicAssets() {
  const found = new Set();
  for (const dir of SOURCE_DIRS) {
    for (const file of fs.readdirSync(path.join(THEME_ROOT, dir))) {
      const text = fs.readFileSync(path.join(THEME_ROOT, dir, file), 'utf8');
      for (const [tag] of text.matchAll(/<script[^>]*asset_url[^>]*>/g)) {
        if (/type=["']module["']/.test(tag)) continue;
        const name = tag.match(/'([^']+\.js)'\s*\|\s*asset_url/);
        if (name) found.add(name[1]);
      }
    }
  }
  return [...found].sort();
}

async function checkStatic(files) {
  const browser = await chromium.launch();
  for (const file of files) {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.setContent('<!doctype html><html><body></body></html>');
    const content = fs.readFileSync(path.join(THEME_ROOT, 'assets', file), 'utf8');
    for (let run = 0; run < 2; run++) await page.addScriptTag({ content });
    await page.waitForTimeout(50);
    const redeclared = errors.filter((message) => REDECLARE.test(message));
    report(redeclared.length === 0, `static ${file}`, redeclared.length ? redeclared : undefined);
    await page.close();
  }
  await browser.close();
}

async function checkLive() {
  const { page, browser } = await openPreview({ path: '/?view=qa-header-layouts', browserName: 'chromium', noPopup: true, viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.reload({ waitUntil: 'load' });
  await page.waitForTimeout(500);
  const redeclared = errors.filter((message) => REDECLARE.test(message));
  report(redeclared.length === 0, 'live /?view=qa-header-layouts', redeclared.length ? redeclared : { pageErrors: errors.length });
  await browser.close();
}

(async () => {
  const files = classicAssets();
  console.log(`classic scripts: ${files.join(', ')}`);
  await checkStatic(files);
  await checkLive();
  process.exit(failed ? 1 : 0);
})();
