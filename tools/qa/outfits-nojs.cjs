// node n3.cjs <chromium|webkit|firefox> <1440|375>
const Q = 'C:/Users/Le Dung/Desktop/VN-003/tools';
const { openPreview, settle, safeGoto, safeRequest, STORE } = require(Q + '/qa/preview.cjs');
const [eng, ws] = process.argv.slice(2);
const w = +ws;
const U = STORE + '/?view=qa-home-h3-outfits';
(async () => {
  const f = await openPreview({ path: '/?view=qa-home-h3-outfits', browserName: eng });
  let state = await f.context.storageState();
  if (eng === 'firefox') state = { cookies: state.cookies, origins: [] };
  const mobile = w < 500 && eng !== 'firefox';
  const c = await f.browser.newContext({ javaScriptEnabled: false, storageState: state, ignoreHTTPSErrors: true, viewport: { width: w, height: w < 500 ? 812 : 900 }, ...(mobile ? { isMobile: true, hasTouch: true } : {}) });
  const p = await c.newPage();
  p.setDefaultTimeout(20000);
  const bad = [];
  p.on('response', (r) => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url().slice(0, 120)); });
  const cart = async () => (await (await safeRequest(c.request, 'get', STORE + '/cart.js')).json()).items;
  const clear = () => safeRequest(c.request, 'post', STORE + '/cart/clear.js');
  const geo = () => p.evaluate(() => {
    const s = document.querySelector('.s-outfits');
    const r = (n) => Math.round(n * 10) / 10;
    const ps = [...s.querySelectorAll('[data-section-tab-panel]')];
    const header = document.querySelector('.site-header');
    const h = header.getBoundingClientRect();
    const shown = (x) => getComputedStyle(x).display !== 'none' && x.getBoundingClientRect().height > 0;
    const v = ps.map(shown);
    const i = v.indexOf(true);
    const b = ps[i].getBoundingClientRect();
    const el = document.elementFromPoint(b.left + b.width / 4, b.top + 2);
    const tabs = [...s.querySelectorAll('.s-outfits__tab')];
    return {
      visible: v, headerPos: getComputedStyle(header).position, headerTop: r(h.top), headerBottom: r(h.bottom), panelTop: r(b.top), gap: r(b.top - h.bottom),
      vh: innerHeight, topHit: !!el && ps[i].contains(el), hit: el && String(el.className), tabTops: tabs.map((t) => r(t.getBoundingClientRect().top)),
      underline: tabs.map((t) => getComputedStyle(t).textDecorationLine), scrollY: r(scrollY),
      others: [...document.querySelectorAll('.s-outfits')].slice(1).map((o) => [...o.querySelectorAll('[data-section-tab-panel]')].map(shown)),
    };
  });
  try {
    await clear();
    await safeGoto(p, U, { waitUntil: 'load' });
    console.log(eng, w, 'upgraded', await p.evaluate(() => document.querySelectorAll('[data-upgraded]').length), 'START', JSON.stringify(await geo()));
    const tabs = p.locator('.s-outfits').first().locator('.s-outfits__tab');
    const press = async (i) => {
      if (mobile) await tabs.nth(i).tap(); else await tabs.nth(i).click();
      await p.waitForFunction(() => location.hash.startsWith('#Outfit-'), null, { timeout: 8000 }).catch(() => console.log('no hash'));
      await settle(p, 'body', { extra: 500 });
    };
    await press(1);
    const g = await geo();
    console.log('TAB2', JSON.stringify(g));
    await p.screenshot({ path: __dirname + '/n3-' + eng + '-' + w + '-tab2.png' });
    console.log('N3-tab', JSON.stringify(g.visible) === '[false,true,false]' && g.gap >= 0 && g.topHit ? 'PASS' : 'FAIL');
    await press(0);
    const g1 = await geo();
    console.log('BACK TO TAB1', JSON.stringify(g1.visible), 'gap', g1.gap);
    await safeGoto(p, U, { waitUntil: 'load' });
    await p.evaluate((css) => { const s = document.createElement("style"); s.textContent = css; document.head.append(s); }, 'html{scroll-padding-top:0!important}[data-section-tab-panel]{scroll-margin-top:0!important}');
    await press(1);
    const k = await geo();
    console.log('CONTROL no margin: gap', k.gap, 'topHit', k.topHit, k.gap < 0 ? '(detects)' : '(NOT detected)');
    for (const [n, label, want] of [[0, 'a', 4], [1, 'b', 2]]) {
      await clear();
      await safeGoto(p, U, { waitUntil: 'load' });
      if (n) await press(n);
      const form = p.locator('.s-outfits').first().locator('form.sn-product-set').nth(n);
      const sel = form.locator('select');
      const ch = [];
      for (let i = 0; i < await sel.count(); i++) {
        const s = sel.nth(i);
        const cur = await s.inputValue();
        const vs = await s.locator('option:not([disabled])').evaluateAll((o) => o.map((x) => x.value));
        const o = vs.filter((v) => v !== cur).pop();
        if (o) { await s.selectOption(o); ch.push(cur + '->' + o); }
      }
      const ids = await form.locator('[name$="[id]"]').evaluateAll((e) => e.map((x) => x.value));
      await form.locator('button[type=submit]').click();
      await p.waitForURL((u) => /\/cart/.test(u.pathname), { timeout: 25000 }).catch(() => {});
      await p.waitForLoadState('load');
      const landed = p.url();
      const links = await p.evaluate(() => new Set([...document.querySelectorAll('main a[href*="variant="]')].map((a) => new URL(a.href).searchParams.get('variant'))).size);
      const items = await cart();
      const ok = /\/cart$/.test(new URL(landed).pathname) && ids.length === want && items.length === want && ids.every((id) => items.some((i) => String(i.variant_id) === id && i.quantity === 1));
      console.log('SUBMIT', label, 'changed', ch.join(' '), '| sent', ids.join(','), '| landed', landed, '| cart', items.map((i) => i.variant_id + 'x' + i.quantity).join(','), '| variant links on page', links, ok ? 'PASS' : 'FAIL');
      if (label === 'a') await p.screenshot({ path: __dirname + '/n3-' + eng + '-' + w + '-cart.png', fullPage: true });
    }
    await clear();
    console.log('cart end', (await cart()).length, 'bad', JSON.stringify([...new Set(bad)]));
  } finally { await f.browser.close(); }
})().catch((e) => { console.error('ERR', e.message.slice(0, 600)); process.exit(2); });
