/**
 * localization-t05-longstr.cjs — PRD-06 AC-T05-A1: chuỗi dài 1,5x (thay textContent tạm) ở 320/375: cuộn ngang doc/dialog/drawer, tên AX nút mở + dialog.
 * Chạy từ tools/: STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/localization-t05-longstr.cjs <outDir> [path=/]
 */
const { openPreview } = require('./preview.cjs');
const fs = require('fs');
async function ax(page, sel) {
  const c = await page.context().newCDPSession(page);
  const { root } = await c.send('DOM.getDocument');
  const { nodeId } = await c.send('DOM.querySelector', { nodeId: root.nodeId, selector: sel });
  if (!nodeId) return null;
  const { nodes } = await c.send('Accessibility.getPartialAXTree', { nodeId, fetchRelatives: false });
  const n = nodes[0]; return { role: n.role && n.role.value, name: n.name && n.name.value };
}
const longify = () => {
  const ext = (t) => { t = (t || '').trim(); return t + ' ' + t.slice(0, Math.ceil(t.length / 2)); };
  const set = (e) => { if (e && !e.dataset.lo) { e.dataset.lo = e.textContent; e.textContent = ext(e.textContent); } };
  document.querySelectorAll('.localization-form__toggle > .visually-hidden').forEach(set);
  document.querySelectorAll('.localization-form__country-name, .localization-form__currency, .localization-form__language-name, .localization-form__heading, .localization-form__option-name, .localization-form__option-currency').forEach(set);
  document.querySelectorAll('dialog').forEach((d) => { const id = d.getAttribute('aria-labelledby'); const t = id && document.getElementById(id); if (t && d.querySelector('.localization-form')) set(t); });
};
const measure = () => {
  const de = document.documentElement, vw = innerWidth;
  const sc = (e) => e && { sw: e.scrollWidth, cw: e.clientWidth, h: e.scrollWidth > e.clientWidth + 1 };
  const dlgs = [...document.querySelectorAll('dialog[open]')].map((d) => ({ id: d.id, cls: d.className, self: sc(d), body: sc(d.querySelector('.overlay-dialog__body, .menu-drawer__body, .menu-drawer__content')), over: [...d.querySelectorAll('*')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > vw + 0.5 || r.left < -0.5); }).map((e) => (e.className || e.tagName) + ':' + Math.round(e.getBoundingClientRect().left) + '..' + Math.round(e.getBoundingClientRect().right)).slice(0, 8) }));
  const btn = [...document.querySelectorAll('.localization-form__toggle')].map((b) => { const r = b.getBoundingClientRect(); const m = b.closest('.localization-form__trigger'); return { loc: m && m.className, vis: r.width > 0, left: Math.round(r.left), right: Math.round(r.right), w: Math.round(r.width), h: Math.round(r.height) }; });
  return { doc: { sw: de.scrollWidth, cw: de.clientWidth, h: de.scrollWidth > de.clientWidth }, btn, dlgs };
};
(async () => {
  const [out, path = '/'] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
  const R = {};
  for (const w of [375, 320]) {
    const { browser, page } = await openPreview({ path, viewport: { width: w, height: 700 } });
    await page.evaluate(() => document.querySelectorAll('[id*=cookie],[class*=cookie],#shopify-pc__banner,#preview-bar-iframe').forEach((e) => e.remove()));
    await page.waitForTimeout(1000);
    const r = R['w' + w] = {};
    const hdr = page.locator('site-header .localization-form__trigger--header .localization-form__toggle');
    r.headerBtnVisible = (await hdr.count()) ? await hdr.first().isVisible() : false;
    r.base = await page.evaluate(measure);
    await page.evaluate(longify); await page.waitForTimeout(200);
    r.closed = await page.evaluate(measure);
    r.closedHdrName = await page.evaluate(() => [...document.querySelectorAll('.localization-form__toggle')].map((b) => b.textContent.trim().replace(/\s+/g, ' ')));
    if (r.headerBtnVisible) {
      r.hdrAX = await ax(page, 'site-header .localization-form__trigger--header .localization-form__toggle');
      await page.screenshot({ path: out + '/t05-' + w + '-header.png', clip: { x: 0, y: 0, width: w, height: 160 } });
      await hdr.first().focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(700);
      await page.evaluate(longify); await page.waitForTimeout(200);
      r.hdrDialog = await page.evaluate(measure);
      r.hdrDialogAX = await page.evaluate(() => { const d = document.querySelector('dialog[open]'); const t = d && document.getElementById(d.getAttribute('aria-labelledby')); return d && { id: d.id, labelledby: d.getAttribute('aria-labelledby'), name: t && t.textContent.trim(), modal: d.matches(':modal') }; });
      r.hdrDialogTree = await page.locator('dialog[open]').first().ariaSnapshot();
      await page.screenshot({ path: out + '/t05-' + w + '-header-dialog.png' });
      await page.keyboard.press('Escape'); await page.waitForTimeout(500);
    }
    const menuBtn = page.locator('site-header [command="show-modal"]:visible, site-header button[aria-haspopup="dialog"]:visible:not(.localization-form__toggle)').first();
    r.menuBtnCount = await menuBtn.count();
    if (r.menuBtnCount) {
      await menuBtn.click(); await page.waitForTimeout(800);
      await page.evaluate(longify); await page.waitForTimeout(200);
      r.drawer = await page.evaluate(measure);
      const dt = page.locator('dialog[open] .localization-form__trigger--drawer .localization-form__toggle');
      r.drawerToggleCount = await dt.count();
      if (r.drawerToggleCount) {
        await dt.first().scrollIntoViewIfNeeded();
        r.drawerAX = await ax(page, 'dialog[open] .localization-form__trigger--drawer .localization-form__toggle');
        await page.screenshot({ path: out + '/t05-' + w + '-drawer.png' });
        await dt.first().focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(800);
        await page.evaluate(longify); await page.waitForTimeout(200);
        r.drawerDialog = await page.evaluate(measure);
        r.drawerDialogAX = await page.evaluate(() => [...document.querySelectorAll('dialog[open]')].map((d) => { const t = document.getElementById(d.getAttribute('aria-labelledby')); return { id: d.id, labelledby: d.getAttribute('aria-labelledby'), name: t && t.textContent.trim(), form: !!d.querySelector('.localization-form') }; }));
        await page.screenshot({ path: out + '/t05-' + w + '-drawer-dialog.png' });
        r.drawerDialogTree = await page.locator('dialog[open]').last().ariaSnapshot();
      }
    }
    await browser.close();
  }
  fs.writeFileSync(out + '/t05-longstr.json', JSON.stringify(R, null, 1));
  console.log(JSON.stringify(R, null, 1));
})().catch((e) => { console.error(e); process.exit(1); });
