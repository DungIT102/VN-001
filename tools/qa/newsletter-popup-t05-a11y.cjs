/**
 * newsletter-popup-t05-a11y.cjs — PRD-10 AC-T05-A1: chuoi dai 1,5x o 320px (thuong / thanh cong / loi): document+dialog khong cuon ngang,
 * nut/o/chu khong cat, AX name dialog (=tieu de) va o email (=nhan an) van du. Chan POST /contact.
 * Chay tu tools/: QA_BASE=... STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/newsletter-popup-t05-a11y.cjs <chromium|firefox|webkit> <outDir>
 */
const fs = require('fs');
const { openPreview, STORE, safeGoto } = require('./preview.cjs');
const engine = process.argv[2] || 'chromium', dir = process.argv[3] || '.';
fs.mkdirSync(dir, { recursive: true });
const R = { engine, posts: [], states: {} };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const injectError = (msg) => {
  const e = document.querySelector('newsletter-popup'); const c = e.cloneNode(true);
  const i = c.querySelector('#NewsletterPopup-Email'); i.setAttribute('value', 'bad@x'); i.value = 'bad@x';
  i.setAttribute('aria-invalid', 'true'); i.setAttribute('aria-describedby', 'NewsletterPopup-Error');
  const err = document.createElement('p'); err.id = 'NewsletterPopup-Error'; err.className = 'newsletter-popup__error body-xs'; err.textContent = msg; i.after(err);
  c.setAttribute('data-posted', 'error'); e.replaceWith(c);
};
const openIt = () => { const d = document.querySelector('newsletter-popup dialog'); if (!d.open) d.showModal(); };
// keo dai 1,5x bang cach lap chu
const stretch = () => {
  const ext = (s) => { s = s.trim(); if (!s) return s; const n = Math.ceil(s.length * 1.5); let o = s; while (o.length < n) o += ' ' + s; return o.slice(0, n).trim(); };
  const d = document.querySelector('newsletter-popup dialog'); const out = {};
  const leafText = (el) => { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); const ns = []; let n; while ((n = w.nextNode())) if (n.nodeValue.trim()) ns.push(n); return ns; };
  d.querySelectorAll('h1,h2,h3,p,label,button,.newsletter-popup__text,.newsletter-popup__secondary,.newsletter-popup__success,.newsletter-popup__error').forEach((el) => {
    if (el.closest('button') && el.tagName !== 'BUTTON') return;
    if (el.classList.contains('newsletter-popup__text') || el.classList.contains('newsletter-popup__secondary')) { leafText(el).forEach((n) => (n.nodeValue = ext(n.nodeValue))); return; }
    const ns = leafText(el); if (ns.length === 1) { ns[0].nodeValue = ext(ns[0].nodeValue); } else ns.forEach((n) => (n.nodeValue = ext(n.nodeValue)));
  });
  const i = d.querySelector('#NewsletterPopup-Email'); if (i) i.placeholder = ext(i.placeholder);
  return true;
};
const measure = () => {
  const d = document.querySelector('newsletter-popup dialog'); const de = document.documentElement; const dr = d.getBoundingClientRect();
  const r = { doc: { sw: de.scrollWidth, cw: de.clientWidth }, body: { sw: document.body.scrollWidth, cw: document.body.clientWidth }, dialog: { sw: d.scrollWidth, cw: d.clientWidth, sh: d.scrollHeight, ch: d.clientHeight, left: Math.round(dr.left), right: Math.round(dr.right) }, items: [], overflowX: [] };
  d.querySelectorAll('*').forEach((el) => {
    const cs = getComputedStyle(el); const b = el.getBoundingClientRect(); if (!b.width) return;
    if (el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0 && cs.display !== 'inline') r.overflowX.push(el.tagName + '.' + el.className + ' sw' + el.scrollWidth + '>cw' + el.clientWidth + ' ov=' + cs.overflowX);
    if (b.right > dr.right + 1 || b.left < dr.left - 1) r.overflowX.push('OUT ' + el.tagName + '.' + el.className + ' ' + Math.round(b.left) + '-' + Math.round(b.right));
  });
  ['h2', '.newsletter-popup__text', '#NewsletterPopup-Email', '.newsletter-popup__submit', '.newsletter-popup__secondary', '#NewsletterPopup-Success', '#NewsletterPopup-Error'].forEach((s) => {
    const el = d.querySelector(s); if (!el) return; const cs = getComputedStyle(el); const b = el.getBoundingClientRect();
    const o = { sel: s, w: Math.round(b.width), h: Math.round(b.height), sw: el.scrollWidth, cw: el.clientWidth, sh: el.scrollHeight, ch: el.clientHeight, overflow: cs.overflowX + '/' + cs.overflowY, wrap: cs.whiteSpace, textOverflow: cs.textOverflow, text: (el.innerText || '').slice(0, 40) };
    o.clippedV = el.scrollHeight > el.clientHeight + 1 && cs.overflowY !== 'visible'; o.clippedH = el.scrollWidth > el.clientWidth + 1;
    if (el.tagName === 'INPUT') { // placeholder: do bang canvas
      const cv = document.createElement('canvas').getContext('2d'); cv.font = cs.font; const tw = cv.measureText(el.placeholder).width; const inner = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      o.placeholderLen = el.placeholder.length; o.placeholderWidth = Math.round(tw); o.innerWidth = Math.round(inner); o.placeholderTruncated = tw > inner;
    }
    r.items.push(o);
  });
  return r;
};
async function cdpAx(page) {
  const c = await page.context().newCDPSession(page); await c.send('Accessibility.enable');
  const { nodes } = await c.send('Accessibility.getFullAXTree');
  return nodes.filter((n) => !n.ignored && ['dialog', 'textbox', 'button', 'heading'].includes(n.role?.value)).map((n) => ({ role: n.role.value, name: (n.name?.value || '').slice(0, 400), nameLen: (n.name?.value || '').length }));
}

async function run(state) {
  const o = await openPreview({ path: '/', browserName: engine, viewport: { width: 320, height: 700 } });
  const { browser, context } = o; await o.page.close();
  const p = await context.newPage();
  await p.route(/\/contact(\?|$)/, (r) => { if (r.request().method() === 'POST') { R.posts.push(r.request().url()); return r.abort(); } return r.continue(); });
  await p.addInitScript("if(!sessionStorage.__qi){sessionStorage.__qi=1;localStorage.removeItem('stf-newsletter-dismissed');localStorage.removeItem('stf-newsletter-subscribed')}");
  const r = (R.states[state] = {});
  if (state === 'success') { await safeGoto(p, STORE + '/?customer_posted=true', { waitUntil: 'load' }); await sleep(1200); }
  else { await safeGoto(p, STORE + '/', { waitUntil: 'load' }); if (state === 'error') await p.evaluate(injectError, 'Please enter a valid email address.'); await sleep(600); }
  await p.evaluate(openIt); await sleep(500);
  r.before = await p.evaluate(measure);
  if (engine === 'chromium') r.axBefore = await cdpAx(p);
  await p.screenshot({ path: `${dir}/${state}-320-1x-${engine}.png` });
  await p.evaluate(stretch); await sleep(500);
  r.after = await p.evaluate(measure);
  r.dom = await p.evaluate(() => { const d = document.querySelector('newsletter-popup dialog'); const lb = d.getAttribute('aria-labelledby'); const i = document.getElementById('NewsletterPopup-Email'); return { modal: d.matches(':modal'), labelledbyText: lb && document.getElementById(lb)?.textContent.trim(), labelFor: i && document.querySelector('label[for=NewsletterPopup-Email]')?.textContent.trim() }; });
  if (engine === 'chromium') r.axAfter = await cdpAx(p);
  else r.ariaSnapshot = await p.locator('newsletter-popup dialog').ariaSnapshot().catch((e) => 'ERR ' + e);
  await p.screenshot({ path: `${dir}/${state}-320-1.5x-${engine}.png` });
  // dialog cao hon viewport: cuon doc duoc trong dialog, chup toan dialog
  await p.locator('newsletter-popup dialog').screenshot({ path: `${dir}/${state}-320-1.5x-dialog-${engine}.png` }).catch(() => {});
  await browser.close();
}
(async () => {
  try { for (const st of ['normal', 'success', 'error']) await run(st); }
  catch (e) { R.error = String(e.stack || e).slice(0, 600); console.error(R.error); }
  fs.writeFileSync(`${dir}/t05-a11y-${engine}.json`, JSON.stringify(R, null, 1));
  const s = {}; for (const [k, v] of Object.entries(R.states)) s[k] = { docAfter: v.after?.doc, dialogAfter: v.after?.dialog, overflowX: v.after?.overflowX, clipped: v.after?.items?.filter((i) => i.clippedV || i.clippedH || i.placeholderTruncated).map((i) => i.sel + (i.placeholderTruncated ? ' placeholder ' + i.placeholderWidth + '>' + i.innerWidth : ' clip')), dom: v.dom };
  console.log(JSON.stringify({ posts: R.posts.length, summary: s, error: R.error }, null, 1));
})();
