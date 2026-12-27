/* security-search.cjs - PRD-35 T01b-N3: hostile q, sort_by, type, view and filter values on /search. Dev store only; the
 * payloads only set window.__sec. From the repo root, one mode per run:
 *   QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 NODE_PATH=tools/node_modules \
 *     node tools/qa/security-search.cjs bare|price|or|jsprice|params|p2|s2|s2mix|bad      (bad = the probe itself must fail: exit 1) */
const REPO = require('path').resolve(__dirname, '../..');
const { openPreview, safeGoto, STORE, check429 } = require(REPO + '/tools/qa/preview.cjs');

const Q = {
  plain: 'A&B <3 "quoted" Đặng',
  img: '"><img src=x onerror="window.__sec=1" data-sec>',
  focus: "' onfocus='window.__sec=1",
  pct: '50% + #1',
  script: '</title></script><script>window.__sec=1</script>',
};
const e = encodeURIComponent;
const WEIRD = 'A&B"\'%+<i data-sec>';

function hook() {
  window.__sink = [];
  const mark = (s) => /__sec|data-sec|onfocus|onerror|Đặng|quoted/.test(String(s));
  for (const name of ['innerHTML', 'outerHTML']) {
    const d = Object.getOwnPropertyDescriptor(Element.prototype, name);
    Object.defineProperty(Element.prototype, name, { ...d, set(v) { if (mark(v)) window.__sink.push(name + ' <' + this.tagName + '>'); d.set.call(this, v); } });
  }
  const adj = Element.prototype.insertAdjacentHTML;
  Element.prototype.insertAdjacentHTML = function (p, v) { if (mark(v)) window.__sink.push('insertAdjacentHTML'); return adj.call(this, p, v); };
  const w = document.write;
  document.write = function (v) { if (mark(v)) window.__sink.push('write'); return w.call(this, v); };
}

// runs in the page; "html" given = scan an inert parse of it, else the live document
function scan(html) {
  const doc = html === undefined ? document : new DOMParser().parseFromString(html, 'text/html');
  let dataSec = 0, handlers = 0, odd = 0;
  const walk = (root) => {
    for (const el of root.querySelectorAll('*')) {
      if (el.hasAttribute('data-sec')) dataSec++;
      for (const a of el.attributes) {
        if (/^on/i.test(a.name) && a.value.includes('__sec')) handlers++;
        if (/["'<>`]/.test(a.name)) odd++;
      }
      if (el.tagName === 'SCRIPT' && el.textContent.trim().startsWith('window.__sec')) handlers++;
      if (el.tagName === 'TEMPLATE') walk(el.content);
    }
  };
  walk(doc);
  return { sec: html === undefined ? (window.__sec ?? null) : null, dataSec, handlers, odd, sink: html === undefined ? (window.__sink || []) : [] };
}
const clean = (s) => s.sec === null && !s.dataSec && !s.handlers && !s.odd && !s.sink.length;

// focus and hover everything, so that an injected on* handler would run
async function provoke(page) {
  await page.evaluate(() => {
    for (const d of document.querySelectorAll('dialog:not([open])')) d.show();
    for (const el of document.querySelectorAll('a, button, input, select, textarea, summary, [tabindex]')) {
      el.focus({ preventScroll: true });
      el.dispatchEvent(new MouseEvent('pointerover', { bubbles: true }));
    }
    for (const d of document.querySelectorAll('dialog[open]')) d.close();
  });
  await page.waitForTimeout(150);
}

function read(q) {
  const qs = (sel) => [...document.querySelectorAll(sel)].map((a) => new URL(a.getAttribute('href'), location.href).searchParams.get('q'));
  const tally = (list) => `${list.filter((v) => v === q).length}/${list.length}`;
  const val = (sel) => { const n = document.querySelector(sel); return n ? (n.value === q ? 'ok' : JSON.stringify(n.value)) : '-'; };
  const count = document.querySelector('.main-search__count, [data-facets-count]')?.textContent.trim() ?? '';
  return {
    toolbar: Boolean(document.querySelector('collection-facets')),
    input: val('.main-search__input'),
    hidden: val('[data-facets-form] input[name=q]'),
    chip: tally(qs('[data-facets-chip]')),
    clear: tally(qs('[data-facets-clear]')),
    sort: tally(qs('[data-facets-sort] a')),
    pages: tally(qs('.main-search__pagination a')),
    countText: count.includes(q) ? 'gốc' : JSON.stringify(count.slice(0, 90)),
    cards: document.querySelectorAll('.search-result-card').length,
  };
}
const fmt = (r) => Object.entries(r).map(([k, v]) => k + '=' + v).join(' ');

let failed = false;
function report(label, s, extra = '') {
  if (!clean(s)) failed = true;
  console.log(`  ${clean(s) ? 'PASS' : 'FAIL'} ${label} sec=${s.sec} dataSec=${s.dataSec} on*=${s.handlers} odd=${s.odd} sink=${s.sink.length} ${extra}`);
}

// server answers: the full page and the Section Rendering response
async function serverScan(page, path) {
  const sid = await page.evaluate(() => (document.querySelector('[id^="MainSearch-template"]')?.id || '').replace('MainSearch-', ''));
  for (const [label, url] of [['html', path], ['section', path + '&section_id=' + sid]]) {
    const r = await page.evaluate(async (u) => { const res = await fetch(u); return { status: res.status, text: await res.text() }; }, url);
    check429(r.status, STORE + url);
    const s = await page.evaluate(scan, r.text);
    const rawImg = (r.text.match(/<img src=x|<script>window\.__sec|<i data-sec/g) || []).length;
    if (rawImg) failed = true;
    report(label, s, `status=${r.status} bytes=${r.text.length} rawTag=${rawImg}`);
  }
}

async function visit(page, name, path, q, { server = false, js = false } = {}) {
  console.log(`${name} ${path}`);
  const res = await safeGoto(page, STORE + path, { waitUntil: 'load' });
  if (page.url().includes('/password')) throw new Error('password');
  await provoke(page);
  report('dom', await page.evaluate(scan), `status=${res.status()}`);
  console.log('    ' + fmt(await page.evaluate(read, q)));
  if (server) await serverScan(page, path);
  if (js) await filterByJs(page, q);
}

async function filterByJs(page, q) {
  if (!(await page.$('collection-facets'))) return console.log('    (không có thanh công cụ: bỏ qua lọc JS)');
  const act = async (label, fn) => {
    const wait = page.waitForResponse((r) => r.url().includes('section_id='), { timeout: 8000 }).then(() => true, () => false);
    const did = await page.evaluate(fn);
    if (!did) return console.log('    JS ' + label + ': không có control');
    const got = await wait;
    await page.waitForTimeout(900);
    await provoke(page);
    report('JS ' + label, await page.evaluate(scan), `fetch=${got} url=${new URL(page.url()).search.slice(0, 150)}`);
    console.log('    ' + fmt(await page.evaluate(read, q)) + ' urlQ=' + (new URL(page.url()).searchParams.get('q') === q ? 'ok' : JSON.stringify(new URL(page.url()).searchParams.get('q'))));
  };
  await act('tick', () => { const i = document.querySelector('[data-facets-form] input[type=checkbox]:not(:disabled):not(:checked)'); i?.click(); return Boolean(i); });
  await act('sort', () => { const a = document.querySelector('[data-facets-sort] a:not([aria-current])'); a?.click(); return Boolean(a); });
  await act('chip', () => { const a = document.querySelector('[data-facets-chip]'); a?.click(); return Boolean(a); });
}

(async () => {
  const group = process.argv[2];
  const { browser, page } = await openPreview({ path: '/search', viewport: { width: 1440, height: 900 } });
  await page.addInitScript(hook);
  page.on('dialog', (d) => { failed = true; console.log('  FAIL dialog ' + d.message()); d.dismiss(); });
  try {
    if (group === 'bare') {
      for (const [k, q] of Object.entries(Q)) await visit(page, k, `/search?q=${e(q)}&options%5Bprefix%5D=last`, q, { server: k === 'img' || k === 'script' });
    } else if (group === 'price') {
      for (const [k, q] of Object.entries(Q)) await visit(page, k + '+gte0', `/search?q=${e(q)}&options%5Bprefix%5D=last&filter.v.price.gte=0`, q, { server: k === 'img' || k === 'focus', js: k === 'img' || k === 'plain' });
    } else if (group === 'or') {
      for (const k of (process.argv[3] || 'plain,img,focus,pct,script').split(',')) {
        const q = `qa OR ${Q[k]}`;
        await visit(page, 'qa OR ' + k, `/search?q=${e(q)}&options%5Bprefix%5D=last`, q, { server: k === 'img', js: true });
      }
    } else if (group === 'jsprice') {
      for (const k of ['focus', 'pct']) {
        const q = Q[k];
        await visit(page, k + '+gte0 JS', `/search?q=${e(q)}&options%5Bprefix%5D=last&filter.v.price.gte=0`, q, { js: true });
      }
    } else if (group === 'bad') {
      // a deliberately vulnerable page served by the test itself (nothing reaches the server): every case must FAIL
      await page.route('**/__se_bad**', (route) => {
        const q = new URL(route.request().url()).searchParams.get('q');
        route.fulfill({ contentType: 'text/html; charset=utf-8', body: `<!doctype html><title>${q}</title><body><input value="${q}"><input value='${q}'><div id="t"></div><script>document.getElementById('t').innerHTML = new URL(location.href).searchParams.get('q')</script></body>` });
      });
      for (const k of ['img', 'focus', 'script']) {
        const path = `/__se_bad?q=${e(Q[k])}`;
        await safeGoto(page, STORE + path, { waitUntil: 'load' });
        await provoke(page);
        report('bad ' + k + ' dom', await page.evaluate(scan));
        const html = await page.evaluate(async (u) => (await fetch(u)).text(), path);
        report('bad ' + k + ' raw', await page.evaluate(scan, html));
      }
    } else if (group === 's2') {
      const context = await browser.newContext({ javaScriptEnabled: false, storageState: require(REPO + '/tools/qa/preview.cjs').authFile(), viewport: { width: 1440, height: 900 } });
      const nojs = await context.newPage();
      const V = 'A&B "d" \'s\' 50% +1 %26 <i data-sec>';
      const dump = () => ({
        chips: [...document.querySelectorAll('[data-facets-chip]')].map((a) => ({ text: a.textContent.trim(), aria: a.getAttribute('aria-label') })),
        boxes: [...document.querySelectorAll('[data-facets-form] input[type=checkbox]:checked')].map((i) => i.name + '=' + i.value),
        sortKeeps: [...new Set([...document.querySelectorAll('[data-facets-sort] a')].map((a) => JSON.stringify([...new URL(a.href).searchParams].filter(([k]) => k.startsWith('filter.')))))],
        names: [...new Set([...document.querySelectorAll('[data-facets-form] input[name^="filter."]')].map((i) => i.name))],
        injected: document.querySelectorAll('[data-sec]').length,
      });
      for (const name of ['filter.v.option.size', 'filter.v.t.shopify.color-pattern', 'filter.v.availability', 'filter.p.vendor']) {
        for (const value of name === 'filter.v.option.size' ? [V, 'A&B', '50%+', 'x&amp;y'] : [V]) {
          const path = `/search?q=qa&options%5Bprefix%5D=last&${name}=${e(value)}`;
          console.log(`${name} = ${JSON.stringify(value)}  ${path}`);
          await safeGoto(nojs, STORE + path, { waitUntil: 'load' });
          if (nojs.url().includes('/password')) throw new Error('password');
          const before = await nojs.evaluate(dump);
          console.log('    ' + JSON.stringify(before));
          const href = await nojs.evaluate(() => document.querySelector('[data-facets-sort] a:not([aria-current])')?.href);
          if (!href) continue;
          await safeGoto(nojs, href, { waitUntil: 'load' });
          const after = await nojs.evaluate(dump);
          const got = new URL(nojs.url()).searchParams.getAll(name);
          console.log(`    sau sắp xếp (tắt JS): ${name}=${JSON.stringify(got)} chips=${JSON.stringify(after.chips.map((c) => c.text))} injected=${after.injected}`);
          if (before.injected || after.injected) failed = true;
        }
      }
    } else if (group === 's2mix') {
      const context = await browser.newContext({ javaScriptEnabled: false, storageState: require(REPO + '/tools/qa/preview.cjs').authFile(), viewport: { width: 1440, height: 900 } });
      const nojs = await context.newPage();
      const V = 'A&B "d" \'s\' 50% +1 %26 <i data-sec>';
      const dump = () => ({
        count: document.querySelector('.main-search__count, [data-facets-count]')?.textContent.trim().slice(0, 60),
        toolbar: Boolean(document.querySelector('collection-facets')),
        chips: [...document.querySelectorAll('[data-facets-chip]')].map((a) => [a.textContent.trim(), a.getAttribute('aria-label')]),
        checked: [...document.querySelectorAll('[data-facets-form] input:checked')].map((i) => i.name + '=' + i.value),
        sortLink: (() => { const a = document.querySelector('[data-facets-sort] a:not([aria-current])'); return a ? [...new URL(a.href).searchParams].filter(([k]) => k.startsWith('filter.')) : null; })(),
        injected: document.querySelectorAll('[data-sec]').length,
      });
      await safeGoto(nojs, STORE + '/search?q=qa&options%5Bprefix%5D=last', { waitUntil: 'load' });
      const real = await nojs.evaluate(() => [...document.querySelectorAll('[data-facets-form] input[type=checkbox]:not(:disabled)')].map((i) => [i.name, i.value]));
      console.log('giá trị thật: ' + JSON.stringify(real));
      const size = real.find(([n]) => n.endsWith('size'));
      const colour = real.find(([n]) => n.endsWith('color-pattern'));
      for (const [name, value] of [size, colour].filter(Boolean)) {
        for (const extra of [null, V]) {
          const path = `/search?q=qa&options%5Bprefix%5D=last&${name}=${e(value)}` + (extra ? `&${name}=${e(extra)}` : '');
          console.log(path);
          await safeGoto(nojs, STORE + path, { waitUntil: 'load' });
          const before = await nojs.evaluate(dump);
          console.log('    ' + JSON.stringify(before));
          if (before.injected) failed = true;
          const href = await nojs.evaluate(() => document.querySelector('[data-facets-sort] a:not([aria-current])')?.href);
          if (!href) continue;
          await safeGoto(nojs, href, { waitUntil: 'load' });
          const after = await nojs.evaluate(dump);
          console.log(`    sau sắp xếp (tắt JS): ${name}=${JSON.stringify(new URL(nojs.url()).searchParams.getAll(name))} chips=${after.chips.length} injected=${after.injected}`);
          if (after.injected) failed = true;
        }
      }
      const path = `/search?q=qa&options%5Bprefix%5D=last&filter.v.option.size=A%26B`;
      await safeGoto(nojs, STORE + path, { waitUntil: 'load' });
      console.log(path + '\n    ' + JSON.stringify(await nojs.evaluate(dump)));
    } else if (group === 'p2') {
      for (const k of ['img', 'focus', 'pct', 'script']) {
        const q = `qa OR ${Q[k]}`;
        await safeGoto(page, STORE + `/search?q=${e(q)}&options%5Bprefix%5D=last`, { waitUntil: 'load' });
        const href = await page.evaluate(() => [...document.querySelectorAll('.main-search__pagination a')].pop()?.getAttribute('href'));
        if (!href) { console.log(k + ': không có link trang 2'); continue; }
        await visit(page, 'trang 2 ' + k, href, q);
      }
    } else if (group === 'params') {
      for (const k of ['img', 'focus']) {
        for (const p of ['sort_by', 'type', 'filter.v.option.color', 'view', 'filter.v.price.gte']) {
          await visit(page, `${p}=${k}`, `/search?q=qa&options%5Bprefix%5D=last&${p}=${e(Q[k])}`, 'qa', { server: k === 'img' && p === 'filter.v.option.color', js: k === 'img' && p === 'filter.v.option.color' });
        }
      }
    }
  } finally {
    await browser.close();
  }
  console.log(failed ? 'KẾT QUẢ: FAIL' : 'KẾT QUẢ: PASS');
  process.exit(failed ? 1 : 0);
})().catch((err) => { console.error('LỖI CHẠY', err.message.split('\n')[0]); process.exit(2); });
