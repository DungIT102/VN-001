// AC-T02-P2 (main-cart): CLS luc tai trong .main-cart (F1 = /cart gio 2 dong), chan font, 1440/375, moi viewport N lan tai lai.
// Chay (tu tools/): MSYS_NO_PATHCONV=1 QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=<mk> CART_VARIANT_IDS=id1,id2 node qa/main-cart-cls.cjs [runs=2] [outFile.json] [path=/cart] [fonts=block|allow] [widths=1440,375]
// Do tu dieu huong toi load + 2 s yen (khong tuong tac). Chi cong layout-shift co >= 1 source.node nam trong .main-cart
// (khong tinh #CartDrawer, header/footer). Ghi them CLS toan trang (thong tin) va sources (rect truoc/sau).
// Nguong: max trong cac lan <= 0.01. fonts=allow -> do thong tin, khong chan font.
const fs = require('fs');
const { openPreview, safeGoto, settle, STORE } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');

const INIT = () => {
  window.__c = [];
  const desc = (n) => { if (!n) return null; if (n.nodeType !== 1) return '#text(' + (n.parentElement ? n.parentElement.tagName.toLowerCase() : '') + ')'; const c = typeof n.className === 'string' ? n.className.trim().split(/\s+/).slice(0, 2).join('.') : ''; return n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') + (c ? '.' + c : ''); };
  const rc = (r) => r && [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)];
  const inMain = (n) => { const el = n && (n.nodeType === 1 ? n : n.parentElement); return !!(el && el.closest && el.closest('.main-cart')); };
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__c.push({ t: e.startTime, v: e.value, input: e.hadRecentInput, main: (e.sources || []).some((s) => inMain(s.node)), src: (e.sources || []).map((s) => ({ node: desc(s.node), inMain: inMain(s.node), prev: rc(s.previousRect), cur: rc(s.currentRect) })) }); }).observe({ type: 'layout-shift', buffered: true });
};
const r5 = (n) => +n.toFixed(5);
const sum = (a) => a.reduce((x, e) => x + e.v, 0);

(async () => {
  const [, , runsArg = '2', outFile = '', path = '/cart', fonts = 'block', widthsArg = '1440,375'] = process.argv;
  const runs = +runsArg;
  const out = { note: 'AC-T02-P2; layout-shift co source trong .main-cart; fonts=' + fonts, path, rows: [] };
  for (const w of widthsArg.split(',').map(Number)) {
    const viewport = w === 1440 ? { width: 1440, height: 900 } : { width: 375, height: 812 };
    const { browser, context, page } = await openPreview({ path: '/', viewport, contextOptions: w < 500 ? { isMobile: true } : {} });
    if (fonts === 'block') await context.route(/\.(woff2?|ttf|otf)(\?.*)?$/, (r) => r.abort());
    await seedCart(page, { lines: 2 });
    await page.addInitScript(INIT);
    for (let run = 1; run <= runs; run++) {
      await safeGoto(page, STORE + path + (path.includes('?') ? '&' : '?') + 'pb=0', { waitUntil: 'load' });
      await page.waitForTimeout(2000);
      await settle(page, 'body');
      const entries = (await page.evaluate(() => window.__c)).filter((e) => !e.input);
      const main = entries.filter((e) => e.main);
      const present = await page.evaluate(() => ({ main: !!document.querySelector('.main-cart'), rows: document.querySelectorAll('.main-cart img').length }));
      out.rows.push({ vw: w, run, fonts, present, clsMain: r5(sum(main)), clsPage: r5(sum(entries)),
        pass: present.main && sum(main) <= 0.01,
        mainSources: main.map((e) => ({ t: Math.round(e.t), v: r5(e.v), src: e.src })),
        otherSources: entries.filter((e) => !e.main && e.v >= 0.001).map((e) => ({ t: Math.round(e.t), v: r5(e.v), src: e.src })) });
    }
    await browser.close();
  }
  out.maxMain = Math.max(...out.rows.map((r) => r.clsMain));
  out.pass = out.rows.every((r) => r.pass);
  const s = JSON.stringify(out, null, 1);
  if (outFile) fs.writeFileSync(outFile, s); else console.log(s);
  console.log(out.rows.map((r) => [r.vw, r.run, r.fonts, 'main', r.clsMain, 'page', r.clsPage, r.pass ? 'DAT' : 'KHONG_DAT/CHUA_KIEM'].join(' ')).join('\n'));
  console.log('maxMain', out.maxMain, out.pass ? 'DAT' : 'KHONG_DAT');
})().catch((e) => { console.error(e.message); process.exit(1); });
