/**
 * quick-view-t04-a11y.cjs — PRD-14 AC-T04-A1: (a) MutationObserver tren status (doi bien the tre 1 s; add.js 422), (b) border-width loi vs thuong + tuong phan,
 * (c) reduced-motion: getAnimations + transition-duration, (d) axe dialog (busy, 422 hien), (e) Add aria-disabled: focus + Enter khong gui request 2,
 * (f) 375: status loi vs focus (WCAG 2.4.11), Tab qua moi dieu khien sau khi cuon toi cuoi.
 * Chay tu tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/quick-view-t04-a11y.cjs <outDir> [chromium|firefox] [width=1440]
 */
const fs = require('fs');
const path = require('path');
const { openPreview, settle } = require('./preview.cjs');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const [, , outDir, engine = 'chromium', widthArg = '1440'] = process.argv;
const W = +widthArg;
fs.mkdirSync(outDir, { recursive: true });
const DLG = '[data-quick-view-root] dialog';
const BTN = '.product-card__button--options[data-quick-view]';
const ST = DLG + ' [data-quick-view-status]';
const CONTENT = DLG + ' [data-quick-view-content]';
const ADD = DLG + ' [data-quick-view-form] button[type=submit]:not([name=return_to]):not([name=goto_pay])';
const PATH = '/collections/all?view=qa-quick-view&page=2';
const hide = '#shopify-pc__banner,#NewsletterPopup,#preview-bar-iframe,#PBarNextFrameWrapper{display:none!important}';

const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const ratio = (a, b) => { const l1 = lum(a), l2 = lum(b); return Math.round(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)) * 100) / 100; };

async function open() {
  const s = await openPreview({ path: PATH, browserName: engine, viewport: { width: W, height: W < 500 ? 812 : 900 }, contextOptions: W < 500 ? { isMobile: true, hasTouch: false } : {} });
  const { page } = s;
  await page.addStyleTag({ content: hide });
  await sleep(1200);
  const loc = page.locator(BTN).nth(0);
  await loc.evaluate((e) => e.closest('.product-card').scrollIntoView({ block: 'center' }));
  await loc.locator('xpath=ancestor::*[contains(concat(" ",normalize-space(@class)," ")," product-card ")][1]').hover(); await sleep(400);
  const b = await loc.boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  await page.waitForSelector(DLG + '[open]', { timeout: 10000 }); await settle(page, DLG); await sleep(400);
  return s;
}
const axe = async (page) => { const r = await new AxeBuilder({ page }).include(DLG).withTags(TAGS).analyze(); return r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target.join(' ') + ' :: ' + n.html.slice(0, 160) + ' :: ' + (n.failureSummary || '').slice(0, 200)) })); };
const observe = (page) => page.evaluate((sel) => { if (window.__mo) window.__mo.disconnect(); const st = document.querySelector(sel); window.__mut = []; const t0 = performance.now(); const rec = (why) => window.__mut.push({ t: Math.round(performance.now() - t0), why, text: st.textContent, state: st.getAttribute('data-state') }); window.__mo = new MutationObserver((ms) => ms.forEach((m) => rec(m.type + (m.attributeName ? ':' + m.attributeName : '')))); window.__mo.observe(st, { childList: true, characterData: true, subtree: true, attributes: true }); }, ST);
const mut = (page) => page.evaluate(() => window.__mut);
const stInfo = (page) => page.evaluate((sel) => { const e = document.querySelector(sel); const cs = getComputedStyle(e); return { state: e.getAttribute('data-state'), text: e.textContent.trim(), role: e.getAttribute('role'), live: e.getAttribute('aria-live'), borderWidth: cs.borderTopWidth, borderStyle: cs.borderTopStyle, borderColor: cs.borderTopColor, color: cs.color, bg: cs.backgroundColor, fontSize: cs.fontSize }; }, ST);
const rgb = (s) => (s.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
const anims = (page) => page.evaluate((d) => ({ running: document.getAnimations().map((a) => ({ target: (a.effect && a.effect.target && (a.effect.target.className || a.effect.target.tagName) || '').toString().slice(0, 60), name: a.animationName || a.transitionProperty || '', dur: a.effect && a.effect.getTiming().duration })), }), DLG);
const durations = (page) => page.evaluate(({ st, add, content }) => { const out = {}; const dur = (e) => { if (!e) return null; const cs = getComputedStyle(e); const max = (s) => Math.max(...s.split(',').map((x) => parseFloat(x) * (x.trim().endsWith('ms') ? 0.001 : 1))); return { transition: max(cs.transitionDuration), animation: max(cs.animationDuration) }; }; const c = document.querySelector(content); out.status = dur(document.querySelector(st)); out.add = dur(document.querySelector(add)); out.content = dur(c); out.media = dur(c && c.querySelector('.quick-view__media')); out.mediaImgs = Array.from(c ? c.querySelectorAll('.quick-view__media img') : [], dur).slice(0, 3); return out; }, { st: ST, add: ADD, content: CONTENT });

(async () => {
  const out = { engine, width: W, at: new Date().toString() };
  let s;
  try {
    s = await open(); let page = s.page;
    out.statusAtRest = await stInfo(page);
    // ---- (d) axe while busy: hold the variant response 3.5 s
    {
      const rs0 = await page.$$eval(DLG + ' input[name^="quick-view-option-"]', (rs) => rs.map((r) => ({ id: r.id, checked: r.checked })));
      const a0 = rs0.find((r) => !r.checked);
      await page.route(/option_values=/, async (route) => { await sleep(3500); try { await route.continue(); } catch (e) {} });
      const l0 = page.locator(DLG + ' label[for="' + a0.id + '"]').first();
      await l0.evaluate((e) => e.scrollIntoView({ block: 'center' })); await l0.click(); await sleep(300);
      await settle(page, DLG);
      out.d_busy_stateAtScan = { busy: await page.evaluate((c) => document.querySelector(c).getAttribute('aria-busy'), CONTENT), status: await stInfo(page) };
      out.d_busy_axe = await axe(page);
      await page.waitForFunction((c) => !document.querySelector(c).hasAttribute('aria-busy'), CONTENT, { timeout: 8000 }).catch(() => {});
      await settle(page, DLG); await page.unroute(/option_values=/); await sleep(300);
    }
    // ---- (a) variant switch delayed 1 s
    const radios = await page.$$eval(DLG + ' input[name^="quick-view-option-"]', (rs) => rs.map((r) => ({ id: r.id, checked: r.checked })));
    const alt = radios.find((r) => !r.checked);
    out.a = { altRadio: alt && alt.id };
    await page.route(/option_values=/, async (route) => { await sleep(1000); try { await route.continue(); } catch (e) {} });
    await observe(page);
    const lab = page.locator(DLG + ' label[for="' + alt.id + '"]').first();
    await lab.evaluate((e) => e.scrollIntoView({ block: 'center' }));
    await lab.click();
    await sleep(350);
    out.a.busyAttr = await page.evaluate((c) => document.querySelector(c).getAttribute('aria-busy'), CONTENT);
    out.b_loading = await stInfo(page);
    await page.screenshot({ path: path.join(outDir, `busy-${engine}-${W}.png`) });
    await settle(page, DLG);
    await page.waitForFunction((c) => !document.querySelector(c).hasAttribute('aria-busy'), CONTENT, { timeout: 8000 }).catch(() => {});
    await settle(page, DLG); await sleep(400);
    out.a.variantMutations = await mut(page);
    out.a.statusAfter = await stInfo(page);
    await page.unroute(/option_values=/);

    // ---- (c) reduced motion, busy state
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.route(/option_values=/, async (route) => { await sleep(1000); try { await route.continue(); } catch (e) {} });
    const radios2 = await page.$$eval(DLG + ' input[name^="quick-view-option-"]', (rs) => rs.map((r) => ({ id: r.id, checked: r.checked })));
    const alt2 = radios2.find((r) => !r.checked);
    await page.locator(DLG + ' label[for="' + alt2.id + '"]').first().click();
    await sleep(350);
    out.c = { busy: { durations: await durations(page), animations: await anims(page), busyAttr: await page.evaluate((c) => document.querySelector(c).getAttribute('aria-busy'), CONTENT) } };
    await page.waitForFunction((c) => !document.querySelector(c).hasAttribute('aria-busy'), CONTENT, { timeout: 8000 }).catch(() => {});
    await settle(page, DLG); await page.unroute(/option_values=/);

    // ---- 422 with 700 ms delay so "adding" is observable
    const posts = [];
    await page.route(/\/cart\/add(\.js)?(\?|$)/, async (route) => { posts.push(Date.now()); await sleep(1200); route.fulfill({ status: 422, contentType: 'application/json', body: JSON.stringify({ status: 422, message: 'Cart Error', description: 'All 5 of QA Item are in your cart.' }) }).catch(() => {}); });
    await observe(page);
    await page.locator(ADD).first().scrollIntoViewIfNeeded();
    await page.locator(ADD).first().click();
    await sleep(400);
    out.e = { duringAdding: { ariaDisabled: await page.locator(ADD).first().getAttribute('aria-disabled'), dataLoading: await page.locator(ADD).first().getAttribute('data-loading'), status: await stInfo(page) } };
    out.c.adding = { durations: await durations(page), animations: await anims(page) };
    await page.locator(ADD).first().focus();
    out.e.focusOnAddWhileDisabled = await page.evaluate((a) => document.activeElement === document.querySelector(a), ADD);
    await page.keyboard.press('Enter'); await sleep(250);
    await page.keyboard.press('Space'); await sleep(250);
    out.e.postsAfterEnterSpaceWhileAdding = posts.length;
    await page.waitForFunction((s2) => document.querySelector(s2).getAttribute('data-state') === 'failed', ST, { timeout: 6000 }).catch(() => {});
    await settle(page, DLG); await sleep(300);
    out.a.addMutations = await mut(page);
    out.b_failed = await stInfo(page);
    out.c.failed = { durations: await durations(page), animations: await anims(page) };
    await page.screenshot({ path: path.join(outDir, `failed-${engine}-${W}.png`) });
    out.d_failed_axe = await axe(page);
    out.d_failed_axe_state = (await stInfo(page)).state;
    // contrast
    const f = out.b_failed, l = out.b_loading;
    const pageBg = await page.evaluate((d) => rgbOf(d), DLG).catch(() => null);
    out.b = {
      textContrast_failed: ratio(rgb(f.color), rgb(f.bg)),
      borderVsStatusBg_failed: ratio(rgb(f.borderColor), rgb(f.bg)),
      borderWidth_loading: l.borderWidth, borderWidth_failed: f.borderWidth, hasText_failed: !!f.text,
      textContrast_loading: ratio(rgb(l.color), rgb(l.bg)), borderVsBg_loading: ratio(rgb(l.borderColor), rgb(l.bg)),
    };
    // (e) after failure Add is usable again
    out.e.afterFailed = { ariaDisabled: await page.locator(ADD).first().getAttribute('aria-disabled'), posts: posts.length };
    await page.unroute(/\/cart\/add(\.js)?(\?|$)/);
    await s.browser.close();

    // ---- 2.4.11 at 375 (status error visible, tab all controls)
    if (W < 500) {
      s = await open(); page = s.page;
      await page.route(/\/cart\/add(\.js)?(\?|$)/, (route) => route.fulfill({ status: 422, contentType: 'application/json', body: JSON.stringify({ status: 422, description: 'All 5 of QA Item are in your cart.' }) }));
      await page.locator(ADD).first().scrollIntoViewIfNeeded(); await page.locator(ADD).first().click();
      await page.waitForFunction((s2) => document.querySelector(s2).getAttribute('data-state') === 'failed', ST, { timeout: 6000 }).catch(() => {});
      await settle(page, DLG);
      await page.evaluate((d) => { const dlg = document.querySelector(d); dlg.querySelectorAll('*').forEach((e) => { if (e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)) e.scrollTop = e.scrollHeight; }); dlg.scrollTop = dlg.scrollHeight; }, DLG);
      await settle(page, DLG); await sleep(300);
      // start from first control: focus the dialog's first focusable then Tab onward
      const n = await page.evaluate((d) => document.querySelector(d).querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])').length, DLG);
      out.f = { focusableCount: n, steps: [] };
      await page.evaluate((d) => { const f = document.querySelector(d).querySelector('a[href],button:not([disabled]),input:not([disabled])'); f.focus(); }, DLG);
      for (let i = 0; i < n + 2; i++) {
        await settle(page, DLG);
        const r = await page.evaluate(({ d, st }) => {
          const a = document.activeElement; const dlg = document.querySelector(d); if (!dlg.contains(a)) return { outside: true, tag: a.tagName };
          const status = dlg.querySelector(st); const sr = status.getBoundingClientRect(); const ar = a.getBoundingClientRect();
          const vis = getComputedStyle(status).display !== 'none' && status.textContent.trim() !== '';
          const ox = Math.min(ar.right, sr.right) - Math.max(ar.left, sr.left); const oy = Math.min(ar.bottom, sr.bottom) - Math.max(ar.top, sr.top);
          const inter = vis && ox > 0 && oy > 0 ? { w: Math.round(ox), h: Math.round(oy) } : null;
          const area = ar.width * ar.height;
          return { el: a.tagName + (a.id ? '#' + a.id : '') + ':' + (a.getAttribute('aria-label') || a.name || a.textContent.trim().slice(0, 20)), top: Math.round(ar.top), bottom: Math.round(ar.bottom), h: Math.round(ar.height), statusTop: Math.round(sr.top), statusBottom: Math.round(sr.bottom), statusVisible: vis, overlap: inter, overlapPct: inter && area ? Math.round(((inter.w * inter.h) / area) * 100) : 0, inViewport: ar.bottom > 0 && ar.top < innerHeight };
        }, { d: DLG, st: ST });
        out.f.steps.push(r);
        await page.keyboard.press('Tab');
      }
      await page.screenshot({ path: path.join(outDir, 'f-375-last.png') });
      out.f.maxOverlapPct = Math.max(0, ...out.f.steps.map((x) => x.overlapPct || 0));
      out.f.overlapSteps = out.f.steps.filter((x) => x.overlap);
      await s.browser.close();
    }
  } catch (e) { out.error = String(e).slice(0, 800); try { await s.browser.close(); } catch (_) {} }
  fs.writeFileSync(path.join(outDir, `result-${engine}-${W}.json`), JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
})();
