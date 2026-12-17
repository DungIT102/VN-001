/**
 * site-header-behavior.cjs — QA hành vi site-header (hide on scroll, solid/transparent, vòng đời).
 * Chạy từ tools/: STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/site-header-behavior.cjs [chromium|firefox|webkit]
 * Mỗi engine: tải /?view=qa-site-header (N1, N2, N3 chỉ chromium) và /?view=qa-site-header-solid (N2 solid).
 */
const { openPreview } = require('./preview.cjs');
const engine = process.argv[2] || 'chromium';
const out = { engine, checks: {}, console: [], bad: [] };
const ok = (k, v, d) => { out.checks[k] = { pass: !!v, d }; };
const sleepFrame = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
const attr = (page, a) => page.evaluate((a) => document.querySelector('site-header').hasAttribute(a), a);
const isTransparent = (page) => page.evaluate(() => !document.querySelector('site-header').hasAttribute('data-stuck') && !!document.querySelector('main > .shopify-section:first-child [data-transparent-header-ready]'));
const until = (page, a, want) => page.waitForFunction(([a, want]) => document.querySelector('site-header').hasAttribute(a) === want, [a, want], { timeout: 4000 }).then(() => true, () => false);

async function wheelTo(page, y) {
  for (let i = 0; i < 80; i++) {
    const cur = await page.evaluate(() => scrollY);
    if (Math.abs(cur - y) < 2) return cur;
    await page.mouse.wheel(0, Math.sign(y - cur) * Math.min(Math.abs(y - cur), 300));
    await sleepFrame(page);
  }
  return page.evaluate(() => scrollY);
}

async function n1(page, tag) {
  const info = await page.evaluate(() => {
    const h = document.querySelector('site-header');
    return { origin: h.getBoundingClientRect().top + scrollY, h: h.offsetHeight, hide: h.dataset.hideOnScroll != null, max: document.documentElement.scrollHeight - innerHeight };
  });
  const limit = info.origin + info.h;
  out[tag + 'info'] = { ...info, limit };
  await page.evaluate(() => scrollTo(0, 0)); await sleepFrame(page);
  // dưới ngưỡng: không bao giờ ẩn
  await wheelTo(page, Math.max(0, limit - 20)); await sleepFrame(page); await sleepFrame(page);
  ok(tag + 'N1.below-limit-not-hidden', !(await attr(page, 'data-hidden')), 'scrollY=' + await page.evaluate(() => scrollY));
  // quá ngưỡng
  await wheelTo(page, limit + 300);
  ok(tag + 'N1.hidden-after-limit', info.hide && await until(page, 'data-hidden', true), 'hideOnScroll=' + info.hide + ' y=' + await page.evaluate(() => scrollY));
  await page.mouse.wheel(0, -20); await sleepFrame(page);
  ok(tag + 'N1.shown-on-scroll-up-small', await until(page, 'data-hidden', false), '');
  await page.mouse.wheel(0, 200); ok(tag + 'N1.hidden-again', await until(page, 'data-hidden', true), '');
  await page.mouse.wheel(0, -200); ok(tag + 'N1.shown-again', await until(page, 'data-hidden', false), '');
  await page.evaluate(() => scrollTo(0, 0)); await sleepFrame(page);
}

async function run() {
  const { browser, page } = await openPreview({ path: '/?view=qa-site-header', browserName: engine, viewport: { width: 1440, height: 900 } });
  const reqs = []; page.on('request', (r) => reqs.push(r.url()));
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) out.console.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', (e) => out.console.push('pageerror: ' + e.message));
  page.on('response', (r) => { if (r.status() >= 400) out.bad.push(r.status() + ' ' + r.url()); });
  await page.reload({ waitUntil: 'load' });
  out.step0 = await page.evaluate(() => ({
    defined: !!customElements.get('site-header'),
    script: [...document.scripts].some((s) => /site-header\.js/.test(s.src)),
    perf: performance.getEntriesByType('resource').some((e) => /site-header\.js/.test(e.name)),
    ready: !!document.querySelector('main > .shopify-section:first-child [data-transparent-header-ready]'),
    count: document.querySelectorAll('site-header').length,
  }));
  ok('step0', out.step0.defined && out.step0.perf, JSON.stringify(out.step0));

  // N2 ready
  await sleepFrame(page);
  ok('N2.top-not-solid', !(await attr(page, 'data-stuck')), 'transparent=' + await isTransparent(page));
  ok('N2.top-transparent-attr', await isTransparent(page), '');
  const readyBottom = await page.evaluate(() => document.querySelector('main > .shopify-section:first-child [data-transparent-header-ready]').getBoundingClientRect().bottom + scrollY);
  const hh = await page.evaluate(() => document.querySelector('site-header').offsetHeight);
  await wheelTo(page, readyBottom + 200);
  ok('N2.solid-after-ready', await until(page, 'data-stuck', true), 'readyBottom=' + readyBottom + ' y=' + await page.evaluate(() => scrollY));
  await wheelTo(page, 0);
  ok('N2.back-top-not-solid', await until(page, 'data-stuck', false), '');
  await n1(page, '');

  if (engine === 'chromium') {
    const cdp = await page.context().newCDPSession(page);
    const count = async () => {
      const { result } = await cdp.send('Runtime.evaluate', { expression: 'window' });
      const { listeners } = await cdp.send('DOMDebugger.getEventListeners', { objectId: result.objectId });
      return listeners.filter((l) => l.type === 'scroll').length;
    };
    const before = await count();
    const errBefore = out.console.length;
    for (let i = 0; i < 3; i++) {
      await page.evaluate(async () => {
        const sec = document.querySelector('site-header').closest('.shopify-section');
        const ev = (t) => sec.dispatchEvent(new CustomEvent(t, { bubbles: true, detail: { sectionId: sec.id.replace('shopify-section-', '') } }));
        ev('shopify:section:unload');
        const html = sec.outerHTML;
        const tpl = document.createElement('template'); tpl.innerHTML = html;
        const fresh = tpl.content.firstElementChild;
        sec.replaceWith(fresh);
        fresh.dispatchEvent(new CustomEvent('shopify:section:load', { bubbles: true, detail: { sectionId: fresh.id.replace('shopify-section-', '') } }));
        fresh.dispatchEvent(new CustomEvent('shopify:block:select', { bubbles: true }));
        fresh.dispatchEvent(new CustomEvent('shopify:block:deselect', { bubbles: true }));
      });
      await sleepFrame(page);
    }
    const after = await count();
    ok('N3.listeners-not-grow', after <= before, `scroll listeners before=${before} after=${after}`);
    ok('N3.no-new-console-errors', out.console.length === errBefore, out.console.slice(errBefore).join(' | '));
    ok('N3.single-header', (await page.evaluate(() => document.querySelectorAll('site-header').length)) === 1, '');
    await sleepFrame(page);
    await n1(page, 'afterReplace.');
    // N2 sau thay
    await wheelTo(page, readyBottom + 200);
    ok('N3.N2-solid-after-replace', await until(page, 'data-stuck', true), '');
    await wheelTo(page, 0);
    ok('N3.N2-top-after-replace', await until(page, 'data-stuck', false), '');
  }

  // solid fixture
  await page.goto(page.url().replace('qa-site-header', 'qa-site-header-solid'), { waitUntil: 'load' });
  await sleepFrame(page);
  const s = await page.evaluate(() => ({ defined: !!customElements.get('site-header'), t: false, ready: !!document.querySelector('[data-transparent-header-ready]') }));
  ok('N2.solid-fixture-no-ready', !s.ready, JSON.stringify(s));
  let everTransparent = s.t;
  for (const y of [0, 400, 1200, 0]) { await wheelTo(page, y); await sleepFrame(page); everTransparent = everTransparent || await isTransparent(page); }
  ok('N2.solid-never-transparent', !everTransparent, '');
  await browser.close();
}
run().then(() => console.log(JSON.stringify(out, null, 1))).catch((e) => { out.fatal = e.message; console.log(JSON.stringify(out, null, 1)); process.exit(1); });
