/**
 * menu-drawer-t05-long320.cjs — PRD-05b AC-T05-A1: chuoi 1,5x o 320 (thay DOM): Back/ten cha/tieu de/ten muc cap 3, do tran + anh.
 * Kieu lay tu header-group.json (chay ca 2 kieu: menu-drawer-t04-a11y2-both.cjs <outDir> menu-drawer-t05-long320.cjs)
 * Chay tu tools/: STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/menu-drawer-t05-long320.cjs <outDir> <tag> [path]
 */
const fs = require('fs'); const pth = require('path');
const { openPreview } = require('./preview.cjs');
const [outDir, tag, url = '/?view=qa-menu-drawer'] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const D = 'dialog[id^="MenuDrawer-"]';
(async () => {
  const o = await openPreview({ path: url, viewport: { width: 320, height: 568 } });
  const p = o.page; await p.evaluate(() => document.querySelectorAll('[id^="shopify-pc"],[id*=cookie]').forEach(e => e.remove())).catch(() => {});
  await p.locator('.site-header__menu').first().click(); await p.waitForFunction(s => document.querySelector(s).open, D); await p.waitForTimeout(900);
  const dlg = p.locator(D);
  await dlg.locator('.menu-drawer__open').first().click(); await p.waitForTimeout(700);
  await dlg.locator('.menu-drawer__panel:not([hidden]) .menu-drawer__open').first().click(); await p.waitForTimeout(700);
  const res = { tag };
  const cdpBack = async () => { const c = await p.context().newCDPSession(p); const { nodes } = await c.send('Accessibility.getFullAXTree'); return nodes.filter(n => !n.ignored && n.role && n.role.value === 'button' && /back/i.test((n.name && n.name.value) || '')).map(n => n.name.value); };
  res.axBackBefore = await cdpBack();
  const measure = () => p.evaluate(s => {
    const d = document.querySelector(s), pn = d.querySelector('.overlay-dialog__panel'), pr = pn.getBoundingClientRect();
    const panel = [...d.querySelectorAll('.menu-drawer__panel')].find(x => !x.hidden && x.offsetParent !== null) || d;
    const rc = e => { if (!e) return null; const r = e.getBoundingClientRect(); return { left: +r.left.toFixed(1), right: +r.right.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1), sw: e.scrollWidth, cw: e.clientWidth }; };
    const q = c => panel.querySelector(c);
    const backs = [...panel.querySelectorAll('.menu-drawer__back')]; const back = backs[backs.length - 1];
    const t = q('.menu-drawer__panel-title');
    const lh = t ? parseFloat(getComputedStyle(t).lineHeight) : 0;
    return { panelRect: rc(pn), dialog: { sw: d.scrollWidth, cw: d.clientWidth }, doc: { sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }, body: { sw: document.body.scrollWidth, cw: document.body.clientWidth },
      panelEl: panel.className, panelScroll: { sw: panel.scrollWidth, cw: panel.clientWidth },
      backCount: backs.length, back: rc(back), backParent: rc(q('.menu-drawer__back-parent')), title: rc(t), titleLines: t ? Math.round(t.getBoundingClientRect().height / (lh || 1)) : null, titleLH: lh,
      backInsidePanel: back ? back.getBoundingClientRect().right <= pr.right + 0.5 : null,
      backHtml: back ? back.outerHTML.slice(0, 500) : null, titleHtml: t ? t.outerHTML.slice(0, 200) : null,
      links: [...panel.querySelectorAll('.menu-drawer__link,.menu-drawer__summary')].map(e => { const r = e.getBoundingClientRect(); return { t: e.textContent.trim().slice(0, 30), right: +r.right.toFixed(1), sw: e.scrollWidth, cw: e.clientWidth }; }) };
  }, D);
  res.normal = await measure();
  await p.screenshot({ path: pth.join(outDir, tag + '-L3-normal-320.png') });
  const swap = mode => p.evaluate(({ s, mode }) => {
    const d = document.querySelector(s); const panel = [...d.querySelectorAll('.menu-drawer__panel')].find(x => !x.hidden && x.offsetParent !== null) || d;
    const grow = x => { x = x.trim(); return x + ' ' + x.slice(0, Math.ceil(x.length * 0.5)); };
    const long40 = 'Supercalifragilisticexpialidocious1234567'.slice(0, 40);
    const out = [];
    const setT = (el, fn) => { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); const ns = []; let n; while ((n = w.nextNode())) if (n.textContent.trim()) ns.push(n); ns.forEach(t => { const o = t.textContent; t.textContent = fn(o); out.push([o.trim(), t.textContent]); }); };
    const f = mode === 'x1.5' ? grow : () => long40;
    panel.querySelectorAll('.menu-drawer__back-label, .menu-drawer__back-parent, .menu-drawer__panel-title, .menu-drawer__link, .menu-drawer__summary-text').forEach(e => setT(e, f));
    return out;
  }, { s: D, mode });
  res.swap15 = await swap('x1.5'); await p.waitForTimeout(250);
  res.long15 = await measure(); await p.screenshot({ path: pth.join(outDir, tag + '-L3-x1.5-320.png') });
  await dlg.locator('.menu-drawer__panel:not([hidden]) .menu-drawer__back').last().focus().catch(() => {});
  await p.screenshot({ path: pth.join(outDir, tag + '-L3-x1.5-backfocus-320.png') });
  res.swap40 = await swap('40'); await p.waitForTimeout(250);
  res.long40 = await measure(); await p.screenshot({ path: pth.join(outDir, tag + '-L3-nospace40-320.png') });
  await o.browser.close();
  fs.writeFileSync(pth.join(outDir, tag + '.json'), JSON.stringify(res, null, 2)); console.log('ok', tag);
})().catch(e => { console.error(e.stack || e.message); process.exit(1); });
