// PRD-08b AC-T07-A1: S1-S6 x chua chon/da chon x 1440/375: axe (the + ca fixture, tru preview bar) + luong Tab/mui ten.
// Chay (tu tools/): STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/product-card-swatch-t07.cjs <out.json> [chromium|firefox] [widths=1440,375] [cases=s1,s2,s3,s4,s5,s6]
// diagS4 (them 2026-12-10): truoc axe "chua chon" cua S4 ghi activeElement, :hover/:focus-within, elementsFromPoint luoi 6x6 trong .carousel__prev.
const { openPreview, settle } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const fs = require('fs');
const out = process.argv[2]; const engine = process.argv[3] || 'chromium';
const WIDTHS = (process.argv[4] || '1440,375').split(',').map(Number);
const CASES = (process.argv[5] || 's1,s2,s3,s4,s5,s6').split(',');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
const fmt = (r) => r.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.map(n => ({ t: n.target.join(' '), h: n.html.slice(0, 140), m: (n.any[0] || n.all[0] || n.none[0] || {}).message })) }));

(async () => {
  const R = { engine, date: new Date().toISOString(), cells: [], fixture: {} };
  for (const W of WIDTHS) {
    const mobile = W < 768;
    const { browser, page } = await openPreview({ path: '/?view=qa-product-card', browserName: engine, viewport: { width: W, height: 900 },
      contextOptions: mobile && engine === 'chromium' ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {} });
    try {
      await page.evaluate(() => document.querySelectorAll('newsletter-popup,#NewsletterPopup,[id*=newsletter]').forEach(e => e.remove())).catch(() => {});
      const axeFix = async (label) => { await settle(page, 'body'); const r = await new AxeBuilder({ page }).exclude('#PBarNextFrame').withTags(TAGS).analyze(); R.fixture[W + '_' + label] = fmt(r); };
      const sel = (c) => `[data-qa-swatch-cases] [data-qa-case="${c}"]`;
      const probe = (c) => page.evaluate((s) => { document.getElementById('qa-probe')?.remove(); const li = document.querySelector(s); const p = document.createElement('button'); p.id = 'qa-probe'; p.textContent = 'p'; li.parentElement.insertBefore(p, li); li.scrollIntoView({ block: 'center' }); p.focus(); }, sel(c));
      const desc = (c) => page.evaluate((s) => { const e = document.activeElement; const li = document.querySelector(s); return { in: li.contains(e), tag: e.tagName, type: e.type || null, id: e.id || null, cls: (e.className + '').slice(0, 40), name: (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 30), checked: e.type === 'radio' ? e.checked : null }; }, sel(c));
      const tabChain = async (c) => { await probe(c); const st = []; for (let i = 0; i < 25; i++) { await page.keyboard.press('Tab'); const d = await desc(c); if (!d.in) break; st.push(d); } return st; };
      const state = (c) => page.evaluate((s) => { const li = document.querySelector(s); return { radios: li.querySelectorAll('input[type=radio]').length, checked: [...li.querySelectorAll('input[type=radio]:checked')].map(r => r.id), selAttr: !!li.querySelector('[data-swatch-selected]') || !!li.querySelector('[data-product-card]')?.hasAttribute('data-swatch-selected'), fieldset: li.querySelectorAll('fieldset').length }; }, sel(c));
      const diag = (c) => page.evaluate((s) => {
        const li = document.querySelector(s); const a = document.activeElement;
        const d = (e) => e ? (e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '')) : null;
        const card = li.querySelector('.product-card') || li; const prev = li.querySelector('.carousel__prev');
        const o = { active: d(a), activeInLi: li.contains(a), cardHover: card.matches(':hover'), cardFocusWithin: card.matches(':focus-within'), liHover: li.matches(':hover'), liFocusWithin: li.matches(':focus-within'), scrollY: Math.round(scrollY) };
        if (prev) {
          const r = prev.getBoundingClientRect(); const cs = getComputedStyle(prev);
          o.prevRect = [r.left, r.top, r.width, r.height].map(Math.round); o.prevOpacity = cs.opacity; o.prevPE = cs.pointerEvents;
          const ctl = prev.parentElement; const cc = getComputedStyle(ctl); o.ctlCls = d(ctl); o.ctlOpacity = cc.opacity; o.ctlPE = cc.pointerEvents; o.grid = [];
          for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const x = r.left + r.width * (j + 0.5) / 6, y = r.top + r.height * (i + 0.5) / 6; o.grid.push(document.elementsFromPoint(x, y).slice(0, 2).map(d).join(' > ')); }
          o.gridDistinct = [...new Set(o.grid)];
        }
        return o;
      }, sel(c));
      // rest(c): ve vi tri nghi truoc axe (CLAUDE.md 13): go probe, blur (neu keepFocus=false), cuon o ra giua viewport, settle; ghi vi tri o so voi header dinh.
      const rest = async (c, keepFocus) => {
        await page.evaluate(([s, kf]) => { document.getElementById('qa-probe')?.remove(); if (!kf) document.activeElement?.blur(); document.querySelector(s).scrollIntoView({ block: 'center' }); }, [sel(c), !!keepFocus]);
        await page.waitForTimeout(100); await settle(page, sel(c));
        return page.evaluate((s) => { const li = document.querySelector(s).getBoundingClientRect(); const h = document.querySelector('header,.site-header'); const hb = h ? h.getBoundingClientRect() : null; const a = document.activeElement; const ab = a && a !== document.body ? a.getBoundingClientRect() : null; return { liTop: Math.round(li.top), liBottom: Math.round(li.bottom), hdrBottom: hb ? Math.round(hb.bottom) : null, hdrPos: h ? getComputedStyle(h).position : null, activeInView: ab ? ab.top >= 0 && ab.bottom <= innerHeight : null }; }, sel(c));
      };
      await axeFix('before');
      const rec = {};
      for (const c of CASES) {
        const cell = { case: c, W, engine }; rec[c] = cell;
        if (!(await page.locator(sel(c)).count())) { cell.missing = true; continue; }
        cell.stateBefore = await state(c);
        cell.restBefore = await rest(c, false);
        if (c === 's4') cell.diagS4 = await diag(c);
        cell.axeBefore = fmt(await new AxeBuilder({ page }).include(sel(c)).exclude('#PBarNextFrame').withTags(TAGS).analyze());
        cell.tabBefore = await tabChain(c);
        // select via arrows
        await probe(c);
        let first = null; for (let i = 0; i < 25; i++) { await page.keyboard.press('Tab'); const d = await desc(c); if (!d.in) break; if (d.type === 'radio') { first = d; break; } }
        cell.firstRadio = first; cell.arrowLog = [];
        if (first) {
          const n = cell.stateBefore.radios;
          for (let i = 0; i < Math.min(n - 1, 3); i++) { await page.keyboard.press('ArrowRight'); await page.waitForTimeout(150); const d = await desc(c); cell.arrowLog.push({ key: 'ArrowRight', id: d.id, checked: d.checked, in: d.in }); }
          await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(150); { const d = await desc(c); cell.arrowLog.push({ key: 'ArrowLeft', id: d.id, checked: d.checked }); }
          await page.keyboard.press('ArrowRight'); await page.waitForTimeout(150); { const d = await desc(c); cell.arrowLog.push({ key: 'ArrowRight', id: d.id, checked: d.checked }); }
        }
        await settle(page, sel(c));
        cell.stateAfter = await state(c);
        cell.restAfter = await rest(c, true);
        cell.axeAfter = fmt(await new AxeBuilder({ page }).include(sel(c)).exclude('#PBarNextFrame').withTags(TAGS).analyze());
        cell.tabAfter = await tabChain(c);
        await page.evaluate(() => document.getElementById('qa-probe')?.remove());
      }
      R.cells.push(...Object.values(rec));
      await axeFix('after');
      // target-size diagnostics on fixture
      R['targetSize_' + W] = await page.evaluate(() => {
        const res = [];
        document.querySelectorAll('.product-card__title').forEach(a => {
          const r = a.getBoundingClientRect(); const li = a.closest('[data-qa-case]') || a.closest('li');
          const cs = getComputedStyle(a);
          // neighbors: interactive elements whose rect is within 24px of the title rect
          const near = [...document.querySelectorAll('a,button,input,select,textarea,[tabindex]')].filter(e => e !== a && !a.contains(e) && !e.contains(a)).map(e => ({ e, b: e.getBoundingClientRect() }))
            .filter(({ b }) => b.width > 0 && b.height > 0 && !(b.right < r.left - 24 || b.left > r.right + 24 || b.bottom < r.top - 24 || b.top > r.bottom + 24))
            .map(({ e, b }) => ({ tag: e.tagName, cls: (e.className + '').slice(0, 40), id: e.id, rect: [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)], gapY: Math.round(Math.max(b.top - r.bottom, r.top - b.bottom)) }));
          res.push({ case: li?.dataset.qaCase || li?.id || null, display: cs.display, lineH: cs.lineHeight, fs: cs.fontSize, rect: [Math.round(r.left), Math.round(r.top), +r.width.toFixed(1), +r.height.toFixed(1)], near: near.slice(0, 6) });
        });
        return res;
      });
    } catch (e) { R['err' + W] = String(e.stack || e).slice(0, 500); }
    await browser.close();
  }
  fs.writeFileSync(out, JSON.stringify(R, null, 1));
  for (const c of R.cells) console.log(c.W, c.case, c.missing ? 'MISSING' : `radios=${c.stateBefore.radios} chk ${c.stateBefore.checked.length}->${c.stateAfter.checked.length} axeBefore=${c.axeBefore.map(v => v.id).join(',') || 0} axeAfter=${c.axeAfter.map(v => v.id).join(',') || 0} tab=${c.tabBefore.length}/${c.tabAfter.length}`);
  for (const k of Object.keys(R.fixture)) console.log('fixture', k, R.fixture[k].map(v => v.id + ':' + v.impact + ':' + v.nodes.length).join(' ') || 0);
})().catch(e => { console.error(e.stack || e.message); process.exit(1); });
