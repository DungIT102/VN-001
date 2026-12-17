/**
 * localization-search-fn.cjs — PRD-06b T03-04 functional QA: country search box in localization dialog.
 * Chạy từ tools/:
 *   QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/localization-search-fn.cjs --browser=chromium|firefox|webkit
 * chromium: N1 (a,b), N2, N3 (JS tắt, 1440 + 375), editor (thay outerHTML section header). firefox/webkit: chỉ N2.
 * Log trình duyệt chỉ đếm lỗi console/pageerror (không tính vi phạm của proxy/CDN không thuộc theme: ghi riêng).
 */
const { openPreview, settle } = require('./preview.cjs');
const browserName = (process.argv.find((a) => a.startsWith('--browser=')) || '=chromium').split('=')[1];
const PATH = '/?view=qa-localization';
const HDR = '.localization-form__trigger--header .localization-form__toggle';
const DRW = '.localization-form__trigger--drawer .localization-form__toggle';
const BOX = 'dialog[id^=Localization-][open]';
const INPUT = `${BOX} [data-localization-search-input]`;
const ROWS = `${BOX} [data-localization-search-item]`;
const MENU = '.site-header__menu';
const FOCUS_WAIT = 300;
const VP = { width: 1440, height: 900 };

const press = async (page, sel) => {
  const l = page.locator(sel).first();
  await l.scrollIntoViewIfNeeded();
  const b = await l.boundingBox();
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
};
const openBox = async (page, sel = HDR) => { await press(page, sel); await page.waitForSelector(BOX); await settle(page); };
const closeBox = async (page) => { await page.waitForTimeout(0); };

// Trạng thái hộp đang mở + tập dòng kỳ vọng tự tính từ DOM
const state = (page, q) => page.evaluate((q) => {
  const strip = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').trim();
  const d = document.querySelector('dialog[id^=Localization-][open]');
  const items = [...d.querySelectorAll('[data-localization-search-item]')];
  const shown = items.map((li, i) => (li.hidden ? -1 : i)).filter((i) => i >= 0);
  const want = q == null ? null : items.map((li, i) => (strip(li.textContent).includes(strip(q)) ? i : -1)).filter((i) => i >= 0);
  const groups = [...d.querySelectorAll('[data-localization-search-group]')];
  const st = d.querySelector('[data-localization-search-status]');
  const inp = d.querySelector('[data-localization-search-input]');
  return {
    total: items.length, shown: shown.length, match: want ? JSON.stringify(shown) === JSON.stringify(want) : null, want: want && want.length,
    groupsVisible: groups.filter((g) => !g.hidden).length, groups: groups.length,
    groupText: groups.filter((g) => !g.hidden).map((g) => [g.querySelector('h3')?.textContent, [...g.querySelectorAll('li:not([hidden]) .localization-form__option-name')].map((n) => n.textContent)]),
    status: st ? st.textContent : null, value: inp ? inp.value : null,
    h3Hidden: groups.filter((g) => g.hidden).map((g) => g.querySelector('h3')?.textContent || '(no h3)'),
    h3Shown: groups.filter((g) => !g.hidden).map((g) => { const h = g.querySelector('h3'); return h ? h.getClientRects().length > 0 : null; }),
  };
}, q);

const collect = (page) => {
  const log = { errors: [], posts: [] };
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') log.errors.push(`${m.type()}: ${m.text().slice(0, 160)} @ ${(m.location() || {}).url || ''}`); });
  page.on('pageerror', (e) => log.errors.push('pageerror: ' + e.message.slice(0, 160)));
  page.on('request', (r) => { if (r.method() === 'POST' && /\/localization/.test(r.url())) log.posts.push(r.url()); });
  return log;
};

async function n1a(out) {
  const { browser, page } = await openPreview({ path: PATH, noPopup: true, browserName, viewport: VP });
  const log = collect(page);
  try {
    await openBox(page);
    const res = {};
    for (const q of ['viet', 'VIÊT', 'vnd', '  eur ']) {
      await page.locator(INPUT).fill(q);
      const s = await state(page, q);
      res[q] = { ok: s.match === true && s.shown === s.want && s.shown > 0, shown: s.shown, want: s.want, status: s.status };
    }
    await page.locator(INPUT).fill('zzzz');
    let s = await state(page, 'zzzz');
    res.zzzz = { ok: s.shown === 0 && s.groupsVisible === 0 && s.status === 'No results found', shown: s.shown, groupsVisible: s.groupsVisible, status: s.status };
    await page.locator(INPUT).fill('');
    s = await state(page, '');
    res.cleared = { ok: s.shown === 29 && s.status === '', shown: s.shown, status: s.status };
    out.N1a = { ok: Object.values(res).every((r) => r.ok), res, errors: log.errors };
  } finally { await browser.close(); }
}

async function n1b(out) {
  const { browser, context, page } = await openPreview({ path: PATH, noPopup: true, browserName, viewport: VP });
  const log = collect(page);
  try {
    const group = '<div data-localization-search-group><h3 class="localization-form__heading body-sm">Languages</h3><ul class="localization-form__list" role="list">'
      + '<li class="localization-form__item" data-localization-search-item><button type="submit" class="localization-form__option body-sm" name="language_code" value="fr"><span class="localization-form__option-name">Français</span></button></li>'
      + '<li class="localization-form__item" data-localization-search-item><button type="submit" class="localization-form__option body-sm" name="language_code" value="de"><span class="localization-form__option-name">Deutsch</span></button></li>'
      + '</ul></div>';
    await context.route((u) => u.pathname === '/' , async (route) => {
      if (route.request().resourceType() !== 'document') return route.continue();
      const res = await route.fetch();
      let body = await res.text();
      body = body.replace(/(<span class="localization-form__option-name">)Denmark(<\/span>)/g, '$1Đan Mạch$2')
        .replace(/(<span class="localization-form__option-name">)Finland(<\/span>)/g, '$1Åland$2')
        .replace(/(<form[^>]*localization-form--dialog[^>]*>[\s\S]*?)(<\/form>)/g, `$1${group}$2`);
      await route.fulfill({ response: res, body });
    });
    await page.reload({ waitUntil: 'load' });
    await openBox(page);
    const pre = await state(page, '');
    const res = { before: { shown: pre.shown, total: pre.total, groups: pre.groups } };
    for (const [q, name] of [['dan mach', 'Đan Mạch'], ['aland', 'Åland'], ['francais', 'Français']]) {
      await page.locator(INPUT).fill(q);
      const s = await state(page, q);
      const rows = s.groupText.flatMap((g) => g[1]);
      res[q] = { ok: s.shown === 1 && rows[0] === name && s.groupsVisible === 1 && s.h3Hidden.length === s.groups - 1, shown: s.shown, rows, groupsVisible: s.groupsVisible, hiddenGroups: s.h3Hidden, shownH3: s.groupText.map((g) => g[0]) };
    }
    out.N1b = { ok: Object.entries(res).filter(([k]) => k !== 'before').every(([, r]) => r.ok) && pre.groups >= 2, res, errors: log.errors };
  } finally { await browser.close(); }
}

async function n2(out) {
  const { browser, page } = await openPreview({ path: PATH, noPopup: true, browserName, viewport: VP });
  const log = collect(page);
  const res = {};
  const url0 = page.url();
  const reopenOk = async () => { await page.waitForTimeout(FOCUS_WAIT); await openBox(page); const s = await state(page, ''); return s.value === '' && s.shown === 29 && s.status === ''; };
  try {
    await openBox(page);
    // Enter rỗng và có chữ
    await page.locator(INPUT).press('Enter');
    await page.waitForTimeout(500);
    res.enterEmpty = { ok: log.posts.length === 0 && page.url() === url0 && (await page.locator(BOX).count()) === 1, posts: log.posts.length };
    await page.locator(INPUT).fill('viet');
    await page.locator(INPUT).press('Enter');
    await page.waitForTimeout(500);
    res.enterViet = { ok: log.posts.length === 0 && page.url() === url0 && (await page.locator(BOX).count()) === 1, posts: log.posts.length, shown: (await state(page, 'viet')).shown };
    // Lọc ở header không đổi danh sách footer (các dialog khác)
    res.otherDialogsUntouched = await page.evaluate(() => {
      const ds = [...document.querySelectorAll('dialog[id^=Localization-]')].filter((d) => !d.open);
      return { count: ds.length, ok: ds.length > 0 && ds.every((d) => d.querySelectorAll('[data-localization-search-item][hidden]').length === 0), ids: ds.map((d) => d.id) };
    });
    // X
    await page.locator(`${BOX} .overlay-dialog__close`).click();
    await page.waitForSelector(BOX, { state: 'detached' });
    res.closeX = { ok: await reopenOk() };
    // Esc (tối đa 2 lần)
    await page.locator(INPUT).fill('viet');
    let escs = 0;
    for (; escs < 2 && (await page.locator(BOX).count()); ) { await page.keyboard.press('Escape'); escs++; await page.waitForTimeout(200); }
    await page.waitForSelector(BOX, { state: 'detached' });
    res.closeEsc = { ok: await reopenOk(), escs };
    // Bấm ngoài
    await page.locator(INPUT).fill('viet');
    await page.mouse.click(5, 5);
    await page.waitForSelector(BOX, { state: 'detached', timeout: 4000 }).catch(() => {});
    const closed = (await page.locator(BOX).count()) === 0;
    res.closeOutside = { ok: closed && (await reopenOk()), closed };
    // Footer: mở và đủ 29 dòng
    await page.keyboard.press('Escape'); await page.waitForSelector(BOX, { state: 'detached' }); await page.waitForTimeout(FOCUS_WAIT);
    const footerToggle = await page.evaluate(() => { const t = [...document.querySelectorAll('.localization-form__toggle')].filter((b) => b.closest('footer')); return t.length; });
    if (footerToggle) {
      await openBox(page, 'footer .localization-form__toggle');
      const f = await state(page, '');
      res.footerFull = { ok: f.shown === 29 && f.value === '', shown: f.shown };
      await page.keyboard.press('Escape'); await page.waitForSelector(BOX, { state: 'detached' }); await page.waitForTimeout(FOCUS_WAIT);
    } else res.footerFull = { ok: null, note: 'no footer toggle' };
    // Chọn Vietnam sau lọc => 1 POST
    await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(800);
    await openBox(page);
    await page.locator(INPUT).fill('viet');
    const before = log.posts.length;
    const vn = page.locator(`${BOX} [data-localization-search-item]:not([hidden]) button[value=VN]`);
    const vnCount = await vn.count();
    await Promise.all([page.waitForNavigation({ waitUntil: 'load', timeout: 15000 }).catch(() => null), vn.first().click()]);
    res.submitVN = { ok: vnCount === 1 && log.posts.length - before === 1, vnCount, posts: log.posts.length - before };
    out.N2 = { ok: Object.values(res).every((r) => r.ok !== false && (r.ok || r.ok === null) ), res, errors: log.errors };
  } catch (e) { out.N2 = { ok: false, error: e.message.slice(0, 300), res, errors: log.errors }; }
  finally { await browser.close(); }
}

async function n3(out, width) {
  const mobile = width < 768;
  const { browser, context, page } = await openPreview({ path: PATH, noPopup: true, browserName, viewport: { width, height: 800 }, contextOptions: { javaScriptEnabled: false } });
  const res = {};
  const cookie = async () => (await context.cookies()).filter((c) => c.name === 'localization').map((c) => c.value).join(',');
  const open = async () => {
    if (await page.locator(HDR).first().isVisible()) { await press(page, HDR); }
    else { await press(page, MENU); await page.locator('dialog.menu-drawer[open]').waitFor(); await page.waitForTimeout(400); await press(page, DRW); }
    await page.waitForSelector(BOX);
  };
  const pick = async (code) => {
    await open();
    res[`searchVisible_${code}`] = await page.locator(`${BOX} [data-localization-search-field]`).isVisible();
    res[`rows_${code}`] = await page.locator(`${BOX} [data-localization-search-item]:visible`).count();
    await Promise.all([page.waitForNavigation({ waitUntil: 'load', timeout: 15000 }).catch(() => null), page.locator(`${BOX} button[name=country_code][value=${code}]`).click()]);
    await page.waitForLoadState('load');
    res[`cookie_${code}`] = await cookie();
  };
  try {
    await pick('AT');
    await pick('VN');
    out[`N3_${width}`] = { ok: res.searchVisible_AT === false && res.searchVisible_VN === false && /AT/.test(res.cookie_AT) && /VN/.test(res.cookie_VN) && res.rows_AT === 29, res };
  } catch (e) { out[`N3_${width}`] = { ok: false, error: e.message.slice(0, 300), res }; }
  finally { await browser.close(); }
}

async function editor(out) {
  const { browser, page } = await openPreview({ path: PATH, noPopup: true, browserName, viewport: VP });
  const log = collect(page);
  try {
    const swapped = await page.evaluate(() => {
      const sec = document.querySelector('.site-header').closest('.shopify-section') || document.querySelector('.site-header').parentElement;
      const old = document.querySelector('.site-header');
      sec.outerHTML = sec.outerHTML;
      return document.querySelector('.site-header') !== old;
    });
    await openBox(page);
    await page.locator(INPUT).fill('viet');
    const s = await state(page, 'viet');
    await page.locator(INPUT).fill('zzzz');
    const z = await state(page, 'zzzz');
    out.editor = { ok: swapped && s.match === true && s.shown > 0 && z.shown === 0 && z.status === 'No results found' && log.errors.length === 0, swapped, viet: s.shown, zzzz: z.shown, status: z.status, errors: log.errors };
  } finally { await browser.close(); }
}

(async () => {
  const out = { browser: browserName };
  const run = async (fn, ...a) => { try { await fn(out, ...a); } catch (e) { out[`err_${fn.name}`] = { ok: false, error: e.message.slice(0, 300) }; } };
  if (browserName === 'chromium') {
    await run(n1a); await run(n1b);
  }
  await run(n2);
  if (browserName === 'chromium') {
    await run(n3, 1440); await run(n3, 375); await run(editor);
  }
  for (const [k, v] of Object.entries(out)) console.log(k, JSON.stringify(v));
  process.exitCode = Object.values(out).some((v) => v && v.ok === false) ? 1 : 0;
})();
