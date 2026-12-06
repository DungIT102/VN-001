// site-header-a11y.cjs — PRD-04 AC-T05-A1 + AC-T07-A1: axe (header group, cả trang, cả trang trừ preview bar), thứ tự Tab, skip link, chuỗi 1,5x ở 320.
// Chạy (từ tools/): STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/site-header-a11y.cjs <outDir> ["/" "/?view=qa-site-header"]
// Một phiên đăng nhập, đổi viewport + goto để giảm request. Dừng ngay nếu gặp Cloudflare/429.
// Banner cookie của Shopify (shopify-pc__banner) bị gỡ khỏi DOM trước khi Tab (nó không thuộc theme, chiếm Tab đầu tiên).
const fs = require('fs');
const { openPreview, STORE, THEME_ID } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const rmBanner = () => document.querySelectorAll('[id*="shopify-pc__banner"], [id*="privacy-banner"]').forEach((e) => e.remove());
(async () => {
  const [, , out, ...paths] = process.argv;
  const targets = paths.length ? paths : ['/', '/?view=qa-site-header'];
  fs.mkdirSync(out, { recursive: true });
  const { browser, page } = await openPreview({ path: targets[0], viewport: { width: 1440, height: 900 } });
  const res = {};
  const guard = async (status) => { if (status === 429 || /just a moment/i.test(await page.title())) { console.log('BLOCKED status=' + status + ' title=' + (await page.title())); await browser.close(); process.exit(2); } };
  const slim = (r) => r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target.join(' ') + ' :: ' + n.html.slice(0, 120)) }));
  let first = true;
  for (const t of targets) for (const vp of [[1440, 900], [375, 812]]) {
    await page.setViewportSize({ width: vp[0], height: vp[1] });
    if (!first) {
      const sep = t.includes('?') ? '&' : '?';
      const r = await page.goto(`${STORE}${t}${sep}preview_theme_id=${THEME_ID}`, { waitUntil: 'load' });
      await guard(r && r.status());
    }
    first = false;
    await guard(200);
    const key = `${t} ${vp[0]}`;
    const full = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    await page.evaluate(rmBanner);
    const noPbar = await new AxeBuilder({ page }).withTags(TAGS).exclude('#PBarNextFrame').analyze();
    const grp = await new AxeBuilder({ page }).withTags(TAGS).include('.shopify-section-group-header-group').analyze();
    await page.evaluate(() => { document.activeElement && document.activeElement.blur(); window.scrollTo(0, 0); });
    const seq = [];
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press('Tab');
      seq.push(await page.evaluate(() => {
        const e = document.activeElement; if (!e) return null;
        const cs = getComputedStyle(e), r = e.getBoundingClientRect();
        return { tag: e.tagName.toLowerCase(), cls: String(e.className).slice(0, 40), name: (e.getAttribute('aria-label') || e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 40), outline: cs.outlineStyle + ' ' + cs.outlineWidth + ' ' + cs.outlineColor, top: Math.round(r.top), h: Math.round(r.height), w: Math.round(r.width), inMain: !!e.closest('main') };
      }));
    }
    const shot = `${out}/focus-${vp[0]}-${t.replace(/\W+/g, '_')}.png`;
    await page.screenshot({ path: shot, clip: { x: 0, y: 0, width: vp[0], height: 140 } });
    res[key] = { groupViolations: slim(grp), fullViolations: slim(full), fullExclPreviewBar: slim(noPbar), tab: seq, shot };
  }
  // skip link (trang đầu, desktop): tải lại cho sạch
  await page.setViewportSize({ width: 1440, height: 900 });
  const r0 = await page.goto(`${STORE}${targets[0]}${targets[0].includes('?') ? '&' : '?'}preview_theme_id=${THEME_ID}`, { waitUntil: 'load' }); await guard(r0 && r0.status());
  await page.evaluate(rmBanner);
  await page.keyboard.press('Tab');
  const skipFocused = await page.evaluate(() => document.activeElement.className + ' | ' + document.activeElement.getAttribute('href'));
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  res.skip = { focused: skipFocused, after: await page.evaluate(() => { const a = document.activeElement; const m = document.getElementById('MainContent'); return { active: a.tagName + '#' + a.id, hash: location.hash, mainTop: Math.round(m.getBoundingClientRect().top), mainTabindex: m.getAttribute('tabindex'), scrollY: Math.round(scrollY) }; }) };
  await page.keyboard.press('Tab');
  res.skip.nextFocus = await page.evaluate(() => ({ tag: document.activeElement.tagName, inMain: !!document.activeElement.closest('main'), name: (document.activeElement.innerText || document.activeElement.getAttribute('aria-label') || '').trim().slice(0, 40) }));
  // chuỗi 1,5x ở 320 (thay trong DOM)
  await page.setViewportSize({ width: 320, height: 640 });
  const swapped = await page.evaluate(() => {
    const grow = (s) => { s = (s || '').trim(); return s + ' ' + s.slice(0, Math.ceil(s.length * 0.5)); };
    const done = [];
    document.querySelectorAll('.skip-link, .site-header__menu-label, .site-header__cart .visually-hidden').forEach((e) => { const o = e.textContent; e.textContent = grow(o); done.push([o.trim(), e.textContent]); });
    document.querySelectorAll('.site-header__icon[aria-label]').forEach((e) => { const o = e.getAttribute('aria-label'); e.setAttribute('aria-label', grow(o)); done.push([o, e.getAttribute('aria-label')]); });
    document.querySelector('.skip-link').focus();
    return done;
  });
  const m = await page.evaluate(() => {
    const bar = document.querySelector('.site-header__bar'), menu = document.querySelector('.site-header__menu'), skip = document.querySelector('.skip-link');
    const rc = (e) => { const r = e.getBoundingClientRect(); return { x: +r.x.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1), right: +r.right.toFixed(1) }; };
    return { sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, barH: bar.getBoundingClientRect().height, menu: rc(menu), menuScroll: menu.scrollWidth + '/' + menu.clientWidth, skip: rc(skip), skipFocused: document.activeElement === skip, skipScroll: skip.scrollWidth + '/' + skip.clientWidth };
  });
  await page.screenshot({ path: `${out}/long320-skip.png`, clip: { x: 0, y: 0, width: 320, height: 140 } });
  await page.keyboard.press('Tab');
  m.nextFocused = await page.evaluate(() => document.activeElement.className);
  await page.screenshot({ path: `${out}/long320-menu.png`, clip: { x: 0, y: 0, width: 320, height: 140 } });
  m.barHAfter = await page.evaluate(() => document.querySelector('.site-header__bar').getBoundingClientRect().height);
  const snap = (await page.locator('.skip-link').ariaSnapshot()) + '\n' + (await page.locator('site-header').ariaSnapshot());
  res.long320 = { swapped, m, snap };
  fs.writeFileSync(`${out}/site-header-a11y.json`, JSON.stringify(res, null, 1));
  console.log('done', out);
  await browser.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
