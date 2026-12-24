// node qa/shop-the-image-focus.cjs <chromium|firefox>  (A1b) ; BROKEN=1 forces follow + long text to prove the check can fail
const path = require('path');
const R = path.join(__dirname, '..');
const { openPreview, settle } = require(R + '/qa/preview.cjs');
const OUT = path.join(__dirname, '.state') + path.sep;
const engine = process.argv[2] || 'chromium';
const BROKEN = !!process.env.BROKEN;
const PATH = '/?view=qa-home-h2-image';
const TEXT = Array.from({ length: 8 }, (_, i) => 'Line ' + (i + 1) + ' of a long evening edit description for the check').join('\n');
const TITLE60 = 'Evening edit for long summer nights and the parties after it.';

async function mutate(page, s, broken) {
  return page.evaluate(({ s, TEXT, TITLE60, broken }) => {
    const root = document.querySelector(`[id$="__${s}"] .s-shop-the-image`);
    const cap = root.querySelector('.sn-media-caption');
    const src = document.querySelector('[id$="__s2"] .sn-media-caption [data-media-link]');
    const title = cap.querySelector('[data-media-title]');
    const done = { cloned: false, text: 0, title: 0 };
    if (s === 's1' || broken) {
      const a = title.querySelector('a');
      if (a) title.textContent = a.textContent;
      let t = cap.querySelector('.sn-media-caption__text');
      if (!t) { t = document.createElement('p'); t.className = 'sn-media-caption__text body-base'; title.after(t); }
      t.innerText = TEXT; done.text = t.innerText.split('\n').length;
      if (!cap.querySelector('a[data-media-link]')) { cap.append(src.cloneNode(true)); done.cloned = true; }
    } else {
      title.textContent = TITLE60.slice(0, 60); done.title = title.textContent.length;
    }
    if (broken) root.classList.add('s-shop-the-image--follow');
    done.cls = root.className.replace('s-shop-the-image color-scheme-1 ', '');
    return done;
  }, { s, TEXT, TITLE60, broken });
}

async function run(s, w, h, mode) {
  const opts = { path: PATH, browserName: engine, viewport: { width: w, height: h } };
  if (mode === 'pref32') opts.launchOptions = { firefoxUserPrefs: { 'font.size.variable.x-western': 32 } };
  const { browser, page } = await openPreview(opts);
  if (mode === 'root200') await page.addStyleTag({ content: 'html{font-size:200%!important}' });
  const done = await mutate(page, s, BROKEN);
  await page.waitForTimeout(400);
  const items = page.locator(`[id$="__${s}"] .s-shop-the-image__item a.product-card__title`);
  await items.last().evaluate((e) => { e.scrollIntoView({ block: 'center' }); e.focus({ preventScroll: true }); });
  await page.waitForTimeout(500);
  let steps = 0, found = false;
  for (; steps < 70; steps++) {
    await page.keyboard.press('Shift+Tab');
    await page.waitForTimeout(40);
    found = await page.evaluate(() => document.activeElement.matches('[data-media-link]'));
    if (found) break;
  }
  await page.waitForTimeout(900);
  await settle(page);
  const m = await page.evaluate(() => {
    const a = document.activeElement;
    const r = a.getBoundingClientRect();
    const heads = [...document.querySelectorAll('body *')].filter((e) => {
      const p = getComputedStyle(e).position;
      if (p !== 'sticky' && p !== 'fixed') return false;
      if (e.closest('.s-shop-the-image')) return false;
      const b = e.getBoundingClientRect();
      const c = getComputedStyle(e);
      return b.height > 0 && b.width > innerWidth / 2 && b.top <= 1 && b.bottom > 0 && b.height < innerHeight && c.visibility !== 'hidden' && c.opacity !== '0';
    });
    const headerBottom = Math.max(0, ...heads.map((e) => e.getBoundingClientRect().bottom));
    const pts = [[r.left + r.width / 2, r.top + r.height / 2], [r.left + 2, r.top + 2], [r.right - 2, r.bottom - 2]];
    const hit = pts.map(([x, y]) => { const e = document.elementFromPoint(x, y); return e === a || a.contains(e) ? 'ok' : e ? e.className.toString().split(' ')[0] || e.tagName : 'none'; });
    const col = a.closest('.s-shop-the-image__media');
    const mr = col.getBoundingClientRect();
    return { name: a.textContent.trim().slice(0, 20), top: Math.round(r.top), bottom: Math.round(r.bottom), vh: innerHeight, headerBottom: Math.round(headerBottom), hit, colTop: Math.round(mr.top), colBottom: Math.round(mr.bottom), pos: getComputedStyle(col).position, scrollY: Math.round(scrollY), overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth, rootFont: getComputedStyle(document.documentElement).fontSize };
  });
  const pass = found && m.top >= m.headerBottom && m.bottom <= m.vh && m.hit.every((x) => x === 'ok');
  console.log(`${BROKEN ? 'BROKEN ' : ''}${engine} ${s} ${w}x${h} ${mode || ''} ${pass ? 'PASS' : 'FAIL'} steps=${steps} ${JSON.stringify({ found, ...m, done })}`);
  await page.screenshot({ path: `${OUT}a1b-${BROKEN ? 'broken-' : ''}${engine}-${s}-${w}x${h}-${mode || 'std'}.png` });
  await browser.close();
}

(async () => {
  let cases = [];
  for (const s of ['s1', 's7']) {
    cases.push([s, 1280, 720], [s, 1024, 500], [s, 1280, 720, 'root200']);
    if (s === 's7') cases.push([s, 844, 390]);
  }
  if (BROKEN) cases = [['s7', 1280, 720], ['s7', 1024, 500]];
  if (process.env.EXTRA) cases = [['s1', 1280, 720, 'pref32'], ['s7', 1280, 720, 'pref32']];
  for (const c of cases) {
    try { await run(...c); } catch (e) { console.log('ERR ' + c.join(' ') + ' ' + e.message.split('\n')[0]); if (/429|password/.test(e.message)) break; }
  }
})();
