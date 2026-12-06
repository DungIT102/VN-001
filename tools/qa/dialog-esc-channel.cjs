// Esc on real installed browsers (channel chrome/msedge) via theme dev proxy. Run from tools/: node <this> <channel> [headed]
const { chromium } = require('@playwright/test');
(async () => {
  const channel = process.argv[2] || 'chrome';
  const headless = process.argv[3] !== 'headed';
  const browser = await chromium.launch({ channel, headless });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.goto('http://127.0.0.1:9239/');
  await page.waitForTimeout(2000);
  const st = () => page.evaluate(() => ({ open: [...document.querySelectorAll('dialog')].filter((d) => d.open).map((d) => d.id), active: document.activeElement && (document.activeElement.tagName + '.' + document.activeElement.className) }));
  const r = { channel, version: browser.version(), url: page.url() };
  await page.click('[data-cart-drawer-trigger]'); await page.waitForTimeout(1000);
  r.afterOpen = await st();
  await page.keyboard.press('Escape'); await page.waitForTimeout(500);
  r.afterEsc1 = await st();
  // keyboard-only open path
  await page.focus('[data-cart-drawer-trigger]'); await page.keyboard.press('Enter'); await page.waitForTimeout(1000);
  r.kbOpen = await st();
  await page.keyboard.press('Escape'); await page.waitForTimeout(500);
  r.kbAfterEsc = await st();
  r.errors = errs;
  console.log(JSON.stringify(r, null, 1));
  await browser.close();
})().catch((e) => { console.error('ERR', e.message.split('\n')[0]); process.exit(1); });
