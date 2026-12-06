/**
 * localization-measure.cjs — PRD-06 T02 design-fidelity: đo bộ chọn quốc gia ở header 1440/375, chân drawer, dialog.
 * Chạy từ tools/: STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/localization-measure.cjs <outDir> [path]
 */
const { openPreview } = require('./preview.cjs');
const fs = require('fs');
const out = process.argv[2];
const path = process.argv[3] || '/';

const inPage = `(loc) => {
  const R = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: +r.x.toFixed(1), y: +r.y.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1), r: +(r.x + r.width).toFixed(1), b: +(r.y + r.height).toFixed(1) }; };
  const scope = loc === 'drawer' ? (document.querySelector('dialog[open]') || document) : document;
  const t = scope.querySelector('.localization-form__trigger--' + loc);
  if (!t) return { present: false, total: document.querySelectorAll('.localization-form__trigger').length };
  const q = (s) => t.querySelector(s);
  const cs = (el, p) => el ? getComputedStyle(el)[p] : null;
  const flag = q('.localization-form__flag'), cur = q('.localization-form__currency'), chev = q('.localization-form__chevron'), div = q('.localization-form__divider');
  let acct = null;
  for (const a of document.querySelectorAll('header a[href*="account"], header a[href*="login"]')) { if (a.getBoundingClientRect().width) { acct = a; break; } }
  const svg = acct && acct.querySelector('svg');
  const hdr = document.querySelector('header');
  const chain = []; let p = t.parentElement; const root = scope.querySelector ? scope : document;
  while (p && p !== document.body && chain.length < 6) { chain.push(p.className + ' pos:' + cs(p,'position') + ' ' + JSON.stringify(R(p))); p = p.parentElement; }
  return { present: true, display: cs(t, 'display'), btn: R(q('button')), flag: R(flag), flagRadius: cs(flag, 'borderRadius'), cur: R(cur), curText: cur && cur.textContent, curFont: cur && [cs(cur,'fontSize'),cs(cur,'fontWeight'),cs(cur,'lineHeight'),cs(cur,'color')], chev: R(chev), chevColor: cs(chev,'color'), div: R(div), divBg: cs(div,'backgroundColor'), acct: R(acct), acctSvg: R(svg), hdr: R(hdr), trigger: R(t), borderTop: cs(t,'borderTopWidth')+' '+cs(t,'borderTopColor'), chain };
}`;

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const res = {};
  let { browser, page, status } = await openPreview({ path, viewport: { width: 1440, height: 900 } });
  res.status = status;
  await page.waitForTimeout(1500);
  res.h1440 = await page.evaluate(`(${inPage})('header')`);
  await page.screenshot({ path: out + '/h1440.png', clip: { x: 0, y: 0, width: 1440, height: 120 } });
  await page.screenshot({ path: out + '/h1440-right.png', clip: { x: 1100, y: 0, width: 340, height: 100 } });
  const tgl = page.locator('.localization-form__trigger--header button').first();
  if (await tgl.count()) {
    await tgl.click(); await page.waitForTimeout(700);
    res.dialog1440 = await page.evaluate(() => { const d = document.querySelector('dialog[id^=Localization-][open]'); if (!d) return null; const r = d.getBoundingClientRect(); const items = d.querySelectorAll('.localization-form__option'); const o = items[0]; const oc = o && getComputedStyle(o); return { rect: [r.x, r.y, r.width, r.height], items: items.length, imgs: d.querySelectorAll('img').length, optH: o && o.getBoundingClientRect().height, optFont: oc && [oc.fontSize, oc.color], scrollW: d.scrollWidth, clientW: d.clientWidth }; });
    await page.screenshot({ path: out + '/dialog1440.png' });
    await page.keyboard.press('Escape');
  }
  await page.waitForTimeout(400);
  try { await page.locator('button:has-text("Menu"), button[aria-label*="enu" i]').first().click({ timeout: 3000 }); await page.waitForTimeout(900); } catch (e) { res.menuClickErr = e.message.slice(0, 100); }
  res.drawer1440 = await page.evaluate(`(${inPage})('drawer')`);
  res.drawer1440dlg = await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (!d) return null; const r = d.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; });
  await page.screenshot({ path: out + '/drawer1440.png' });
  await browser.close();

  ({ browser, page } = await openPreview({ path, viewport: { width: 375, height: 812 }, contextOptions: { isMobile: true, hasTouch: true } }));
  await page.waitForTimeout(1500);
  res.h375 = await page.evaluate(() => [...document.querySelectorAll('.localization-form__trigger--header')].map((e) => { const r = e.getBoundingClientRect(); return [getComputedStyle(e).display, r.width, r.height]; }));
  await page.screenshot({ path: out + '/h375.png', clip: { x: 0, y: 0, width: 375, height: 120 } });
  try { await page.locator('button:has-text("Menu"), button[aria-label*="enu" i]').first().click({ timeout: 3000 }); await page.waitForTimeout(900); } catch (e) { res.menu375Err = e.message.slice(0, 100); }
  res.drawer375 = await page.evaluate(`(${inPage})('drawer')`);
  await page.screenshot({ path: out + '/drawer375.png' });
  const t = page.locator('dialog[open] .localization-form__trigger--drawer button').first();
  if (await t.count()) {
    await t.click(); await page.waitForTimeout(700);
    await page.screenshot({ path: out + '/dialog375.png' });
    res.dialog375 = await page.evaluate(() => { const d = document.querySelector('dialog[id^=Localization-][open]'); if (!d) return null; const r = d.getBoundingClientRect(); return { rect: [r.x, r.y, r.width, r.height], scrollW: d.scrollWidth, clientW: d.clientWidth, docScroll: document.documentElement.scrollWidth }; });
  }
  await browser.close();
  fs.writeFileSync(out + '/result.json', JSON.stringify(res, null, 1));
  console.log(JSON.stringify(res, null, 1));
})().catch((e) => { console.error(e); process.exit(1); });
