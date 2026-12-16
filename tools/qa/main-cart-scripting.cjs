/**
 * main-cart-scripting.cjs — PRD-18 T02-N3: tren /cart, JS tat -> nut -/+ display:none va Update hien; JS bat -> nguoc lai.
 * Chromium + Firefox, moi engine 2 ngu canh (javaScriptEnabled false/true). Seed gio o context co JS, chep cookie sang no-JS.
 * Chay (tu tools/): QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 CART_VARIANT_IDS=id1,id2 node qa/main-cart-scripting.cjs
 * In JSON {pass, results}. Thoat 1 neu FAIL.
 */
const { openPreview, settle, safeGoto, STORE } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');

async function measure(page) {
  return page.evaluate(() => {
    const d = (sel) => [...document.querySelectorAll(sel)].map((e) => getComputedStyle(e).display);
    return { stepperButtons: d('.main-cart .quantity-input__button'), update: d('.main-cart__update') };
  });
}

async function main() {
  const results = {};
  for (const engine of ['chromium', 'firefox']) {
    const { browser, context, page } = await openPreview({ path: '/', browserName: engine });
    await seedCart(page, { lines: 2 });
    const state = await context.storageState();
    const out = {};
    for (const js of [false, true]) {
      const ctx = js ? context : await browser.newContext({ javaScriptEnabled: false, storageState: { cookies: state.cookies, origins: [] } });
      const p = js ? page : await ctx.newPage();
      await safeGoto(p, `${STORE}/cart`);
      if (js) await settle(p, '.main-cart');
      out[js ? 'js' : 'nojs'] = await measure(p);
    }
    const n = out.nojs, j = out.js;
    out.pass = n.stepperButtons.length > 0 && n.stepperButtons.every((x) => x === 'none') && n.update.length > 0 && n.update.every((x) => x !== 'none')
      && j.stepperButtons.every((x) => x !== 'none') && j.update.every((x) => x === 'none');
    results[engine] = out;
    await browser.close();
  }
  const pass = Object.values(results).every((r) => r.pass);
  console.log(JSON.stringify({ pass, results }, null, 1));
  process.exit(pass ? 0 : 1);
}
main().catch((e) => { console.error(e); process.exit(2); });
