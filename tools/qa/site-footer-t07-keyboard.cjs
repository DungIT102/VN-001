// PRD-12b T07 AC-T07-A2 (a11y-auditor): Tab order footer 375/1440, toggle localization Enter/Esc, bay focus, focus visible.
// Chay (tu tools/): QA_BASE=http://127.0.0.1:9239 node qa/site-footer-t07-keyboard.cjs <out.json>
const fs = require('fs');
const { openPreview } = require('./preview.cjs');
const SEL = 'a[href],button,input,select,textarea,summary,[tabindex]';
const tag = (page) => page.evaluate(() => {
  const f = document.querySelector('.site-footer, footer');
  const out = { total: 0 };
  const vis = (e) => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && !e.closest('[hidden],dialog:not([open])'); };
  const list = [...f.querySelectorAll('a[href],button,input,select,textarea,summary,[tabindex]')].filter((e) => vis(e) && !e.disabled);
  list.forEach((e, i) => e.setAttribute('data-qa-i', i));
  return list.map((e, i) => ({ i, tabindex: e.getAttribute('tabindex') }));
});
(async () => {
  const outFile = process.argv[2];
  const res = {};
  for (const vw of [375, 1440]) {
    const { page, browser } = await openPreview({ path: '/', browserName: 'chromium', viewport: { width: vw, height: 900 } });
    await page.evaluate(() => { localStorage['stf-newsletter-dismissed'] = '1'; document.querySelector('newsletter-popup')?.remove(); });
    const R = res['v' + vw] = {};
    R.focusable = await tag(page);
    const expectTab = R.focusable.filter((x) => x.tabindex !== '-1').length;
    R.expectedTabbable = expectTab; R.tabindexMinus1 = R.focusable.filter((x) => x.tabindex === '-1').map((x) => x.i);
    const snap = () => page.evaluate(() => {
      const a = document.activeElement; const f = document.querySelector('.site-footer, footer');
      const r = a.getBoundingClientRect(); const c = getComputedStyle(a);
      const hdr = document.querySelector('header, .site-header'); let hb = null;
      if (hdr) { const hc = getComputedStyle(hdr); const hr = hdr.getBoundingClientRect(); if (['fixed', 'sticky'].includes(hc.position) && hr.height > 0) hb = hr.bottom; }
      return { tag: a.tagName.toLowerCase(), i: a.getAttribute('data-qa-i'), inFooter: !!f.contains(a), name: (a.getAttribute('aria-label') || a.textContent || a.getAttribute('placeholder') || a.id || '').trim().replace(/\s+/g, ' ').slice(0, 30), type: a.getAttribute('type'), x: Math.round(r.x), y: Math.round(r.y + scrollY), w: Math.round(r.width), h: Math.round(r.height),
        focusVisible: a.matches(':focus-visible'), outline: c.outlineStyle + ' ' + c.outlineWidth + ' ' + c.outlineColor, boxShadow: c.boxShadow === 'none' ? 'none' : c.boxShadow.slice(0, 50),
        coveredByStickyHeader: hb !== null && r.bottom <= hb };
    });
    // Diem xuat phat: phan tu focusable cuoi cung truoc footer (focus() roi Tab)
    const pre = await page.evaluate(() => {
      const f = document.querySelector('.site-footer, footer');
      const all = [...document.querySelectorAll('a[href],button,input,select,textarea,summary,[tabindex="0"]')].filter((e) => !f.contains(e) && !e.closest('dialog,[hidden]') && e.getBoundingClientRect().width > 0 && (f.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_PRECEDING));
      const e = all[all.length - 1]; e.focus(); return e.tagName + ':' + (e.textContent || '').trim().slice(0, 20);
    });
    R.startFrom = pre;
    R.forward = [];
    let left = null;
    for (let k = 0; k < 40; k++) {
      await page.keyboard.press('Tab');
      const s = await snap();
      if (!s.inFooter) { left = s; break; }
      R.forward.push(s);
    }
    R.afterFooterTab = left;
    R.tabCount = R.forward.length;
    // Shift+Tab nguoc lai tu phan tu cuoi
    R.backward = [];
    if (R.forward.length) {
      await page.evaluate((i) => document.querySelector('[data-qa-i="' + i + '"]').focus(), R.forward[R.forward.length - 1].i);
      for (let k = 0; k < R.forward.length - 1; k++) { await page.keyboard.press('Shift+Tab'); const s = await snap(); R.backward.push(s.i); }
    }
    R.orderMatchesBackward = JSON.stringify(R.backward) === JSON.stringify(R.forward.slice(0, -1).map((x) => x.i).reverse());
    // Toggle localization
    const tg = await page.evaluate(() => {
      const f = document.querySelector('.site-footer, footer');
      const d = f.querySelector('dialog'); if (!d) return null;
      const b = [...f.querySelectorAll('button')].find((e) => e.getAttribute('aria-haspopup') === 'dialog' || (e.getAttribute('aria-controls') && document.getElementById(e.getAttribute('aria-controls')) === d) || e.closest('form')?.contains(d) || e.parentElement?.contains(d));
      if (!b) return { dialogOnly: true };
      return { i: b.getAttribute('data-qa-i'), controls: b.getAttribute('aria-controls'), haspopup: b.getAttribute('aria-haspopup'), expanded: b.getAttribute('aria-expanded'), text: b.textContent.trim().replace(/\s+/g, ' ').slice(0, 30) };
    });
    R.toggle = tg;
    if (tg && tg.i != null) {
      await page.evaluate((i) => { const b = document.querySelector('[data-qa-i="' + i + '"]'); b.scrollIntoView({ block: 'center' }); }, tg.i);
      // dua focus bang Tab: focus phan tu truoc roi Tab
      const prevIdx = R.forward.findIndex((x) => x.i === tg.i) - 1;
      if (prevIdx >= 0) await page.evaluate((i) => document.querySelector('[data-qa-i="' + i + '"]').focus(), R.forward[prevIdx].i);
      await page.keyboard.press('Tab');
      R.toggle.focusedViaTab = (await snap()).i === tg.i;
      await page.keyboard.press('Enter');
      await page.waitForTimeout(500);
      R.afterEnter = await page.evaluate(() => { const d = document.querySelector('.site-footer dialog[open], footer dialog[open]'); const a = document.activeElement; return { dialogOpen: !!d, modal: d ? d.matches(':modal') : null, activeInDialog: !!(d && d.contains(a)), active: a.tagName + ':' + (a.textContent || a.id || '').trim().slice(0, 25) }; });
      R.dialogTabs = [];
      for (let k = 0; k < 60; k++) {
        await page.keyboard.press('Tab');
        const r = await page.evaluate(() => { const d = document.querySelector('dialog[open]'); const a = document.activeElement; return { inDialog: !!(d && d.contains(a)), a: a.tagName + ':' + (a.textContent || a.id || '').trim().slice(0, 18) }; });
        R.dialogTabs.push(r);
      }
      R.dialogTrapOk = R.dialogTabs.every((x) => x.inDialog);
      R.dialogTabDistinct = new Set(R.dialogTabs.map((x) => x.a)).size;
      await page.keyboard.press('Escape');
      await page.waitForTimeout(500);
      R.afterEsc = await page.evaluate((i) => { const a = document.activeElement; const b = document.querySelector('[data-qa-i="' + i + '"]'); return { dialogStillOpen: !!document.querySelector('dialog[open]'), activeIsFooterToggle: a === b, activeInFooter: !!a.closest('.site-footer, footer'), active: a.tagName + '#' + a.id + ':' + (a.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 25), cls: a.className }; }, tg.i);
    }
    // Summary Links: Enter/Space
    R.summaries = await page.evaluate(() => [...document.querySelectorAll('.site-footer summary, footer summary')].map((s) => ({ tabindex: s.getAttribute('tabindex'), open: s.parentElement.open })));
    if (vw === 375) {
      R.summaryKeyboard = [];
      const s = await page.$('.site-footer summary, footer summary');
      if (s) {
        await s.evaluate((e) => { e.scrollIntoView({ block: 'center' }); e.focus(); });
        const get = () => s.evaluate((e) => e.parentElement.open);
        R.summaryKeyboard.push({ start: await get() });
        await page.keyboard.press('Enter'); R.summaryKeyboard.push({ afterEnter: await get() });
        await page.keyboard.press('Space'); R.summaryKeyboard.push({ afterSpace: await get() });
        await page.keyboard.press('Enter'); R.summaryKeyboard.push({ afterEnter2: await get() });
      }
    }
    await browser.close();
  }
  fs.mkdirSync(require('path').dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, JSON.stringify(res, null, 1));
  const brief = {};
  for (const k in res) { const r = res[k]; brief[k] = { focusable: r.focusable.length, expectedTabbable: r.expectedTabbable, tabCount: r.tabCount, tabindexMinus1: r.tabindexMinus1, order: r.forward.map((x) => `${x.i}:${x.tag}:${x.name}@${x.x},${x.y}[${x.focusVisible ? 'fv' : 'nofv'}|${x.outline}|${x.boxShadow}|${x.coveredByStickyHeader ? 'COVER' : 'ok'}]`), after: r.afterFooterTab && (r.afterFooterTab.tag + ':' + r.afterFooterTab.name), back: r.orderMatchesBackward, toggle: r.toggle, afterEnter: r.afterEnter, trap: r.dialogTrapOk, distinct: r.dialogTabDistinct, afterEsc: r.afterEsc, summaries: r.summaries, sk: r.summaryKeyboard }; }
  console.log(JSON.stringify(brief, null, 1));
})().catch((e) => { console.error(e.message); process.exit(1); });
