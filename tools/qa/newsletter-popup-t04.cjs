// PRD-10 Task.04 functional-qa: AC-T04-N1 (customer_posted=true) / N2 (lỗi tiêm DOM + JS tắt). KHÔNG gửi form thật: chặn mọi POST /contact.
// Chạy từ tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/newsletter-popup-t04.cjs <chromium|firefox|webkit> <outDir>
const fs = require('fs');
const path = require('path');
const { openPreview, STORE, safeGoto } = require('./preview.cjs');

const engine = process.argv[2] || 'chromium';
const outDir = process.argv[3] || '.';
fs.mkdirSync(outDir, { recursive: true });
const DKEY = 'stf-newsletter-dismissed', SKEY = 'stf-newsletter-subscribed';
const R = { engine, checks: [], posts: [] };
const rec = (id, name, pass, data) => { R.checks.push({ id, name, pass, data }); console.log(pass ? 'OK  ' : 'FAIL', id, name, JSON.stringify(data ?? '')); };

async function mk(ctx, { init } = {}) {
  const page = await ctx.newPage();
  page._logs = [];
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) page._logs.push({ type: m.type(), text: m.text(), url: m.location().url }); });
  page.on('pageerror', (e) => page._logs.push({ type: 'pageerror', text: String(e.message), stack: e.stack || '' }));
  await page.route(/\/contact(\?|$)/, (route) => {
    if (route.request().method() === 'POST') { R.posts.push(route.request().url()); return route.abort(); }
    return route.continue();
  });
  await page.addInitScript(`window.__qa={shows:[],loadAt:null};addEventListener('load',()=>{window.__qa.loadAt=performance.now()},{capture:true});
    const sm=HTMLDialogElement.prototype.showModal;HTMLDialogElement.prototype.showModal=function(){sm.apply(this,arguments);window.__qa.shows.push({t:performance.now(),modal:this.matches(':modal')})};`);
  if (init) await page.addInitScript('if(!sessionStorage.__qi){sessionStorage.__qi=1;' + init + '}');
  return page;
}
const nl = (p) => p._logs.filter((l) => /newsletter-popup/.test((l.url || '') + (l.stack || '') + l.text));

async function n1(ctx, label, init) {
  const p = await mk(ctx, { init });
  await p.clock.install({ time: Date.now() });
  await safeGoto(p, STORE + '/?customer_posted=true', { waitUntil: 'load' });
  const st = await p.evaluate(() => {
    const d = document.querySelector('newsletter-popup dialog'); const s = document.getElementById('NewsletterPopup-Success');
    const r = s?.getBoundingClientRect();
    return {
      modal: d?.matches(':modal'), open: d?.open, shows: window.__qa.shows.length, sinceLoadMs: Math.round((window.__qa.shows[0]?.t ?? -1) - window.__qa.loadAt),
      form: !!document.getElementById('NewsletterPopup-Form'), successText: s?.textContent.trim(), successVisible: !!r && r.width > 0 && r.height > 0,
      describedby: d?.getAttribute('aria-describedby'), subscribed: localStorage.getItem('stf-newsletter-subscribed'),
    };
  });
  await p.screenshot({ path: path.join(outDir, `n1-${label}-${engine}.png`) });
  rec('N1', `(${label}) posted: modal mở ≤1 s, form mất, câu cảm ơn, describedby, subscribed`,
    st.modal && st.shows === 1 && st.sinceLoadMs <= 1000 && !st.form && st.successVisible && !!st.successText && st.describedby === 'NewsletterPopup-Success' && !!st.subscribed, st);
  // nạp / không tham số, 40 s
  await safeGoto(p, STORE + '/', { waitUntil: 'load' });
  await p.evaluate(() => { window.__qa.shows = []; });
  await p.clock.runFor(40000);
  const after = await p.evaluate(() => ({ open: !!document.querySelector('newsletter-popup dialog')?.open, shows: window.__qa.shows.length, subscribed: localStorage.getItem('stf-newsletter-subscribed') }));
  rec('N1', `(${label}) nạp "/" sau posted: không mở trong 40 s`, !after.open && after.shows === 0, after);
  const l = nl(p);
  rec('N1', `(${label}) 0 lỗi console newsletter-popup.js`, l.length === 0, { nl: l, all: p._logs.length });
  await p.close();
}

async function n2(session) {
  const ctx = session.context;
  // lỗi: tiêm đúng markup nhánh form.errors
  for (const kind of ['email', 'generic']) {
    const p = await mk(ctx, { init: `localStorage.removeItem('${DKEY}');localStorage.removeItem('${SKEY}')` });
    await safeGoto(p, STORE + '/', { waitUntil: 'load' });
    await p.evaluate((msg) => {
      const e = document.querySelector('newsletter-popup'); const c = e.cloneNode(true);
      const i = c.querySelector('#NewsletterPopup-Email');
      i.setAttribute('value', 'bad@x'); i.value = 'bad@x';
      i.setAttribute('aria-invalid', 'true'); i.setAttribute('aria-describedby', 'NewsletterPopup-Error'); i.setAttribute('autofocus', '');
      const err = document.createElement('p'); err.id = 'NewsletterPopup-Error'; err.className = 'newsletter-popup__error body-xs'; err.textContent = msg;
      i.after(err);
      c.setAttribute('data-posted', 'error');
      c.querySelector('dialog').setAttribute('open', '');
      window.__qa.shows = [];
      e.replaceWith(c);
    }, kind === 'email' ? 'Please enter a valid email.' : 'Something went wrong.');
    await p.waitForFunction(() => window.__qa.shows.length > 0, null, { timeout: 3000 });
    const st = await p.evaluate(() => {
      const d = document.querySelector('newsletter-popup dialog'); const i = document.getElementById('NewsletterPopup-Email'); const e = document.getElementById('NewsletterPopup-Error');
      const ri = i.getBoundingClientRect(), re = e.getBoundingClientRect();
      return { modal: d.matches(':modal'), focusId: document.activeElement?.id, errBelow: re.top >= ri.bottom - 1, errVisible: re.height > 0, subscribed: localStorage.getItem('stf-newsletter-subscribed'), shows: window.__qa.shows.length, describedby: i.getAttribute('aria-describedby') };
    });
    await p.screenshot({ path: path.join(outDir, `n2-error-${kind}-${engine}.png`) });
    rec('N2', `lỗi (${kind}, tiêm DOM): :modal, focus ở ô, lỗi dưới ô, không ghi subscribed`, st.modal && st.focusId === 'NewsletterPopup-Email' && st.errBelow && st.errVisible && !st.subscribed && st.shows === 1, st);
    rec('N2', `lỗi (${kind}): 0 lỗi console newsletter-popup.js`, nl(p).length === 0, { nl: nl(p) });
    await p.close();
  }
  // JS tắt
  const state = { cookies: (await ctx.storageState()).cookies, origins: [] }; // chỉ cookie: Firefox crash khi nạp origins với JS tắt
  // proxy HTTPS cục bộ (cert tự ký) cho WebKit: như preview.cjs
  const ctx2 = await session.browser.newContext({ storageState: state, javaScriptEnabled: false, ...(STORE.startsWith('https://127.0.0.1') ? { ignoreHTTPSErrors: true } : {}), viewport: { width: 1440, height: 900 } });
  const p = await ctx2.newPage();
  await p.route(/\/contact(\?|$)/, (r) => { if (r.request().method() === 'POST') { R.posts.push(r.request().url()); return r.abort(); } return r.continue(); });
  await safeGoto(p, STORE + '/?customer_posted=true', { waitUntil: 'load' });
  const html = await p.content();
  const dlg = (html.match(/<dialog\b[^>]*id="NewsletterPopup"[^>]*>/) || [''])[0];
  const info = { dialogTag: dlg, hasOpenAttr: /\sopen[\s=>]/.test(dlg), describedby: /aria-describedby="NewsletterPopup-Success"/.test(dlg), success: /id="NewsletterPopup-Success"[^>]*>\s*([^<]+)/.exec(html)?.[1]?.trim(), formPresent: html.includes('id="NewsletterPopup-Form"') };
  // JS tắt: evaluate có thể treo (Firefox) nên chạy kèm timeout, không bắt buộc
  const tmo = (ms, v) => new Promise((r) => setTimeout(() => r(v), ms));
  const ev = await Promise.race([p.locator('newsletter-popup dialog').evaluate((el) => ({ open: el.open, modal: el.matches(':modal'), disp: getComputedStyle(el).display })).catch((e) => ({ err: String(e).slice(0, 80) })), tmo(5000, { timeout: true })]);
  info.ev = ev;
  const vis = await Promise.race([p.locator('#NewsletterPopup-Success').isVisible().catch(() => null), tmo(5000, 'timeout')]);
  info.isVisible = vis;
  await p.screenshot({ path: path.join(outDir, 'n2-nojs-' + engine + '.png'), timeout: 15000 }).catch((e) => { info.shotErr = String(e).slice(0, 80); });
  rec('N2', 'JS tắt + posted: dialog open (không modal), câu cảm ơn nhìn thấy được', info.hasOpenAttr && info.describedby && !!info.success && !info.formPresent && vis === true && ev.modal !== true, info);
  await ctx2.close();
}

(async () => {
  let session;
  try {
    session = await openPreview({ path: '/', browserName: engine, viewport: { width: 1440, height: 900 } });
    await session.page.close();
    const ctx = session.context;
    await n1(ctx, 'kho-trong', `localStorage.removeItem('${DKEY}');localStorage.removeItem('${SKEY}')`);
    await n1(ctx, 'dismissed', `localStorage.setItem('${DKEY}', String(Date.now()+1e10));localStorage.removeItem('${SKEY}')`);
    await n2(session);
    rec('N1/N2', '0 POST /contact', R.posts.length === 0, R.posts);
  } catch (e) {
    R.error = String(e.stack || e); console.error('ERROR', R.error);
  } finally {
    fs.writeFileSync(path.join(outDir, `t04-${engine}.json`), JSON.stringify(R, null, 2));
    if (session) await session.browser.close();
  }
})();
