// Cách chạy (từ tools/): STORE_PASSWORD=… node qa/axe-carousel-frame.cjs "/?view=qa-carousel" "qa-car-bar,qa-car-hero-end,..." [chromium|firefox|webkit]
// axe giới hạn từng #id, 2 trạng thái: "raw" (chưa CSS) và "scroll" (CSS tạm tiêm trong trang để track cuộn ngang được, kiểm scrollable-region-focusable).
// Kèm: ariaSnapshot, Tab tới track (activeElement), trùng id, vi phạm ngoài #id (thanh preview) ghi riêng.
const { openPreview } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
(async () => {
  const [, , path = '/', ids = '', browserName = 'chromium'] = process.argv;
  const { browser, page } = await openPreview({ path, browserName, viewport: { width: 1280, height: 900 } });
  const out = { browserName, states: {}, aria: {}, tab: {}, dupIds: await page.evaluate(() => { const m = {}; document.querySelectorAll('[id]').forEach((e) => { m[e.id] = (m[e.id] || 0) + 1; }); return Object.entries(m).filter(([, n]) => n > 1).map(([k]) => k); }) };
  const run = async (state) => {
    out.states[state] = {};
    for (const id of ids.split(',').filter(Boolean)) {
      const r = await new AxeBuilder({ page }).include('#' + id).withTags(TAGS).analyze();
      const full = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      out.states[state][id] = {
        violations: r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target.join(' ') + ' | ' + n.html.slice(0, 140)) })),
        incomplete: r.incomplete.map((v) => v.id),
        outside: full.violations.filter((v) => v.nodes.some((n) => !n.target.join(' ').includes(id))).map((v) => v.id),
        trackScrollable: await page.locator('#' + id + '-track').evaluate((t) => ({ sw: t.scrollWidth, cw: t.clientWidth, sh: t.scrollHeight, ch: t.clientHeight })),
      };
    }
  };
  for (const id of ids.split(',').filter(Boolean)) {
    out.aria[id] = await page.locator('#' + id).ariaSnapshot();
    await page.locator('#' + id + '-track').focus().catch(() => {});
    out.tab[id] = await page.evaluate((id) => {
      const t = document.getElementById(id + '-track');
      return { tabindex: t.getAttribute('tabindex'), tabbable: t.tabIndex >= 0, role: t.getAttribute('role'), live: t.getAttribute('aria-live') };
    }, id);
  }
  // Tab thật: từ đầu carousel, đếm số Tab để chạm track
  for (const id of ids.split(',').filter(Boolean)) {
    await page.evaluate((id) => { const el = document.getElementById(id); el.scrollIntoView(); document.activeElement && document.activeElement.blur(); const a = document.createElement('button'); a.id = '__probe'; el.before(a); a.focus(); }, id);
    const seq = [];
    for (let i = 0; i < 9; i++) {
      await page.keyboard.press('Tab');
      const s = await page.evaluate(() => { const a = document.activeElement; return (a.id || a.className || a.tagName) + (a.getAttribute('aria-label') ? '[' + a.getAttribute('aria-label') + ']' : ''); });
      seq.push(s);
      if (s.startsWith(id + '-track')) break;
    }
    out.tab[id].seq = seq;
    await page.evaluate(() => document.getElementById('__probe').remove());
  }
  await run('raw');
  await page.addStyleTag({ content: '.carousel__track{display:flex;overflow-x:auto;scroll-snap-type:x mandatory}.carousel__slide{flex:0 0 100%;scroll-snap-align:start}' });
  await run('scroll');
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
