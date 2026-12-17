// header-layouts-a11y.cjs — PRD-04c AC-T07-A1: axe (wcag2a/aa/21aa/22aa/best-practice) trong header group, F0–F3 × trang × viewport.
// Chạy (từ tools/): QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=… MSYS_NO_PATHCONV=1 timeout 110 node qa/header-layouts-a11y.cjs <outDir> <matrix|extra> [S|H] [widths,csv]
//   matrix: mỗi F0–F3 × width: đóng; F1–F3 ở 1440 thêm một dropdown mở (Enter trên summary đầu). S = /?view=qa-site-header-solid, H = /?view=qa-site-header
//   extra : 320 không cuộn ngang (F0–F3), landmark-unique với drawer mở ở 1024 (F1), forced-colors 1440 F1 mở (ảnh outDir/forced-colors-f1.png)
const fs = require('fs');
const path = require('path');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const { openLayout } = require('./header-layouts-fixture.cjs');
const { settle } = require('./preview.cjs');

const [outDir = '.', mode = 'matrix', which = 'S', widthsCsv = '375,768,1440'] = process.argv.slice(2);
const PAGES = { S: '/?view=qa-site-header-solid', H: '/?view=qa-site-header' };
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const GROUP = '.shopify-section-group-header-group';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const summary = [];

function view(width) { return width < 768 ? { viewport: { width, height: 800 }, contextOptions: { isMobile: true, hasTouch: true } } : { viewport: { width, height: 900 }, contextOptions: {} }; }

async function axe(page) {
  await settle(page, 'body');
  const r = await new AxeBuilder({ page }).withTags(TAGS).include(GROUP).analyze();
  return r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target.join(' ') + ' | ' + n.html.slice(0, 120) + ' | ' + (n.any[0]?.message || n.all[0]?.message || '')) }));
}

async function matrix() {
  for (const width of widthsCsv.split(',').map(Number)) {
    for (const key of ['f0', 'f1', 'f2', 'f3']) {
      const states = width === 1440 && key !== 'f0' ? ['closed', 'open'] : ['closed'];
      for (const state of states) {
        const label = `${which} ${key} ${width} ${state}`;
        const { browser, page } = await openLayout({ key, path: PAGES[which], synth: true, ...view(width) });
        try {
          if (state === 'open') {
            await page.locator('header-nav summary').first().focus();
            await page.keyboard.press('Enter');
            await sleep(200);
            const n = await page.evaluate(() => document.querySelectorAll('header-nav details[open]').length);
            if (n !== 1) console.log('  !! dropdown không mở', label);
          }
          const v = await axe(page);
          summary.push({ label, v });
          console.log(`${v.length ? 'FAIL' : 'PASS'} ${label} ${v.map((x) => x.id + '(' + x.impact + ')x' + x.nodes.length).join(', ')}`);
          for (const x of v) for (const n of x.nodes.slice(0, 3)) console.log('    ', x.id, n);
        } catch (e) { console.log('ERR', label, e.message); }
        await browser.close();
      }
    }
  }
}

async function extra() {
  fs.mkdirSync(outDir, { recursive: true });
  for (const key of ['f0', 'f1', 'f2', 'f3']) {
    const { browser, page } = await openLayout({ key, path: PAGES.S, synth: true, ...view(320) });
    const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    console.log(`${m.sw <= m.cw ? 'PASS' : 'FAIL'} reflow 320 ${key} scrollWidth=${m.sw} clientWidth=${m.cw}`);
    await browser.close();
  }
  for (const key of ['f1', 'f2', 'f3']) {
    const { browser, page } = await openLayout({ key, path: PAGES.S, synth: true, ...view(1024) });
    try {
      const navs = await page.evaluate(() => [...document.querySelectorAll('nav')].map((n) => ({ label: n.getAttribute('aria-label') || n.getAttribute('aria-labelledby'), inDialog: !!n.closest('dialog'), visible: n.getClientRects().length > 0 })));
      console.log(key, '1024 navs', JSON.stringify(navs));
      const before = await axe(page);
      console.log(`${before.length ? 'FAIL' : 'PASS'} ${key} 1024 drawer đóng`, before.map((x) => x.id).join(','));
      await page.locator('.site-header__menu').first().click();
      await settle(page, 'body');
      const open = await page.evaluate(() => !!document.querySelector('dialog[open]'));
      const r = await new AxeBuilder({ page }).withTags(TAGS).exclude('#PBarNextFrame').analyze();
      const v = r.violations.map((x) => x.id + '(' + x.impact + ')x' + x.nodes.length);
      console.log(`${open && !v.length ? 'PASS' : 'FAIL'} ${key} 1024 drawer MỞ (${open}) toàn trang`, v.join(', '));
      for (const x of r.violations) for (const n of x.nodes.slice(0, 2)) console.log('    ', x.id, n.target.join(' '), n.html.slice(0, 100));
    } catch (e) { console.log('ERR', key, e.message); }
    await browser.close();
  }
  const { browser, page } = await openLayout({ key: 'f1', path: PAGES.S, synth: true, ...view(1440), contextOptions: { forcedColors: 'active' } });
  await page.emulateMedia({ forcedColors: 'active' });
  const first = page.locator('header-nav summary').first();
  await first.focus();
  await page.keyboard.press('Enter');
  await sleep(200);
  await page.locator('header-nav details[open] a').nth(1).focus();
  await settle(page, 'body');
  const fc = await page.evaluate(() => window.matchMedia('(forced-colors: active)').matches);
  console.log('forced-colors active:', fc);
  await page.screenshot({ path: path.join(outDir, 'forced-colors-f1.png'), clip: { x: 0, y: 0, width: 1440, height: 520 } });
  await browser.close();
}

(async () => { await (mode === 'extra' ? extra() : matrix()); })().catch((e) => { console.error(e); process.exit(1); });
