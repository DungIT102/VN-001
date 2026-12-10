// PRD-08b T03 AC-N1/N2: chon mau (chuot/cham/mui ten) -> anh vao DOM, <=2 img mau, href tieu de + options, the khac khong doi, S1/S6 doc lap.
// Chay (tu tools/): STORE_PASSWORD=... MSYS_NO_PATHCONV=1 QA_BASE=http://127.0.0.1:9239 node qa/product-card-swatch-t03-func.cjs <outDir>
const { openPreview } = require('./preview.cjs');
const fs = require('fs'), path = require('path');
const MODES = [['chromium', 'mouse', 1440], ['chromium', 'touch', 375], ['chromium', 'arrow', 1440], ['firefox', 'mouse', 1440], ['firefox', 'arrow', 1440]];
(async () => {
  const out = process.argv[2]; const all = [];
  for (const [bn, mode, w] of MODES) {
    const r = { browser: bn, mode, w, cases: {}, errors: [], pageerrors: [] };
    const touch = mode === 'touch';
    const { browser, page } = await openPreview({ path: '/?view=qa-product-card', browserName: bn, viewport: { width: w, height: touch ? 800 : 900 }, contextOptions: touch ? { hasTouch: true, isMobile: true } : {} });
    page.on('console', m => { if (['error', 'warning'].includes(m.type())) r.errors.push(m.text()); });
    page.on('pageerror', e => r.pageerrors.push(String(e)));
    await page.evaluate(() => document.querySelectorAll('#shopify-pc__banner,[id*=newsletter],[class*=newsletter]').forEach(e => e.remove())).catch(() => {});
    const snap = () => page.evaluate(() => [...document.querySelectorAll('[data-product-card]')].map((c, i) => ({ i, t: c.querySelector('.product-card__title')?.getAttribute('href'), o: c.querySelector('.product-card__button--options')?.getAttribute('href'), n: c.querySelectorAll('.product-card__image--swatch').length, sel: c.hasAttribute('data-swatch-selected') })));
    const order = mode === 'mouse' || touch ? ['s1', 's4', 's6', 's1', 's6'] : ['s1', 's4', 's6'];
    const idx = {};
    for (const cs of order) {
      const li = page.locator('[data-qa-swatch-cases] [data-qa-case="' + cs + '"]').first();
      if (!(await li.count())) { r.cases[cs] = r.cases[cs] || { missing: true }; continue; }
      const card = li.locator('[data-product-card]').first();
      const radios = card.locator('input[data-swatch-url]');
      const n = await radios.count();
      const c = (r.cases[cs] = r.cases[cs] || { radios: n, steps: [] });
      await card.scrollIntoViewIfNeeded();
      if (n < 2) { c.note = 'only ' + n + ' radio'; continue; }
      const seq = [];
      for (let k = 0; k < 3; k++) { idx[cs] = ((idx[cs] === undefined ? -1 : idx[cs]) + 1) % n; seq.push(idx[cs]); }
      for (const ri of seq) {
        const radio = radios.nth(ri); const id = await radio.getAttribute('id'); const url = await radio.getAttribute('data-swatch-url');
        const before = await snap();
        const cardIdx = await card.evaluate(e => [...document.querySelectorAll('[data-product-card]')].indexOf(e));
        if (mode !== "arrow" && await radio.isChecked()) { c.steps.push({ id, skipped: 'already checked' }); continue; }
        if (mode === 'arrow') {
          const checked = card.locator('input[data-swatch-url]:checked');
          if (await checked.count()) await checked.first().focus(); else { await radios.first().focus(); await page.keyboard.press("ArrowRight"); }
          const cur = await card.evaluate(e => [...e.querySelectorAll('input[data-swatch-url]')].findIndex(x => x === document.activeElement));
          let steps = (ri - cur + n) % n, key = 'ArrowRight';
          if (steps > n / 2) { steps = n - steps; key = 'ArrowLeft'; }
          for (let s = 0; s < steps; s++) await page.keyboard.press(key);
        } else {
          const lab = card.locator('label[for="' + id + '"]').first();
          if (touch) await lab.tap(); else await lab.click();
        }
        await page.waitForFunction(i => document.getElementById(i) && document.getElementById(i).checked, id, { timeout: 4000 }).catch(async () => { console.log("NOTCHECKED", bn, mode, cs, id, await card.locator("input[data-swatch-url]").evaluateAll(a => a.map(x => x.checked)), page.url()); throw new Error("stop"); });
        const after = await snap();
        const st = await card.evaluate((e, id) => {
          const tpl = e.querySelector('template[data-swatch-images="' + id + '"]');
          const tImgs = tpl ? [...tpl.content.querySelectorAll('img')].map(x => ({ src: x.getAttribute('src'), srcset: x.getAttribute('srcset') })) : null;
          const imgs = [...e.querySelectorAll('img.product-card__image--swatch')].map(x => ({ src: x.getAttribute('src'), srcset: x.getAttribute('srcset'), cls: x.className }));
          return { hasTpl: !!tpl, tImgs, imgs };
        }, id);
        const match = st.hasTpl ? JSON.stringify(st.tImgs) === JSON.stringify(st.imgs.map(({ src, srcset }) => ({ src, srcset }))) : st.imgs.length === 0;
        const me = after[cardIdx];
        const others = after.every((a, i) => i === cardIdx || JSON.stringify(a) === JSON.stringify(before[i]));
        c.steps.push({ id, url, hasTpl: st.hasTpl, tplImgs: st.tImgs && st.tImgs.length, imgCount: st.imgs.length, cls: st.imgs.map(x => x.cls), match, titleHref: [before[cardIdx].t, me.t], optHref: [before[cardIdx].o, me.o], hrefOk: me.t === url && me.o === url, sel: me.sel, othersUnchanged: others });
      }
      await card.screenshot({ path: path.join(out, bn + '-' + mode + '-' + cs + '.png') }).catch(() => {});
    }
    r.final = await snap();
    all.push(r); await browser.close();
  }
  fs.writeFileSync(path.join(out, 'result.json'), JSON.stringify(all, null, 2));
  for (const r of all) {
    console.log(r.browser, r.mode, r.w, 'err', r.errors.length, 'pageerr', r.pageerrors.length);
    for (const [k, c] of Object.entries(r.cases)) console.log(' ', k, c.missing ? 'MISSING' : (c.note || ''), (c.steps || []).map(s => s.skipped ? 'skip' : s.id + ':img' + s.imgCount + (s.match ? '' : ' MISMATCH') + (s.hrefOk ? '' : ' HREFBAD') + (s.othersUnchanged ? '' : ' OTHERSCHANGED') + (s.hasTpl ? '' : ' notpl')).join(' | '));
  }
})().catch(e => { console.error(e.stack || e.message); process.exit(1); });
