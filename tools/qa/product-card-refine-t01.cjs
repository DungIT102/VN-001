/**
 * product-card-refine-t01.cjs — PRD-08d Task.01: AC-T01-N2 (card_image_hover none/second_image/zones, D + M zones),
 * AC-T01-N4 (a.product-card__swatch-more, sizes-many, P3 = card_quick_view_show false), AC-T01-R2 (effect-based).
 *
 * GHI TẠM config/settings_data.json: đọc nguyên byte + sha256, chỉ chèn khóa `card_image_hover` hoặc `card_quick_view_show`
 * ngay sau dòng "card_image_ratio" (thao tác chuỗi, không JSON.stringify), `finally` ghi lại NGUYÊN byte, in sha256 trước/sau.
 * Chạy từ tools/: QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/product-card-refine-t01.cjs <out.json> [all|base|n2|p3]
 * Mở trang qua preview.cjs (một trình duyệt, safeGoto: cầu dao 429).
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { openPreview, safeGoto, settle } = require('./preview.cjs');

const SD = path.resolve(__dirname, '../../config/settings_data.json');
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const out = process.argv[2] || 'product-card-refine-t01.json';
const mode = process.argv[3] || 'all';
const BASE = process.env.QA_BASE;
const result = { mode, at: new Date().toISOString(), writes: [] };

function withKey(orig, key, value) {
  const text = orig.toString('utf8');
  const m = text.match(/^([ \t]*)"card_image_ratio":[^\n]*\n/m);
  if (!m) throw new Error('Không thấy card_image_ratio trong settings_data');
  const line = `${m[1]}"${key}": ${JSON.stringify(value)},\n`;
  return Buffer.from(text.replace(m[0], m[0] + line), 'utf8');
}

const countJs = () => ({
  cards: document.querySelectorAll('[data-product-card]').length,
  secondary: document.querySelectorAll('.product-card__image--secondary').length,
  zones: document.querySelectorAll('.product-card__zones').length,
  quickViewLinks: document.querySelectorAll('[data-product-card] [data-quick-view]').length,
});

async function pollCounts(page, url, pred, tries = 7) {
  let last;
  for (let i = 0; i < tries; i++) {
    last = await page.evaluate(async (u) => {
      const html = await (await fetch(u, { cache: 'no-store' })).text();
      const d = new DOMParser().parseFromString(html, 'text/html');
      return {
        secondary: d.querySelectorAll('.product-card__image--secondary').length,
        zones: d.querySelectorAll('.product-card__zones').length,
        quickView: d.querySelectorAll('[data-product-card] [data-quick-view]').length,
      };
    }, url);
    if (pred(last)) return { ok: true, tries: i + 1, last };
    await page.waitForFunction(() => new Promise((r) => setTimeout(() => r(true), 3000)));
  }
  return { ok: false, tries, last };
}

async function measureHover(page) {
  return page.evaluate(async () => {
    const o = {};
    const card = [...document.querySelectorAll('[data-product-card]')].find((c) => c.querySelector('.product-card__image--secondary'));
    if (card) {
      const sec = card.querySelector('.product-card__image--secondary');
      o.secondaryBefore = getComputedStyle(sec).opacity;
      o.secondaryHandle = (card.querySelector('a[href*="/products/"]') || {}).href;
    }
    return o;
  });
}

async function hoverSecond(page) {
  const card = page.locator('[data-product-card]:has(.product-card__image--secondary)').first();
  if (!(await card.count())) return null;
  const media = card.locator('.product-card__media').first();
  await media.scrollIntoViewIfNeeded();
  const sec = card.locator('.product-card__image--secondary').first();
  const before = await sec.evaluate((e) => getComputedStyle(e).opacity);
  const b = await media.boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await settle(page, '[data-product-card]');
  const afterOpacity = await sec.evaluate((e) => getComputedStyle(e).opacity);
  await page.mouse.move(2, 2);
  await settle(page, '[data-product-card]');
  const afterLeave = await sec.evaluate((e) => getComputedStyle(e).opacity);
  return { before, hover: afterOpacity, leave: afterLeave };
}

async function zoneInfo(page, mobile) {
  const card = page.locator('[data-product-card]:has(.product-card__zones)').first();
  if (!(await card.count())) return null;
  const media = card.locator('.product-card__media').first();
  await media.scrollIntoViewIfNeeded();
  const snap = () => card.evaluate((c) => {
    const z = c.querySelector('.product-card__zones');
    const kids = [...z.children].map((k) => {
      const cs = getComputedStyle(k); const r = k.getBoundingClientRect();
      const img = k.querySelector('img');
      return { cls: k.className, w: Math.round(r.width), display: cs.display, vis: cs.visibility, imgOpacity: img ? getComputedStyle(img).opacity : null, hasImg: !!img };
    });
    return { zoneEls: kids.length, kids };
  });
  const o = { rest: await snap() };
  if (!mobile) {
    const b = await media.boundingBox();
    const n = o.rest.zoneEls;
    o.hover = [];
    for (let i = 0; i < n; i++) {
      await page.mouse.move(b.x + (b.width * (i + 0.5)) / n, b.y + b.height / 2);
      await settle(page, '[data-product-card]');
      o.hover.push(await snap());
    }
    await page.mouse.move(2, 2);
  }
  return o;
}

async function page_(page, url) {
  let res;
  for (let i = 0; i !== 5; i++) {
    try { res = await safeGoto(page, BASE + url, { waitUntil: 'load' }); break; } catch (e) {
      // theme dev hot reload aborts navigation right after a file write: wait and retry
      if (!/ERR_ABORTED|ERR_NETWORK_CHANGED|interrupted/.test(e.message) || i === 4) throw e;
      await new Promise(function (r) { setTimeout(r, 3000); });
    }
  }
  await settle(page, 'body');
  return res.status();
}

async function run() {
  const orig = fs.readFileSync(SD);
  const before = sha(orig);
  result.settingsDataSha256Before = before;
  const { browser, page } = await openPreview({ path: '/', viewport: { width: 1440, height: 900 }, noPopup: true });
  const mctx = await browser.newContext({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true, storageState: await page.context().storageState() });
  const mpage = await mctx.newPage();
  const nojs = await browser.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false, storageState: await page.context().storageState() });
  const njs = await nojs.newPage();
  try {
    // ---- base: R2 status + N4 DOM (settings_data của người dùng, không ghi)
    if (mode === 'all' || mode === 'base') {
      result.status = { '/': await page_(page, '/'), P1: await page_(page, '/collections/all'), P2: await page_(page, '/collections/qa-test') };
      const n4 = {};
      for (const [name, url] of [['P1', '/collections/all'], ['P2', '/collections/qa-test']]) {
        await njs.goto(BASE + url, { waitUntil: 'load' });
        n4[name] = await njs.evaluate(() => {
          const handleOf = (c) => ((c.querySelector('a[href*="/products/"]') || {}).getAttribute('href') || '').replace(/^.*\/products\//, '').split(/[?#]/)[0];
          const cards = [...document.querySelectorAll('[data-product-card]')].map((c) => {
            const fs = c.querySelector('fieldset[data-product-card-swatches]');
            const more = fs ? fs.querySelector(':scope > a.product-card__swatch-more[href][data-quick-view]') : null;
            const anyMore = c.querySelector('.product-card__swatch-more');
            return {
              handle: handleOf(c), sizesMany: [...c.classList].includes('product-card--sizes-many') || c.className.includes('product-card--sizes-many'),
              hasForm: !!c.querySelector('form.product-card__sizes'),
              moreTag: anyMore ? anyMore.tagName : null,
              moreMatch: !!more, moreIsLast: !!(more && fs.lastElementChild === more),
              moreText: anyMore ? anyMore.textContent.trim().replace(/\s+/g, ' ') : null,
              moreHref: anyMore ? anyMore.getAttribute('href') : null,
              qv: c.querySelectorAll('[data-quick-view]').length,
            };
          });
          return { total: cards.length, cards: cards.filter((c) => /qa-|over-250/.test(c.handle) || c.moreTag), qvTotal: document.querySelectorAll('[data-product-card] [data-quick-view]').length };
        });
      }
      result.n4 = n4;
    }

    // ---- N2 và P3: ghi tạm
    const cases = [];
    if (mode === 'all' || mode === 'n2') for (const v of ['none', 'second_image', 'zones']) cases.push({ key: 'card_image_hover', value: v, kind: 'n2' });
    if (mode === 'all' || mode === 'p3') cases.push({ key: 'card_quick_view_show', value: false, kind: 'p3' });
    result.n2 = {}; result.p3 = {};
    for (const c of cases) {
      fs.writeFileSync(SD, withKey(orig, c.key, c.value));
      const rec = { key: c.key, value: c.value, shaWritten: sha(fs.readFileSync(SD)) };
      const pred = c.kind === 'p3'
        ? (x) => x.quickView === 0
        : c.value === 'none' ? (x) => x.secondary === 0 && x.zones === 0
          : c.value === 'zones' ? (x) => x.zones > 0 && x.secondary === 0 : (x) => x.secondary > 0 && x.zones === 0;
      await page_(page, '/collections/qa-test');
      rec.poll = await pollCounts(page, '/collections/qa-test', pred);
      rec.pages = {};
      for (const [name, url] of [['P1', '/collections/all'], ['P2', '/collections/qa-test']]) {
        await page_(page, url);
        const o = { D: await page.evaluate(countJs) };
        if (c.kind === 'n2') {
          if (c.value === 'second_image') o.hoverD = await hoverSecond(page);
          if (c.value === 'zones') o.zonesD = await zoneInfo(page, false);
          if (c.value === 'none') o.hoverD = await hoverSecond(page);
        }
        rec.pages[name] = o;
      }
      if (c.kind === 'n2' && c.value === 'zones') {
        const res = await mpage.goto(BASE + '/collections/qa-test', { waitUntil: 'load' });
        await settle(mpage, 'body');
        rec.pages.P2.M = { status: res.status(), counts: await mpage.evaluate(countJs), zones: await zoneInfo(mpage, true) };
      }
      if (c.kind === 'p3') {
        for (const [name, url] of [['P1', '/collections/all'], ['P2', '/collections/qa-test']]) {
          await njs.goto(BASE + url, { waitUntil: 'load' });
          rec.pages[name].noJsQuickViewAttr = await njs.evaluate(() => document.querySelectorAll('[data-quick-view]').length);
          rec.pages[name].noJsMore = await njs.evaluate(() => [...document.querySelectorAll('.product-card__swatch-more')].map((e) => ({ tag: e.tagName, qv: e.hasAttribute('data-quick-view'), href: e.getAttribute('href') })));
        }
      }
      (c.kind === 'p3' ? result.p3 : result.n2)[c.key + '=' + c.value] = rec;
      fs.writeFileSync(SD, orig);
      result.writes.push({ key: c.key, value: c.value, shaWritten: rec.shaWritten, shaAfterRestore: sha(fs.readFileSync(SD)) });
    }
  } finally {
    fs.writeFileSync(SD, orig);
    result.settingsDataSha256After = sha(fs.readFileSync(SD));
    result.restoredOk = result.settingsDataSha256After === before && Buffer.compare(fs.readFileSync(SD), orig) === 0;
    await browser.close();
    fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
    fs.writeFileSync(out, JSON.stringify(result, null, 1));
    console.log(JSON.stringify({ out, before, after: result.settingsDataSha256After, restoredOk: result.restoredOk, writes: result.writes.length }));
  }
}
run().catch((e) => { console.error(e.stack || e.message); process.exit(2); });
