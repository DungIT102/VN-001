// header-nav-behavior.cjs — PRD-04c Task.03: hành vi <header-nav> (dropdown Hover/Click) trên fixture F1/F2 (header-layouts-fixture.cjs, menu 3 cấp mô phỏng).
// Chạy (từ tools/): QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/header-nav-behavior.cjs <chromium|firefox|webkit> <mode>
//   hover     AC-T03-N1  F1 chuột: rê mở, ở trong bảng 1 s vẫn mở, rời đóng ≤ 500 ms, bấm tên → url mục cha; noParentLink: url giữ, bảng mở
//   click     AC-T03-N2a F2: rê 1 s không mở; bấm mở, bấm lại đóng
//   touch     AC-T03-N2b F1 hasTouch: chạm mở, chạm lại đóng, url không đổi
//   close     AC-T03-N3  một bảng mở (kể cả khi bỏ name=), bấm main, Tab ra, thu viewport 1440 → 1024
//   nojs      AC-T03-N4  (a) chặn header-nav.js, (b) javaScriptEnabled:false: <details> gốc và link
//   lifecycle AC-T03-N5 + P1  gỡ/gắn 5 lần, đếm listener của document (CDP, chỉ chromium), hai instance độc lập, request JS
//   keyboard  AC-T03-A1  Enter/Space, Esc (focus trong bảng, focus ngoài), cây AX (CDP, chỉ chromium)
//   regress   AC-T03-N6b F1–F3: stuck, hide_on_scroll, nút Menu ở 1024/375 (Esc trả focus), link tìm kiếm
// In PASS/FAIL theo mã AC; mã thoát 1 khi có FAIL.
const { openLayout } = require('./header-layouts-fixture.cjs');
const { settle, openPreview } = require('./preview.cjs');

const [engine = 'chromium', mode = 'hover'] = process.argv.slice(2);
const DESKTOP = { width: 1440, height: 900 };
const results = [];
const check = (code, ok, detail = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'} ${code} ${detail}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const openCount = (page) => page.evaluate(() => document.querySelectorAll('header-nav details[open]').length);
const summaries = (page) => page.locator('header-nav summary');
const open = (extra = {}) => openLayout({ path: '/', synth: true, viewport: DESKTOP, browserName: engine, ...extra });
const pathOf = (page) => new URL(page.url()).pathname + new URL(page.url()).search;

async function hover() {
  const { browser, page } = await open({ key: 'f1' });
  try {
    await page.mouse.move(700, 600);
    await summaries(page).first().hover();
    await sleep(150);
    check('AC-T03-N1 rê mở', (await openCount(page)) === 1);
    await page.locator('header-nav details').first().locator('a').nth(1).hover();
    await sleep(1000);
    check('AC-T03-N1 trong bảng 1 s vẫn mở', (await openCount(page)) === 1);
    const t0 = Date.now();
    await page.mouse.move(700, 700);
    await page.waitForFunction(() => !document.querySelector('header-nav details[open]'), null, { timeout: 1500, polling: 'raf' }).catch(() => {});
    const ms = Date.now() - t0;
    check('AC-T03-N1 rời đóng ≤ 500 ms', (await openCount(page)) === 0 && ms <= 500, `${ms} ms`);
    await summaries(page).nth(0).hover();
    await summaries(page).nth(1).hover();
    await sleep(50);
    const swapped = await page.evaluate(() => [...document.querySelectorAll('header-nav details')].map((d) => d.open));
    check('AC-T03-N1 A→B chuyển ngay', swapped[1] === true && swapped[0] === false, JSON.stringify(swapped));
    await summaries(page).first().hover();
    await Promise.all([page.waitForURL((u) => u.pathname === '/collections/all', { timeout: 15000 }), summaries(page).first().click()]);
    check('AC-T03-N1 bấm tên → url mục', pathOf(page) === '/collections/all', pathOf(page));
  } catch (e) { check('AC-T03-N1 lỗi', false, e.message); }
  await browser.close();
  const second = await open({ key: 'f1', noParentLink: true });
  try {
    await summaries(second.page).first().hover();
    await summaries(second.page).first().click();
    await sleep(300);
    check('AC-T03-N1 noParentLink: url giữ, bảng mở', pathOf(second.page) === '/' && (await openCount(second.page)) === 1, pathOf(second.page));
  } catch (e) { check('AC-T03-N1 noParentLink lỗi', false, e.message); }
  await second.browser.close();
}

async function click() {
  const { browser, page } = await open({ key: 'f2' });
  try {
    await page.mouse.move(700, 600);
    await summaries(page).first().hover();
    await sleep(1000);
    check('AC-T03-N2 F2 rê 1 s không mở', (await openCount(page)) === 0);
    await summaries(page).first().click();
    check('AC-T03-N2 F2 bấm mở', (await openCount(page)) === 1);
    await summaries(page).first().click();
    check('AC-T03-N2 F2 bấm lại đóng', (await openCount(page)) === 0);
  } catch (e) { check('AC-T03-N2 lỗi', false, e.message); }
  await browser.close();
}

async function touch() {
  const { browser, page } = await open({ key: 'f1', contextOptions: { hasTouch: true } });
  try {
    await summaries(page).first().tap();
    await sleep(200);
    check('AC-T03-N2 F1 chạm mở', (await openCount(page)) === 1);
    await summaries(page).first().tap();
    await sleep(200);
    check('AC-T03-N2 F1 chạm lại đóng, url giữ', (await openCount(page)) === 0 && pathOf(page) === '/', pathOf(page));
  } catch (e) { check('AC-T03-N2 touch lỗi', false, e.message); }
  await browser.close();
}

async function keyOpen(page, index) {
  await summaries(page).nth(index).focus();
  await page.keyboard.press('Enter');
  await sleep(80);
}

async function closeCases(key) {
  const { browser, page } = await open({ key });
  try {
    await keyOpen(page, 0);
    await keyOpen(page, 1);
    check(`AC-T03-N3 ${key} mở B khi A mở → 1`, (await openCount(page)) === 1);
    await page.evaluate(() => document.querySelectorAll('header-nav details').forEach((d) => { d.removeAttribute('name'); d.open = false; }));
    await keyOpen(page, 0);
    await keyOpen(page, 1);
    await sleep(80);
    check(`AC-T03-N3 ${key} bỏ name= vẫn 1 (JS tự đóng)`, (await openCount(page)) === 1);
    await page.mouse.click(5, 880);
    await sleep(80);
    check(`AC-T03-N3 ${key} bấm ngoài → 0`, (await openCount(page)) === 0);
    await keyOpen(page, 0);
    await page.locator('header-nav details').first().locator('a').last().focus();
    await page.keyboard.press('Tab');
    await sleep(80);
    check(`AC-T03-N3 ${key} Tab ra khỏi link cuối → 0`, (await openCount(page)) === 0);
    await keyOpen(page, 0);
    await page.setViewportSize({ width: 1024, height: 800 });
    await sleep(150);
    check(`AC-T03-N3 ${key} 1440 → 1024 → 0`, (await openCount(page)) === 0);
  } catch (e) { check(`AC-T03-N3 ${key} lỗi`, false, e.message); }
  await browser.close();
}

async function nativeCases(label, page) {
  const first = summaries(page).first();
  await first.click();
  const a = (await openCount(page)) === 1;
  await first.click();
  const b = (await openCount(page)) === 0;
  await first.focus();
  await page.keyboard.press('Enter');
  const c = (await openCount(page)) === 1;
  await page.keyboard.press('Enter');
  const d = (await openCount(page)) === 0;
  check(`AC-T03-N4 ${label} bấm/Enter mở-đóng`, a && b && c && d, [a, b, c, d].join());
  const links = await page.evaluate(() => [...document.querySelectorAll('header-nav details a')].every((el) => el.getAttribute('href')));
  check(`AC-T03-N4 ${label} mọi link có href`, links);
  await first.click();
  const target = await page.locator('header-nav details').first().locator('a').nth(1).getAttribute('href');
  await Promise.all([page.waitForURL((u) => u.pathname + u.search === target, { timeout: 15000 }), page.locator('header-nav details').first().locator('a').nth(1).click()]);
  check(`AC-T03-N4 ${label} link cấp 2 đúng trang`, true, target);
}

async function nojs() {
  for (const key of ['f1', 'f2']) {
    const a = await open({ key });
    try {
      await a.page.route('**/header-nav.js*', (route) => route.abort());
      await a.page.reload({ waitUntil: 'load' });
      check(`AC-T03-N4 ${key} (a) element không đăng ký`, !(await a.page.evaluate(() => !!customElements.get('header-nav'))));
      await nativeCases(`${key}(a)`, a.page);
    } catch (e) { check(`AC-T03-N4 ${key}(a) lỗi`, false, e.message); }
    await a.browser.close();
    const b = await open({ key, contextOptions: { javaScriptEnabled: false } });
    try { await nativeCases(`${key}(b)`, b.page); } catch (e) { check(`AC-T03-N4 ${key}(b) lỗi`, false, e.message); }
    await b.browser.close();
  }
}

// Only the types header-nav listens to on the document: other scripts add their own listeners lazily.
async function documentListenerCount(client) {
  const { result } = await client.send('Runtime.evaluate', { expression: 'document' });
  const { listeners } = await client.send('DOMDebugger.getEventListeners', { objectId: result.objectId });
  const own = listeners.filter((l) => ['keydown', 'pointerdown'].includes(l.type)).length;
  console.log(`  (document: ${listeners.length} tổng, ${own} keydown+pointerdown)`);
  return own;
}

// Two header-nav on one page print the script tag twice: a top-level const would throw on the second run.
async function noPageErrorOnTwoHeaders() {
  const { browser, page } = await openPreview({ path: '/?view=qa-header-layouts', browserName: engine, viewport: DESKTOP, noPopup: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  try {
    await page.reload({ waitUntil: 'load' });
    const navs = await page.evaluate(() => document.querySelectorAll('header-nav').length);
    // Errors of other theme scripts (e.g. account-loader.js) are not this task's: only header-nav's own are counted.
    const own = errors.filter((message) => /HOVER_CLOSE_DELAY_MS|INLINE_NAV_QUERY|PARENT_LINK_SELECTOR|header-nav/.test(message));
    check('AC-T03-N5 qa-header-layouts (F1-F3) 0 pageerror của header-nav', own.length === 0 && navs >= 2, `${navs} header-nav, ${own.length} lỗi của header-nav (${errors.length} tổng) ${own[0] || ''}`);
  } catch (e) { check('AC-T03-N5 pageerror lỗi', false, e.message); }
  await browser.close();
}

// A screen reader click (detail > 0, no pointerdown) after a mouse click must not be read as a mouse click.
async function syntheticClickAfterMouse() {
  const { browser, page } = await open({ key: 'f1' });
  try {
    await page.evaluate(() => {
      window.qaParentClicks = 0;
      document.querySelector('header-nav a[data-header-nav-parent-link]').addEventListener('click', (e) => { window.qaParentClicks += 1; e.preventDefault(); });
    });
    await summaries(page).first().hover();
    await summaries(page).first().click();
    await sleep(150);
    await page.mouse.move(700, 700);
    await sleep(500);
    await page.evaluate(() => document.querySelector('header-nav summary').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 })));
    await sleep(150);
    const clicks = await page.evaluate(() => window.qaParentClicks);
    check('AC-T03-N5 click tổng hợp sau chuột không theo link, url giữ', clicks === 1 && pathOf(page) === '/', `theo link ${clicks} lần, ${pathOf(page)}`);
  } catch (e) { check('AC-T03-N5 click tổng hợp lỗi', false, e.message); }
  await browser.close();
}

async function lifecycle() {
  await noPageErrorOnTwoHeaders();
  await syntheticClickAfterMouse();
  const requests = [];
  const { browser, page, context } = await open({ key: 'f1' });
  try {
    page.on('request', (r) => /header-nav\.js/.test(r.url()) && requests.push(r.url()));
    await page.reload({ waitUntil: 'load' });
    check('AC-T03-P1 1 request header-nav.js ở F1', new Set(requests.map((u) => u.split('?')[0])).size === 1, `${requests.length} request`);
    const html = await page.evaluate(() => [...document.scripts].filter((s) => /header-nav\.js/.test(s.src)).map((s) => s.defer));
    check('AC-T03-P1 thẻ có defer', html.length > 0 && html.every(Boolean));
    if (engine !== 'chromium') return;
    await page.evaluate(() => {
      const clone = document.querySelector('header-nav').cloneNode(true);
      clone.dataset.openOn = 'click';
      clone.id = 'qa-clone';
      clone.querySelectorAll('details').forEach((d) => d.setAttribute('name', 'qa-clone-group'));
      document.querySelector('main').prepend(clone);
      clone.style.display = 'flex';
    });
    const client = await context.newCDPSession(page);
    const reattach = () => page.evaluate(() => { const nav = document.querySelector('header-nav'); const parent = nav.parentElement; nav.remove(); parent.append(nav); });
    // One warm-up cycle and a pause first: other theme scripts add their own document listeners lazily after load.
    await reattach();
    await sleep(1000);
    const before = await documentListenerCount(client);
    for (let i = 0; i < 5; i++) await reattach();
    const after = await documentListenerCount(client, page);
    check('AC-T03-N5 listener document sau 5 lần gỡ/gắn', before === after, `${before} → ${after}`);
    await page.evaluate(() => {
      window.qaParentClicks = 0;
      const link = document.querySelector('header-nav a[data-header-nav-parent-link]');
      link.addEventListener('click', (e) => { window.qaParentClicks += 1; e.preventDefault(); });
    });
    await summaries(page).first().hover();
    await summaries(page).first().click();
    await sleep(150);
    check('AC-T03-N5 một lần bấm → một lần theo link', (await page.evaluate(() => window.qaParentClicks)) === 1);
    await page.mouse.move(700, 700);
    await sleep(500);
    const cloneSummary = page.locator('#qa-clone summary').first();
    await cloneSummary.click();
    const states = await page.evaluate(() => ({ clone: document.querySelectorAll('#qa-clone details[open]').length, first: [...document.querySelectorAll('header-nav:not(#qa-clone) details[open]')].length }));
    check('AC-T03-N5 instance độc lập (mở ở clone không đổi bản gốc)', states.clone === 1 && states.first === 0, JSON.stringify(states));
  } catch (e) { check('AC-T03-N5 lỗi', false, e.message); }
  await browser.close();
}

async function axOpenState(client, name) {
  await client.send('Accessibility.enable');
  await sleep(300);
  const { nodes } = await client.send('Accessibility.getFullAXTree');
  const node = nodes.find((n) => n.name && String(n.name.value).toLowerCase().startsWith(name.toLowerCase()) && n.properties?.some((p) => p.name === 'expanded'));
  return node?.properties.find((p) => p.name === 'expanded')?.value.value;
}

async function keyboardCases(key, client) {
  const { browser, page, context } = await open({ key });
  try {
    const client2 = client ? await context.newCDPSession(page) : null;
    const first = summaries(page).first();
    await first.focus();
    await page.keyboard.press('Enter');
    const a = (await openCount(page)) === 1 && pathOf(page) === '/';
    if (client2) check(`AC-T03-A1 ${key} cây AX expanded=true khi mở`, (await axOpenState(client2, 'Dresses')) === true);
    await page.keyboard.press('Enter');
    const b = (await openCount(page)) === 0;
    await page.keyboard.press('Space');
    const c = (await openCount(page)) === 1;
    await page.keyboard.press('Space');
    const d = (await openCount(page)) === 0;
    check(`AC-T03-A1 ${key} Enter/Space mở-đóng, url giữ`, a && b && c && d, [a, b, c, d].join());
    await page.keyboard.press('Enter');
    await page.locator('header-nav details').first().locator('a').nth(1).focus();
    await page.keyboard.press('Escape');
    await sleep(80);
    const onSummary = await page.evaluate(() => document.activeElement === document.querySelector('header-nav summary'));
    check(`AC-T03-A1 ${key} Esc trong bảng → đóng, focus về summary`, (await openCount(page)) === 0 && onSummary);
    if (key === 'f1') {
      await page.evaluate(() => { window.qaOutside = [...document.querySelectorAll('site-header a:not(header-nav a), site-header button')].find((el) => el.getClientRects().length); window.qaOutside.focus(); });
      await page.mouse.move(5, 880);
      await first.hover();
      await sleep(100);
      const before = await openCount(page);
      await page.keyboard.press('Escape');
      await sleep(80);
      const same = await page.evaluate(() => document.activeElement === window.qaOutside);
      check('AC-T03-A1 f1 Esc (hover, focus ngoài) → đóng, focus giữ', before === 1 && (await openCount(page)) === 0 && same, `open trước=${before}`);
      await page.mouse.move(700, 700);
    }
    await page.keyboard.press('Escape');
    check(`AC-T03-A1 ${key} Esc khi không mở: không làm gì`, (await openCount(page)) === 0);
  } catch (e) { check(`AC-T03-A1 ${key} lỗi`, false, e.message); }
  await browser.close();
}

async function keyboard() {
  for (const key of ['f1', 'f2']) await keyboardCases(key, engine === 'chromium');
}

async function stuckAndHide(page, key) {
  await page.evaluate(() => window.scrollTo(0, 1500));
  await sleep(500);
  const stuck = await page.evaluate(() => document.querySelector('site-header').hasAttribute('data-stuck'));
  check(`AC-T03-N6b ${key} cuộn quá header → data-stuck`, stuck);
  const hides = await page.evaluate(() => document.querySelector('site-header').hasAttribute('data-hide-on-scroll'));
  if (hides) {
    await page.mouse.wheel(0, 600);
    await sleep(600);
    check(`AC-T03-N6b ${key} hide_on_scroll → data-hidden`, await page.evaluate(() => document.querySelector('site-header').hasAttribute('data-hidden')));
  }
}

async function menuAndSearch(key, width) {
  const { browser, page } = await open({ key: 'f0', viewport: { width, height: 800 } });
  try {
    const menu = page.locator('.site-header__menu').first();
    await menu.click();
    await settle(page, 'body');
    const dialogOpen = await page.evaluate(() => !!document.querySelector('dialog[open]'));
    await page.keyboard.press('Escape');
    await settle(page, 'body');
    const back = await page.evaluate(() => document.activeElement?.classList.contains('site-header__menu'));
    check(`AC-T03-N6b ${width} nút Menu mở drawer, Esc trả focus`, dialogOpen && back, `mở=${dialogOpen} focusVề=${back}`);
    await page.locator('[data-search-drawer-trigger]').first().click();
    await settle(page, 'body');
    check(`AC-T03-N6b ${width} link tìm kiếm mở hộp`, await page.evaluate(() => !!document.querySelector('dialog[open], [data-search-drawer][open]')));
  } catch (e) { check(`AC-T03-N6b ${width} lỗi`, false, e.message); }
  await browser.close();
}

async function regress() {
  for (const key of ['f1', 'f2', 'f3']) {
    const { browser, page } = await open({ key });
    try { await stuckAndHide(page, key); } catch (e) { check(`AC-T03-N6b ${key} lỗi`, false, e.message); }
    await browser.close();
  }
  for (const width of [1024, 375]) await menuAndSearch('f1', width);
}

const modes = { hover, click, touch, close: async () => { await closeCases('f1'); await closeCases('f2'); }, nojs, lifecycle, keyboard, regress };

(async () => {
  if (!modes[mode]) { console.error('mode không hợp lệ: ' + Object.keys(modes).join('|')); process.exit(2); }
  await modes[mode]();
  console.log(`${results.filter(Boolean).length}/${results.length} PASS (${engine} ${mode})`);
  process.exit(results.every(Boolean) ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
