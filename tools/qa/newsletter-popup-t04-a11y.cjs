/**
 * newsletter-popup-t04-a11y.cjs — PRD-10 AC-T04-A1: trang thai thanh cong (/?customer_posted=true) va loi (tiem DOM nhanh form.errors).
 * AX name/description (CDP getFullAXTree, chi chromium; engine khac: tinh description tu aria-describedby + ariaSnapshot), focus o loi, 1.4.1 (vien 2px + chu),
 * tuong phan chu loi/cam on scheme 1..4, forced-colors vien o loi, axe 1440/375 2 trang thai. Chan POST /contact.
 * Chay tu tools/: QA_BASE=... STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/newsletter-popup-t04-a11y.cjs <chromium|firefox|webkit> <outDir>
 */
const fs = require('fs');
const { openPreview, STORE, safeGoto } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const engine = process.argv[2] || 'chromium', dir = process.argv[3] || '.';
fs.mkdirSync(dir, { recursive: true });
const R = { engine, posts: [], states: {} };
const axe = async (page) => { let b = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']); ['#preview-bar-iframe', '#PBarNextFrameWrapper', 'iframe[id*=preview]'].forEach((e) => (b = b.exclude(e))); const r = await b.analyze(); return r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target.join(' ') + ' :: ' + n.html.slice(0, 110)) })); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const inject = (msg) => {
  const e = document.querySelector('newsletter-popup'); const c = e.cloneNode(true);
  const i = c.querySelector('#NewsletterPopup-Email'); i.setAttribute('value', 'bad@x'); i.value = 'bad@x';
  i.setAttribute('aria-invalid', 'true'); i.setAttribute('aria-describedby', 'NewsletterPopup-Error'); i.setAttribute('autofocus', '');
  const err = document.createElement('p'); err.id = 'NewsletterPopup-Error'; err.className = 'newsletter-popup__error body-xs'; err.textContent = msg; i.after(err);
  c.setAttribute('data-posted', 'error'); c.querySelector('dialog').setAttribute('open', ''); e.replaceWith(c);
};
const domInfo = () => {
  const d = document.getElementById('NewsletterPopup'); const i = document.getElementById('NewsletterPopup-Email');
  const desc = (el) => (el?.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean).map((id) => document.getElementById(id)?.textContent.trim()).join(' ');
  const cs = i && getComputedStyle(i);
  return { modal: d.matches(':modal'), dialogLabel: d.getAttribute('aria-labelledby') && document.getElementById(d.getAttribute('aria-labelledby'))?.textContent.trim(), dialogDesc: desc(d), focusId: document.activeElement?.id, inputInvalid: i?.getAttribute('aria-invalid'), inputDesc: desc(i), inputBorder: cs && cs.borderTopWidth + ' ' + cs.borderTopStyle + ' ' + cs.borderTopColor, errText: document.getElementById('NewsletterPopup-Error')?.textContent.trim(), succText: document.getElementById('NewsletterPopup-Success')?.textContent.trim(), cookieBanner: !!document.querySelector('#shopify-pc__banner, [id*=privacy-banner]') };
};
const contrast = ([sel, scheme]) => {
  const d = document.getElementById('NewsletterPopup'); d.className = d.className.replace(/color-scheme-\d+/g, '').trim() + ' color-scheme-' + scheme;
  const el = document.querySelector(sel); if (!el) return null;
  const cv = document.createElement('canvas').getContext('2d');
  const parse = (s) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = '#000'; cv.fillStyle = s; cv.fillRect(0, 0, 1, 1); const [r, g, b, a] = cv.getImageData(0, 0, 1, 1).data; return [r, g, b, a / 255]; };
  const over = (f, b) => [0, 1, 2].map((i) => f[i] * f[3] + b[i] * (1 - f[3]));
  const lum = (c) => { const k = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * k[0] + 0.7152 * k[1] + 0.0722 * k[2]; };
  let base = [255, 255, 255]; const ch = []; for (let e = el; e; e = e.parentElement) ch.push(e); for (const e of ch.reverse()) { const c = parse(getComputedStyle(e).backgroundColor); if (c[3] > 0) base = over(c, base); }
  const cs = getComputedStyle(el); const fg = over(parse(cs.color), base); const x = lum(fg), y = lum(base);
  return { color: cs.color, bg: 'rgb(' + base.map(Math.round) + ')', fs: cs.fontSize, ratio: +((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2) };
};
async function cdpAx(page) {
  const c = await page.context().newCDPSession(page); await c.send('Accessibility.enable');
  const { nodes } = await c.send('Accessibility.getFullAXTree');
  const pick = (n) => ({ role: n.role?.value, name: n.name?.value, desc: n.description?.value, invalid: n.properties?.find((p) => p.name === 'invalid')?.value?.value, focused: n.properties?.find((p) => p.name === 'focused')?.value?.value });
  return nodes.filter((n) => !n.ignored && ['dialog', 'textbox'].includes(n.role?.value)).map(pick);
}

async function run(state, vw, vh) {
  const o = await openPreview({ path: '/', browserName: engine, viewport: { width: vw, height: vh } });
  const { browser, context } = o; await o.page.close();
  const p = await context.newPage();
  await p.route(/\/contact(\?|$)/, (r) => { if (r.request().method() === 'POST') { R.posts.push(r.request().url()); return r.abort(); } return r.continue(); });
  await p.addInitScript("if(!sessionStorage.__qi){sessionStorage.__qi=1;localStorage.removeItem('stf-newsletter-dismissed');localStorage.removeItem('stf-newsletter-subscribed')}");
  const key = `${state}-${vw}`; const r = (R.states[key] = {});
  if (state === 'success') { await safeGoto(p, STORE + '/?customer_posted=true', { waitUntil: 'load' }); await sleep(1200); }
  else { await safeGoto(p, STORE + '/', { waitUntil: 'load' }); await p.evaluate(inject, 'Please enter a valid email.'); await sleep(1200); }
  r.dom = await p.evaluate(domInfo);
  if (engine === 'chromium') r.ax = await cdpAx(p);
  else { try { r.ariaSnapshot = await p.locator('#NewsletterPopup').ariaSnapshot(); } catch (e) { r.ariaSnapshot = 'ERR ' + String(e).slice(0, 80); } }
  r.axe = await axe(p);
  await p.screenshot({ path: `${dir}/${state}-${vw}-${engine}.png` });
  if (vw === 1440) {
    r.contrast = {}; const sel = state === 'success' ? '#NewsletterPopup-Success' : '#NewsletterPopup-Error';
    for (const s of [1, 2, 3, 4]) r.contrast[s] = await p.evaluate(contrast, [sel, s]);
    await p.evaluate(contrast, [sel, 1]);
    if (state === 'error') {
      await p.emulateMedia({ forcedColors: 'active' }); await sleep(300);
      r.forced = await p.evaluate(() => { const i = document.getElementById('NewsletterPopup-Email'); const cs = getComputedStyle(i); return { border: cs.borderTopWidth + ' ' + cs.borderTopStyle + ' ' + cs.borderTopColor, bg: cs.backgroundColor, matches: matchMedia('(forced-colors: active)').matches }; });
      await p.screenshot({ path: `${dir}/error-forced-${engine}.png` });
      await p.emulateMedia({ forcedColors: 'none' });
    }
  }
  await browser.close();
}
(async () => {
  try { for (const st of ['success', 'error']) for (const [w, h] of [[1440, 900], [375, 812]]) await run(st, w, h); }
  catch (e) { R.error = String(e.stack || e).slice(0, 600); console.error(R.error); }
  fs.writeFileSync(`${dir}/a11y-${engine}.json`, JSON.stringify(R, null, 1)); console.log(JSON.stringify(R, null, 1));
})();
