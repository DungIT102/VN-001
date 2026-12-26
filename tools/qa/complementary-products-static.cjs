/* Static check of complementary-products.js: every request is faked, no storefront.
   node check.cjs [chromium|webkit|firefox] [mutation|all]   mutation = a broken copy of the script, must FAIL. */
const fs = require('fs');
const pw = require('playwright');
// ASSETS=<folder>/ tests a draft copy (another worktree); default: the assets of this theme.
const ASSETS = process.env.ASSETS || `${__dirname}/../../assets/`;
const SHOP = 'http://shop.test';
const CDN = 'http://cdn.test';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const source = fs.readFileSync(ASSETS + 'complementary-products.js', 'utf8');
const MUTATIONS = {
  'no-id-replace': [".replaceAll(ID_PLACEHOLDER, () => root.id)", ''],
  'shallow-sizes': ["container.querySelectorAll('template').forEach((template) => setSizes(template.content, sizes));", ''],
  'no-import-catch': ['.catch(() => {})', ''],
  'no-fetch-catch': ['fetchCards(root, signal).catch(() => [])', 'fetchCards(root, signal)'],
  'no-empty-check': ['if (!cards.length) return;', ''],
  'no-ok-check': ['if (!response.ok) return [];', ''],
  'no-abort': ['controllers.get(root)?.abort();', ''],
  'no-start-guard': ["if (controllers.has(root) || root.querySelector('[data-row-list]')) return;", ''],
  'insert-first': ["await importBehaviours(root.dataset);\n  if (!signal.aborted) insertRow(root, cards);", "insertRow(root, cards); await importBehaviours(root.dataset);"],
  'before-load': ["if (document.readyState === 'complete') observeThenLoad(root, signal);\n  else window.addEventListener('load', () => observeThenLoad(root, signal), { once: true, signal });", 'observeThenLoad(root, signal);'],
  'no-margin': ["'100% 0px'", "'0px'"],
  'keep-scripts': ["content.querySelectorAll('script').forEach((script) => script.remove());", ''],
  'steal-focus': ['root.append(content);', "root.append(content); root.querySelector('a').focus();"],
};
const row = (id) => `<scroll-row id="ProductStyleWithRow-${id}"><div><h2>Style it with</h2><button type="button" data-row-prev aria-label="Prev">p</button><button type="button" data-row-next aria-label="Next">n</button></div><ul role="list" data-row-list style="display:flex;overflow:auto;width:300px"></ul></scroll-row><script src="${CDN}/scroll-row.js?v=1" type="module"></script>`;
const block = (id) => `<div class="product-style-with" id="ProductStyleWith-${id}" data-complementary data-url="/recommendations/products?product_id=1&amp;limit=10&amp;section_id=complementary-products&amp;intent=complementary&amp;b=${id}" data-card-sizes="SIZES-${id}" data-product-card-src="${CDN}/product-card.js?v=1" data-scroll-row-src="//cdn.test/scroll-row.js?v=1"><template>${row(id)}</template><script type="module" src="${CDN}/complementary-products.js?v=1"></script></div>`;
const pageHtml = (gap) => `<!doctype html><html><body><img src="${SHOP}/slow.png" alt=""><button id="before">before</button><div style="height:${gap}px"></div><div id="parent"><div id="shopify-section-main" class="shopify-section">${block('aa')}${block('bb')}</div></div><button id="after">after</button><div style="height:2000px"></div></body></html>`;
const IDS = [7, 3, 9, 1, 5];
const card = (n) => `<li class="item" data-n="${n}" style="flex:none;width:200px"><article data-product-card><a href="/products/p${n}">P${n}</a><img src="/i.png" sizes="old" loading="lazy" alt=""><input type="radio" id="Swatch-complementary-scope-${n}"><label for="Swatch-complementary-scope-${n}">Red</label><ul><li>nested</li></ul><template data-swatch-images="Swatch-complementary-scope-${n}"><img src="/s.png" sizes="old" alt=""><template><img src="/t.png" sizes="old" alt=""></template></template></article></li>`;
const answer = (items) => `<div id="shopify-section-complementary-products" class="shopify-section">${items.map(card).join('')}</div>`;

let browser;
async function open({ gap = 0, reply = {}, block: blocked = '', slow = 600, gate = null, mutation } = {}) {
  const page = await browser.newPage({ viewport: { width: 1000, height: 700 } });
  const log = { requests: [], errors: [], loadAt: 0 };
  page.on('pageerror', (e) => log.errors.push(e.message));
  page.on('load', () => (log.loadAt = Date.now()));
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    const name = url.pathname.slice(1);
    if (name === 'slow.png') { await wait(slow); return route.fulfill({ contentType: 'image/png', body: '' }).catch(() => {}); }
    if (url.pathname === '/recommendations/products') {
      log.requests.push({ at: Date.now(), id: url.searchParams.get('b') });
      if (reply.delay) await wait(reply.delay);
      if (reply.abort) return route.abort();
      return route.fulfill({ status: reply.status || 200, contentType: 'text/html', body: reply.body ?? answer(IDS) }).catch(() => {});
    }
    if (url.host === 'cdn.test') {
      if (blocked === name) return route.abort();
      if (gate && name === 'scroll-row.js') { log.held = (log.held || 0) + 1; await gate; }
      let body = fs.readFileSync(ASSETS + name, 'utf8');
      if (mutation && name === 'complementary-products.js') {
        const [from, to] = MUTATIONS[mutation];
        if (!body.includes(from)) throw new Error(`mutation ${mutation}: text not found`);
        body = body.replace(from, () => to);
      }
      return route.fulfill({ contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body });
    }
    if (url.pathname === '/') return route.fulfill({ contentType: 'text/html', body: pageHtml(gap) });
    return route.fulfill({ status: 204, body: '' });
  });
  await page.goto(SHOP + '/', { waitUntil: gate ? 'domcontentloaded' : 'load' });
  return { page, log };
}
const state = (page) => page.evaluate(() => {
  const sizes = (c) => [...[...c.querySelectorAll('img')].map((i) => i.sizes), ...[...c.querySelectorAll('template')].flatMap((t) => sizes(t.content))];
  const ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
  return {
    blocks: [...document.querySelectorAll('[data-complementary]')].map((r) => ({
      id: r.id, height: r.offsetHeight, rows: r.querySelectorAll('scroll-row').length, scripts: r.querySelectorAll(':scope > script').length,
      order: [...r.querySelectorAll('[data-row-list] > li')].map((l) => Number(l.dataset.n)).join(),
      sizes: [...new Set(r.querySelector('[data-row-list]') ? sizes(r.querySelector('[data-row-list]')) : [])].join('|'),
      labels: [...r.querySelectorAll('label')].every((l) => l.control && r.contains(l.control)),
      templates: [...r.querySelectorAll('[data-row-list] template')].every((t) => document.getElementById(t.dataset.swatchImages)),
      ends: r.querySelector('[data-row-prev]')?.getAttribute('aria-disabled') ?? null,
    })),
    duplicates: ids.filter((id, i) => ids.indexOf(id) !== i).length,
    focus: document.activeElement.id,
  };
});
const isFilled = (b, isRowLive = true) => b.rows === 1 && b.order === IDS.join() && b.scripts === 1 && b.sizes === b.id.replace('ProductStyleWith', 'SIZES') && b.labels && b.templates && (!isRowLive || b.ends === 'true');
const fire = (page, type) => page.evaluate((t) => document.getElementById('shopify-section-main').dispatchEvent(new CustomEvent(t, { bubbles: true })), type);
const reload = (page, html) => page.evaluate((h) => {
  const old = document.getElementById('shopify-section-main');
  old.dispatchEvent(new CustomEvent('shopify:section:unload', { bubbles: true }));
  const next = old.cloneNode(false);
  next.innerHTML = h;
  old.replaceWith(next);
  next.dispatchEvent(new CustomEvent('shopify:section:load', { bubbles: true }));
}, html);

const failures = { empty: { body: answer([]) }, 404: { status: 404 }, 429: { status: 429 }, 500: { status: 500 }, offline: { abort: true }, 'no li': { body: '<p>x</p>' }, 'other page': { body: '<ul><li>menu</li></ul>' } };
const CASES = {
  'J-1 after load, one request each, order, ids, sizes': async (o) => {
    const { page, log } = await open(o); await wait(900);
    const s = await state(page);
    return [log.requests.length === 2 && log.requests.every((r) => r.at >= log.loadAt - 30) && s.duplicates === 0 && s.blocks.every((b) => isFilled(b)) && !log.errors.length, { requests: log.requests.map((r) => `${r.id}+${r.at - log.loadAt}ms`), duplicates: s.duplicates, blocks: s.blocks, errors: log.errors }, page];
  },
  'J-1 far block waits, asks one screen before': async (o) => {
    const { page, log } = await open({ ...o, gap: 3000 }); await wait(1000);
    const top = log.requests.length;
    await page.evaluate(() => scrollTo(0, 3000 - 700 - 600)); await wait(500);
    return [top === 0 && log.requests.length === 2, { top, oneScreenBefore: log.requests.length }, page];
  },
  'J-2 failures leave the page as it was': async (o) => {
    const bad = [];
    for (const [name, reply] of Object.entries(failures)) {
      const { page, log } = await open({ ...o, slow: 0, reply }); await wait(700);
      await page.evaluate(() => scrollTo(0, 900)); await wait(200); await page.evaluate(() => scrollTo(0, 0)); await wait(700);
      const s = await state(page);
      if (log.requests.length !== 2 || log.errors.length || s.blocks.some((b) => b.rows || b.height)) bad.push({ name, n: log.requests.length, errors: log.errors, blocks: s.blocks.map((b) => [b.rows, b.height]) });
      await page.close();
    }
    return [!bad.length, bad.length ? bad : Object.keys(failures)];
  },
  // The answer must not be used when it is an error, whatever its body holds.
  'J-2 error status with cards in the body': async (o) => {
    const { page } = await open({ ...o, slow: 0, reply: { status: 500, body: answer(IDS) } }); await wait(600);
    const s = await state(page); return [s.blocks.every((b) => !b.rows), s.blocks.map((b) => b.rows), page];
  },
  'J-2 blocked behaviour files, cards still shown': async (o) => {
    const bad = [];
    for (const name of ['product-card.js', 'scroll-row.js']) {
      const { page, log } = await open({ ...o, slow: 0, block: name }); await wait(700);
      const s = await state(page);
      if (log.errors.length || !s.blocks.every((b) => isFilled(b, name !== 'scroll-row.js'))) bad.push({ name, errors: log.errors, blocks: s.blocks });
      await page.close();
    }
    return [!bad.length, bad];
  },
  'J-3 unload while waiting': async (o) => {
    const { page, log } = await open({ ...o, slow: 0, reply: { delay: 700 } }); await wait(300);
    const sent = log.requests.length; await fire(page, 'shopify:section:unload'); await wait(1000);
    const s = await state(page); return [sent === 2 && s.blocks.every((b) => !b.rows) && !log.errors.length, { sent, rows: s.blocks.map((b) => b.rows), errors: log.errors }, page];
  },
  'J-3 three editor reloads, then a repeated load event': async (o) => {
    const { page, log } = await open({ ...o, slow: 0 }); await wait(500);
    for (let i = 0; i < 3; i++) { await reload(page, block('aa') + block('bb')); await wait(500); }
    await fire(page, 'shopify:section:load'); await wait(400);
    const s = await state(page); return [log.requests.length === 8 && s.duplicates === 0 && s.blocks.every((b) => isFilled(b)) && !log.errors.length, { requests: log.requests.length, rows: s.blocks.map((b) => b.rows), duplicates: s.duplicates }, page];
  },
  'J-3 block added later is served': async (o) => {
    const { page, log } = await open({ ...o, slow: 0 }); await wait(400);
    await reload(page, block('aa') + block('bb') + block('cc')); await wait(500);
    const s = await state(page); return [s.blocks.length === 3 && s.blocks.every((b) => isFilled(b)) && !log.errors.length, s.blocks.map((b) => b.rows), page];
  },
  'J-3 section moved while waiting (plain, and with unload/load)': async (o) => {
    const results = [];
    for (const withEvents of [false, true]) {
      const { page, log } = await open({ ...o, slow: 0, reply: { delay: 600 } }); await wait(300);
      if (withEvents) await fire(page, 'shopify:section:unload');
      await page.evaluate(() => document.getElementById('parent').append(document.getElementById('shopify-section-main')));
      if (withEvents) await fire(page, 'shopify:section:load');
      await wait(1300);
      const s = await state(page); results.push({ withEvents, ok: s.blocks.every((b) => isFilled(b)) && !log.errors.length, rows: s.blocks.map((b) => b.rows), requests: log.requests.length });
      await page.close();
    }
    return [results.every((r) => r.ok), results];
  },
  'J-1 D3 cards wait for the behaviour files; unload meanwhile inserts nothing': async (o) => {
    // A gate, not a delay: scroll-row.js is answered only when the test says so.
    const rows = async (page) => (await state(page)).blocks.map((b) => b.rows).join();
    const gated = async (between) => {
      let release; const gate = new Promise((r) => (release = r));
      const { page, log } = await open({ ...o, slow: 0, gate });
      for (let i = 0; i < 100 && !log.held; i++) await wait(50);
      await wait(400); const held = await rows(page);
      if (between) await between(page);
      release(); await wait(1000);
      const released = await rows(page); await page.close();
      return { asked: log.held || 0, held, released };
    };
    const normal = await gated(); const unloaded = await gated((page) => fire(page, 'shopify:section:unload'));
    return [normal.asked > 0 && unloaded.asked > 0 && normal.held === '0,0' && normal.released === '1,1' && unloaded.held === '0,0' && unloaded.released === '0,0', { normal, unloaded }];
  },
  // Not a check of the script: complementary-products.js is blocked, so any request comes from the tag in the <template>.
  'INFO who asks for scroll-row.js without the script': async (o) => {
    let release; const gate = new Promise((r) => (release = r));
    const { page, log } = await open({ ...o, slow: 0, gate, block: 'complementary-products.js' }); await wait(1500);
    const ready = await page.evaluate(() => document.readyState); release();
    return [true, { askedByTemplate: log.held || 0, readyWhileHeld: ready, firedLoad: !!log.loadAt }, page];
  },
  'J-4 focus stays': async (o) => {
    const { page } = await open({ ...o, slow: 0, reply: { delay: 500 } });
    const out = [];
    await page.focus('#after'); await wait(1000);
    const s = await state(page); out.push(s.focus, s.blocks.map((b) => b.rows));
    return [s.focus === 'after' && s.blocks.every((b) => b.rows === 1), out, page];
  },
  'row works: arrow scrolls': async (o) => {
    const { page } = await open({ ...o, slow: 0 }); await wait(600);
    await page.click('#ProductStyleWith-aa [data-row-next]'); await wait(300);
    const left = await page.evaluate(() => document.querySelector('[data-row-list]').scrollLeft); return [left > 0, { left }, page];
  },
};

async function run(mutation) {
  const failed = [];
  for (const [name, test] of Object.entries(CASES)) {
    if (!name.includes(process.argv[4] || '')) continue; // third argument: part of a case name
    const [ok, detail, page] = await test({ mutation });
    if (page) await page.close();
    if (!ok) failed.push(name);
    if (!mutation) console.log(`${ok ? 'PASS' : 'FAIL'} ${name} ${JSON.stringify(detail)}`);
  }
  if (mutation) console.log(`${failed.length ? 'FAIL (expected)' : 'NOT CAUGHT'} ${mutation}: ${failed.join(' ; ')}`);
  return failed.length;
}
(async () => {
  const [name = 'chromium', choice] = process.argv.slice(2);
  const mutation = choice === 'none' ? undefined : choice;
  browser = await pw[name].launch();
  if (!mutation) process.exitCode = (await run()) ? 1 : 0;
  else for (const m of mutation === 'all' ? Object.keys(MUTATIONS) : [mutation]) await run(m);
  await browser.close();
})().catch((e) => { console.error(e); process.exit(2); });
