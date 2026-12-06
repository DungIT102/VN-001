// Cách chạy (từ tools/): STORE_PASSWORD=… node qa/axe-announcement-bar.cjs "/?view=qa-announcement-bar" [chromium]
// Mỗi .announcement-bar: axe giới hạn (đóng, rồi mở modal nếu có), toàn trang (landmark-unique...), Tab order qua thanh >=2 tb + Esc trả focus.
const { openPreview } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const fmt = (r) => r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target.join(' ') + ' :: ' + n.html.slice(0, 120)) }));
(async () => {
  const [, , path = '/', browserName = 'chromium'] = process.argv;
  const { browser, page } = await openPreview({ path, browserName });
  const bars = await page.locator('.announcement-bar').count();
  const out = { path, bars: [], page: null };
  for (let i = 0; i < bars; i++) {
    const bar = page.locator('.announcement-bar').nth(i);
    const info = await bar.evaluate((e, i) => {
      e.setAttribute('data-qa-i', i);
      const d = e.querySelector('dialog');
      return { role: e.getAttribute('role'), label: e.getAttribute('aria-label'), slides: e.querySelectorAll('.announcement-bar__slide').length, dialogId: d && d.id, carousel: !!e.querySelector('[role=region]') };
    }, i);
    const sel = `[data-qa-i="${i}"]`;
    const closed = await new AxeBuilder({ page }).include(sel).withTags(TAGS).analyze();
    const rec = { i, info, closed: fmt(closed) };
    if (info.dialogId) {
      const btn = bar.locator('.announcement-bar__more').first();
      rec.chevronName = await btn.getAttribute('aria-label');
      await btn.click();
      rec.modal = await page.locator('#' + info.dialogId).evaluate((d) => ({ open: d.open, modal: d.matches(':modal'), lb: d.getAttribute('aria-labelledby'), label: d.getAttribute('aria-label') }));
      const o = await new AxeBuilder({ page }).include('#' + info.dialogId).withTags(TAGS).analyze();
      rec.openAxe = fmt(o);
      rec.dialogSnap = await page.locator('#' + info.dialogId).ariaSnapshot();
      await page.keyboard.press('Escape');
      rec.focusAfterEsc = await page.evaluate(() => { const a = document.activeElement; return a.className + ' | ' + a.getAttribute('aria-label'); });
      // Tab order
      await page.evaluate(() => document.activeElement && document.activeElement.blur());
      await bar.evaluate((e) => e.scrollIntoView());
      await page.locator(`${sel} a, ${sel} button`).first().focus();
      const seq = [];
      for (let k = 0; k < 14; k++) {
        seq.push(await page.evaluate((s) => { const a = document.activeElement; return (a.closest(s) ? 'IN ' : 'OUT ') + a.tagName + '.' + a.className.toString().slice(0, 40) + '[' + (a.getAttribute('aria-label') || a.textContent.trim().slice(0, 20)) + ']'; }, sel));
        await page.keyboard.press('Tab');
      }
      rec.tab = seq;
    }
    out.bars.push(rec);
  }
  const all = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  out.page = fmt(all);
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
})();
