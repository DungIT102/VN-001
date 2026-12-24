// PRD-10 Task.03 functional-qa: AC-T03-N1 / N2 / N3 cho newsletter-popup.
// Chạy từ tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/newsletter-popup-t03.cjs <chromium|firefox|webkit> <out.json> [n1|n2|n3|all]
// Ghi chú: delay 0 / show_once tắt / design mode được GIẢ LẬP bằng thay element (đổi data-*) chứ không sửa group.
// CDP đếm listener chỉ chromium. Dùng page.clock (install, tua bằng runFor).
const fs = require('fs');
const { openPreview, STORE, safeGoto } = require('./preview.cjs');

const engine = process.argv[2] || 'chromium';
const out = process.argv[3] || 'result.json';
const which = process.argv[4] || 'all';
const KEY = 'stf-newsletter-dismissed';
const R = { engine, checks: [] };
const rec = (id, name, pass, data) => { R.checks.push({ id, name, pass, data }); console.log(pass ? 'OK  ' : 'FAIL', id, name, JSON.stringify(data ?? '')); };

const INIT = `
  window.__qa = { shows: [], loadAt: null, sets: [], max: 0 };
  addEventListener('load', () => { window.__qa.loadAt = performance.now(); }, { capture: true });
  const sm = HTMLDialogElement.prototype.showModal;
  HTMLDialogElement.prototype.showModal = function () {
    sm.apply(this, arguments);
    const q = window.__qa; q.shows.push({ t: performance.now(), id: this.id, connected: this.isConnected });
    q.max = Math.max(q.max, document.querySelectorAll('dialog:modal').length);
  };
  const ss = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) { window.__qa.sets.push(String(k)); return ss.apply(this, arguments); };
`;
const THROW = `
  Storage.prototype.getItem = function () { throw new Error('qa getItem'); };
  Storage.prototype.setItem = function () { throw new Error('qa setItem'); };
`;

async function fresh(ctx, { clock = true, throwLS = false, clearLS = true } = {}) {
  const page = await ctx.newPage();
  const logs = [];
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) logs.push({ type: m.type(), text: m.text(), url: m.location().url }); });
  page.on('pageerror', (e) => logs.push({ type: 'pageerror', text: String(e.message), stack: e.stack || '' }));
  await page.addInitScript(INIT);
  if (throwLS) await page.addInitScript(THROW);
  if (clock) await page.clock.install({ time: Date.now() });
  await safeGoto(page, STORE + '/', { waitUntil: 'load' });
  if (clearLS && !throwLS) {
    await page.evaluate((k) => { localStorage.removeItem(k); localStorage.removeItem('stf-newsletter-subscribed'); }, KEY);
    await page.evaluate(() => { window.__qa.shows = []; window.__qa.sets = []; });
    // nạp lại để timer chạy với kho trống (đồng hồ giả vẫn giữ)
    await page.reload({ waitUntil: 'load' });
    await page.evaluate(() => { window.__qa.shows = []; window.__qa.sets = []; });
  }
  page._logs = logs;
  return page;
}
const isOpen = (p) => p.evaluate(() => !!document.querySelector('newsletter-popup dialog')?.open);
const modalCount = (p) => p.evaluate(() => document.querySelectorAll('dialog:modal').length);
const settle = async (p, n = 30) => { for (let i = 0; i < n; i++) { if (await isOpen(p)) return true; await p.clock.runFor(100); await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => r()))); } return false; };
const settleKey = async (p) => { for (let i = 0; i < 30; i++) { if (await getKey(p)) return; await p.clock.runFor(50); await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => r()))); } };
const nlLogs = (p) => p._logs.filter((l) => /newsletter-popup/.test((l.url || '') + (l.stack || '') + l.text));
const getKey = (p) => p.evaluate((k) => localStorage.getItem(k), KEY);

async function n1(ctx) {
  // a) thời điểm mở thật (không clock), delay mặc định
  {
    const p = await fresh(ctx, { clock: false });
    await p.waitForFunction(() => document.querySelector('newsletter-popup dialog')?.open, null, { timeout: 15000 });
    const d = await p.evaluate(() => ({ delta: window.__qa.shows[0].t - window.__qa.loadAt, n: window.__qa.shows.length }));
    rec('N1', 'mở ở load + 5 s ±0,5 s', Math.abs(d.delta - 5000) <= 500 && d.n === 1, d);
    await p.close();
  }
  // b) delay 0 (giả lập đổi data-delay rồi thay element)
  {
    const p = await fresh(ctx, { clock: false });
    await p.evaluate(() => { const e = document.querySelector('newsletter-popup'); e.dialogReset = 1; e.d.open && e.d.close(); });
    await p.evaluate(() => { window.__qa.shows = []; localStorage.removeItem('stf-newsletter-dismissed'); const e = document.querySelector('newsletter-popup'); const c = e.cloneNode(true); c.setAttribute('data-delay', '0'); window.__t0 = performance.now(); e.replaceWith(c); });
    await p.waitForFunction(() => window.__qa.shows.length > 0, null, { timeout: 3000 });
    const d = await p.evaluate(() => window.__qa.shows[0].t - window.__t0);
    rec('N1', 'delay 0 (giả lập data-delay=0) mở ≤0,5 s sau connect', d <= 500, { ms: Math.round(d) });
    await p.close();
  }
  // c) X / Esc / nền → dismissed = now + 30 ngày
  for (const how of ['X', 'Esc', 'backdrop']) {
    const p = await fresh(ctx);
    await p.clock.runFor(5200);
    const opened = await isOpen(p);
    if (how === 'X') await p.click('newsletter-popup .overlay-dialog__close');
    else if (how === 'Esc') await p.keyboard.press('Escape');
    else await p.mouse.click(4, 4);
    await settleKey(p);
    const v = await getKey(p);
    const now = await p.evaluate(() => Date.now());
    const expect = now + 2592e6;
    const closed = !(await isOpen(p));
    rec('N1', `đóng bằng ${how} → dismissed = now+30d ±1 phút`, opened && closed && v && Math.abs(Number(v) - expect) <= 60000, { opened, closed, v, diffMs: v ? Number(v) - expect : null });
    // nạp lại → không mở trong 40 s
    if (how === 'X') {
      await p.reload({ waitUntil: 'load' });
      await p.clock.runFor(40000);
      rec('N1', 'nạp lại sau đóng → không mở trong 40 s', !(await isOpen(p)), { shows: await p.evaluate(() => window.__qa.shows.length) });
      // hạn quá khứ → mở
      await p.evaluate((k) => localStorage.setItem(k, String(Date.now() - 1000)), KEY);
      await p.reload({ waitUntil: 'load' });
      await p.clock.runFor(5200);
      rec('N1', 'hạn quá khứ → mở', await isOpen(p), {});
    }
    await p.close();
  }
  // d) show_once tắt → 0 ghi
  {
    const p = await fresh(ctx);
    await p.evaluate(() => { const e = document.querySelector('newsletter-popup'); const c = e.cloneNode(true); c.setAttribute('data-show-once', 'false'); e.replaceWith(c); window.__qa.sets = []; });
    await p.clock.runFor(5200);
    const open = await isOpen(p);
    await p.keyboard.press('Escape');
    await p.clock.runFor(100);
    const sets = await p.evaluate(() => window.__qa.sets.filter((k) => /newsletter/.test(k)));
    rec('N1', 'show_once tắt (giả lập) → mở, đóng, 0 ghi localStorage', open && sets.length === 0 && (await getKey(p)) === null, { open, sets });
    // show_once tắt: dù có dismissed tương lai vẫn mở
    await p.close();
  }
  // e) localStorage ném
  {
    const p = await fresh(ctx, { throwLS: true });
    await p.clock.runFor(5200);
    const open = await isOpen(p);
    await p.keyboard.press('Escape');
    await p.clock.runFor(100);
    const l = nlLogs(p);
    rec('N1', 'localStorage ném → vẫn mở, đóng được, 0 lỗi newsletter-popup.js', open && !(await isOpen(p)) && l.length === 0, { open, logs: l, allLogs: p._logs.length });
    await p.close();
  }
}

async function n2(ctx) {
  // cart drawer mở lúc đến giờ
  {
    const p = await fresh(ctx);
    await p.click('[data-cart-drawer-trigger]');
    const cartOpen = await p.evaluate(() => !!document.querySelector('dialog[open]:not(newsletter-popup dialog)'));
    await p.clock.runFor(6000);
    const popAt = await isOpen(p);
    rec('N2', 'đến giờ khi cart drawer mở → popup KHÔNG mở', cartOpen && !popAt && (await modalCount(p)) === 1, { cartOpen, popAt, modals: await modalCount(p) });
    await p.keyboard.press('Escape');
    const after = await settle(p);
    const mx = await p.evaluate(() => window.__qa.max);
    rec('N2', 'đóng cart drawer → popup mở, ≤1 dialog:modal', after && mx <= 1 && (await modalCount(p)) === 1, { after, maxModals: mx });
    await p.close();
  }
  // focus ô nhập
  {
    const p = await fresh(ctx);
    await p.evaluate(() => { const i = document.createElement('input'); i.id = 'qa-in'; i.style.cssText = 'position:fixed;top:0;left:0;z-index:1'; document.body.append(i); i.focus(); });
    await p.clock.runFor(6000);
    const during = await isOpen(p);
    await p.evaluate(() => document.getElementById('qa-in').blur());
    await p.clock.runFor(100);
    const after = await isOpen(p);
    rec('N2', 'focus ở ô nhập lúc đến giờ → không mở; focusout → mở', !during && after && (await p.evaluate(() => window.__qa.max)) <= 1, { during, after });
    await p.close();
  }
  // search drawer + gõ
  {
    const p = await fresh(ctx);
    await p.locator('[data-search-drawer-trigger]:visible').first().click();
    await p.waitForFunction(() => document.querySelector('dialog[open]:not(newsletter-popup dialog)'));
    await p.keyboard.type('ab');
    await p.clock.runFor(6000);
    const during = await isOpen(p);
    await p.keyboard.press('Escape');
    const midOpen = await p.evaluate(() => !!document.querySelector('dialog[open]:not(newsletter-popup dialog)'));
    if (midOpen) await p.keyboard.press('Escape'); // Esc đầu có thể chỉ xóa chữ
    const after = await settle(p);
    rec('N2', 'search drawer mở + đang gõ → không mở; đóng → mở', !during && after && (await p.evaluate(() => window.__qa.max)) <= 1, { during, after, maxModals: await p.evaluate(() => window.__qa.max) });
    await p.close();
  }
}

async function cdpCounts(p, cdp) {
  const res = {};
  for (const [name, expr] of [['document', 'document'], ['window', 'window']]) {
    const { result } = await cdp.send('Runtime.evaluate', { expression: expr });
    const { listeners } = await cdp.send('DOMDebugger.getEventListeners', { objectId: result.objectId });
    res[name] = listeners.length;
    res[name + 'Types'] = listeners.map((l) => l.type).sort().join(',');
  }
  return res;
}

async function n3(ctx) {
  const replace5 = (p) => p.evaluate(() => {
    for (let i = 0; i < 5; i++) {
      const e = document.querySelector('newsletter-popup');
      if (i % 2 === 0) { const c = e.cloneNode(true); e.replaceWith(c); }
      else { const parent = e.parentNode; const nx = e.nextSibling; e.remove(); parent.insertBefore(e, nx); }
    }
  });
  const toDesign = (p) => p.evaluate(() => { const e = document.querySelector('newsletter-popup'); const c = e.cloneNode(true); c.setAttribute('data-design-mode', 'true'); e.replaceWith(c); window.__qa.sets = []; window.__qa.shows = []; });
  const ev = (p, t, sectionId) => p.evaluate(([t, s]) => document.dispatchEvent(new CustomEvent('shopify:section:' + t, { detail: { sectionId: s } })), [t, sectionId]);

  // design mode giả lập
  {
    const p = await fresh(ctx);
    const sid = await p.evaluate(() => document.querySelector('newsletter-popup').dataset.sectionId);
    await toDesign(p);
    await p.clock.runFor(6000);
    rec('N3', `design mode (giả lập data-design-mode=true; sectionId=${sid}): không tự mở sau 6 s`, !(await isOpen(p)), {});
    await ev(p, 'select', 'sai-id'); await p.clock.runFor(50);
    rec('N3', 'select sectionId sai → bỏ qua', !(await isOpen(p)), {});
    await ev(p, 'select', sid); await p.clock.runFor(50);
    rec('N3', 'select sectionId đúng → mở', await isOpen(p), {});
    await ev(p, 'deselect', 'sai-id'); await p.clock.runFor(50);
    rec('N3', 'deselect sectionId sai → vẫn mở', await isOpen(p), {});
    await ev(p, 'deselect', sid); await p.clock.runFor(50);
    const closed = !(await isOpen(p));
    const sets = await p.evaluate(() => window.__qa.sets.filter((k) => /newsletter/.test(k)));
    rec('N3', 'deselect đúng → đóng; design mode 0 ghi localStorage', closed && sets.length === 0 && (await getKey(p)) === null, { closed, sets });
    // select lặp 2 lần → mở 1 lần
    await p.evaluate(() => { window.__qa.shows = []; });
    await ev(p, 'deselect', sid); await p.clock.runFor(50); await p.evaluate(() => { window.__qa.shows = []; });
    await ev(p, 'select', sid); await ev(p, 'select', sid); await p.clock.runFor(50);
    rec('N3', 'select 2 lần liên tiếp → 1 showModal', (await p.evaluate(() => window.__qa.shows.length)) === 1 && (await modalCount(p)) === 1, { shows: await p.evaluate(() => window.__qa.shows.length) });
    await p.close();
  }
  // thay element ×5, mode thường
  {
    const p = await fresh(ctx);
    const cdp = engine === 'chromium' ? await ctx.newCDPSession(p) : null;
    const base = cdp ? await cdpCounts(p, cdp) : null;
    await replace5(p);
    const after = cdp ? await cdpCounts(p, cdp) : null;
    await p.clock.runFor(6000);
    const shows = await p.evaluate(() => window.__qa.shows);
    rec('N3', 'thay/gỡ-gắn element ×5 (thường): 1 showModal, 0 timer rò (không showModal trên phần tử đã gỡ)', shows.length === 1 && shows[0].connected && (await modalCount(p)) === 1, { shows });
    rec('N3', 'CDP listener document/window không tăng (thường)', !cdp || (after.document <= base.document && after.window <= base.window), { base, after, note: cdp ? '' : 'chỉ chromium' });
    await p.close();
  }
  // thay ×5 khi đang chờ (cart mở → listener wait 'close' trên document)
  {
    const p = await fresh(ctx);
    const cdp = engine === 'chromium' ? await ctx.newCDPSession(p) : null;
    const base = cdp ? await cdpCounts(p, cdp) : null;
    await p.click('[data-cart-drawer-trigger]');
    await p.clock.runFor(6000);
    const waiting = cdp ? await cdpCounts(p, cdp) : null;
    await replace5(p);
    await p.clock.runFor(6000);
    const after = cdp ? await cdpCounts(p, cdp) : null;
    rec('N3', 'thay ×5 khi popup đang chờ (listener close/focusout): document listener sau ≤ trước + 0 (không nhân)', !cdp || (after.document <= waiting.document), { base, waiting, after, note: cdp ? '' : 'chỉ chromium' });
    await p.keyboard.press('Escape'); await settle(p);
    const sh = await p.evaluate(() => window.__qa.shows.filter((s) => s.id === 'NewsletterPopup'));
    rec('N3', 'sau thay ×5 + đóng cart: popup mở đúng 1 lần', sh.length === 1 && (await isOpen(p)), { sh });
    await p.close();
  }
  // thay ×5 trong design mode
  {
    const p = await fresh(ctx);
    const sid = await p.evaluate(() => document.querySelector('newsletter-popup').dataset.sectionId);
    await toDesign(p);
    const cdp = engine === 'chromium' ? await ctx.newCDPSession(p) : null;
    const base = cdp ? await cdpCounts(p, cdp) : null;
    await replace5(p);
    const after = cdp ? await cdpCounts(p, cdp) : null;
    await ev(p, 'select', sid); await p.clock.runFor(50);
    const shows = await p.evaluate(() => window.__qa.shows.length);
    rec('N3', 'design mode thay ×5: listener document không tăng, select → mở đúng 1 lần', (!cdp || ['shopify:section:select','shopify:section:deselect'].every((t) => after.documentTypes.split(',').filter((x) => x === t).length === base.documentTypes.split(',').filter((x) => x === t).length)) && shows === 1, { base, after, shows });
    await p.close();
  }
}

(async () => {
  let session;
  try {
    session = await openPreview({ path: '/', browserName: engine, viewport: { width: 1440, height: 900 } });
    await session.page.close();
    const ctx = session.context;
    if (which === 'all' || which === 'n1') await n1(ctx);
    if (which === 'all' || which === 'n2') await n2(ctx);
    if (which === 'all' || which === 'n3') await n3(ctx);
  } catch (e) {
    R.error = String(e.stack || e);
    console.error('ERROR', R.error);
  } finally {
    fs.writeFileSync(out, JSON.stringify(R, null, 2));
    if (session) await session.browser.close();
  }
})();
