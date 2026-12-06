/**
 * slideshow-t04-n1.cjs — PRD-11 Task.04 AC-T04-N1 phan bo sung cho carousel-autoplay.cjs:
 * controls_position end/start/bottom x viewport (1440, 768, 767, 375): huong cum dieu khien (flex-direction), phim mui ten dung truc/sai truc,
 * prev/next/cham, lap 3->1 va 1->3, resize song (readAxis), 0 loi console. designMode GIA LAP (addInitScript) de autoplay khong chay.
 * Sua TAM templates/index.qa-<fixture>.json (settings.controls_position), cho upload, TRA NGUYEN TRANG trong finally (so byte).
 * Chay tu tools/: STORE_PASSWORD=... QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node -r <preload dismiss popup> qa/slideshow-t04-n1.cjs [fixtureName=index.qa-slideshow-disabled] [view=qa-slideshow-disabled]
 * Tham so tuy chon: preload dat localStorage 'stf-newsletter-dismissed' = Date.now()+1e10 qua addInitScript.
 */
const fs = require('fs');
const path = require('path');
const { openPreview } = require('./preview.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const fixName = process.argv[2] || 'index.qa-slideshow-disabled';
  const view = process.argv[3] || 'qa-slideshow-disabled';
  const file = path.join(__dirname, '..', '..', 'templates', fixName + '.json');
  const orig = fs.readFileSync(file);
  const out = { checks: [], errors: [] };
  const ok = (name, cond, info) => out.checks.push({ name, ok: !!cond, info });
  try {
    for (const pos of ['end', 'start', 'bottom']) {
      const j = JSON.parse(orig.toString('utf8'));
      j.sections.main.settings = Object.assign({}, j.sections.main.settings, { controls_position: pos });
      fs.writeFileSync(file, JSON.stringify(j, null, 2));
      const r = await openPreview({ path: '/?view=' + view, browserName: 'chromium', viewport: { width: 1440, height: 900 } });
      const { browser, context, page } = r;
      page.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && out.errors.push(pos + ' ' + m.type() + ': ' + m.text()));
      page.on('pageerror', (e) => out.errors.push(pos + ' pageerror: ' + e));
      await context.addInitScript(() => {
        window.Shopify = Object.assign(window.Shopify || {}, { designMode: true });
        try { localStorage.setItem('stf-newsletter-dismissed', String(Date.now() + 1e10)); } catch (e) {}
      });
      // cho upload: reload den khi class dung vi tri
      let applied = false;
      for (let k = 0; k < 12 && !applied; k++) {
        await page.reload({ waitUntil: 'load' });
        applied = await page.evaluate((p) => !!document.querySelector('carousel-slider.carousel--controls-' + p), pos);
        if (!applied) await sleep(1500);
      }
      ok(pos + ' fixture ap dung class carousel--controls-' + pos, applied);
      if (!applied) { await browser.close(); continue; }
      await page.evaluate(() => { const b = document.querySelector('#PBarNextFrameWrapper'); if (b) b.style.display = 'none'; });
      const el = page.locator('carousel-slider').first();
      const idx = () => page.evaluate(() => document.querySelector('carousel-slider').index);
      const waitIdx = async (n) => { for (let k = 0; k < 40; k++) { if ((await idx()) === n) return true; await sleep(100); } return false; };
      const dirOf = () => page.evaluate(() => getComputedStyle(document.querySelector('.carousel__controls')).flexDirection);
      for (const [w, h] of [[1440, 900], [768, 900], [767, 900], [375, 800]]) {
        await page.setViewportSize({ width: w, height: h });
        await sleep(400);
        await page.evaluate(() => document.querySelector('carousel-slider').scrollIntoView({ block: 'center' }));
        const dir = await dirOf();
        const wantVertical = w >= 768 && pos !== 'bottom';
        ok(`${pos} @${w}: huong cum ${wantVertical ? 'doc' : 'ngang'} (flex-direction=${dir})`, wantVertical ? dir === 'column' : dir === 'row', dir);
        // reset ve slide 1
        await page.evaluate(() => document.querySelector('carousel-slider').go(0));
        await waitIdx(0);
        const n = await page.evaluate(() => document.querySelectorAll('carousel-slider .carousel__slide').length);
        const vKeys = ['ArrowDown', 'ArrowUp'], hKeys = ['ArrowRight', 'ArrowLeft'];
        const [rightKey, leftKey] = wantVertical ? vKeys : hKeys;
        const [wrongNext] = wantVertical ? hKeys : vKeys;
        await page.locator('carousel-slider .carousel__track').focus();
        await page.keyboard.press(rightKey); ok(`${pos} @${w}: ${rightKey} -> slide 2`, await waitIdx(1), await idx());
        await page.keyboard.press(wrongNext); await sleep(700); ok(`${pos} @${w}: ${wrongNext} (sai truc) khong doi`, (await idx()) === 1, await idx());
        await page.keyboard.press(leftKey); ok(`${pos} @${w}: ${leftKey} -> slide 1`, await waitIdx(0), await idx());
        await page.keyboard.press(leftKey); ok(`${pos} @${w}: ${leftKey} o slide 1 -> lap ${n}`, await waitIdx(n - 1), await idx());
        await page.keyboard.press(rightKey); ok(`${pos} @${w}: ${rightKey} o slide ${n} -> lap 1`, await waitIdx(0), await idx());
        await page.evaluate(() => document.activeElement && document.activeElement.blur());
        if (w === 1440 || w === 375) {
          // nut/cham (chuot that)
          const vis = async (sel) => page.locator('carousel-slider ' + sel).first().isVisible();
          await page.locator('carousel-slider .carousel__next').click(); ok(`${pos} @${w}: Next click -> 2`, await waitIdx(1), await idx());
          await page.locator('carousel-slider .carousel__next').click(); await waitIdx(2);
          await page.locator('carousel-slider .carousel__next').click(); ok(`${pos} @${w}: Next o slide ${n} -> lap 1`, await waitIdx(0), await idx());
          await page.locator('carousel-slider .carousel__prev').click(); ok(`${pos} @${w}: Prev o slide 1 -> lap ${n}`, await waitIdx(n - 1), await idx());
          await page.locator('carousel-slider .carousel__dot').nth(1).click(); ok(`${pos} @${w}: cham 2 -> slide 2, aria-current dung`, (await waitIdx(1)) && await page.evaluate(() => [...document.querySelectorAll('.carousel__dot')].map((d) => d.getAttribute('aria-current')).join()) , await page.evaluate(() => [...document.querySelectorAll('.carousel__dot')].map((d) => d.getAttribute('aria-current')).join()));
          ok(`${pos} @${w}: 3 cham, nut hien`, (await page.locator('.carousel__dot').count()) === n && await vis('.carousel__next'), n);
        }
      }
      // resize song 375 -> 1440: readAxis cap nhat phim
      await page.setViewportSize({ width: 375, height: 800 }); await sleep(300);
      await page.setViewportSize({ width: 1440, height: 900 }); await sleep(400);
      await page.evaluate(() => document.querySelector('carousel-slider').go(0)); await waitIdx(0);
      await page.locator('carousel-slider .carousel__track').focus();
      await page.keyboard.press(pos === 'bottom' ? 'ArrowRight' : 'ArrowDown');
      ok(`${pos}: resize 375->1440 phim dung truc moi`, await waitIdx(1), await idx());
      await browser.close();
    }
  } catch (e) {
    out.fatal = String(e && e.stack || e);
  } finally {
    fs.writeFileSync(file, orig);
    out.fixtureRestoredByteEqual = Buffer.compare(fs.readFileSync(file), orig) === 0;
  }
  out.failed = out.checks.filter((c) => !c.ok).map((c) => c.name);
  console.log(JSON.stringify(out, null, 1));
})();
