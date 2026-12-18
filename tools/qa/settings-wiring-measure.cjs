/**
 * settings-wiring-measure.cjs — FIX-31 (settings-wiring): đo border-radius 4 góc + biến radius + icon thẻ + favicon.
 * Chạy từ thư mục tools/:
 *   QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=<env> MSYS_NO_PATHCONV=1 node qa/settings-wiring-measure.cjs <outDir> <tag> [widths=375,1440]
 * tag: b0|s0|l1|l2|l3|l4|r (chỉ là nhãn; kết quả ghi <outDir>/<tag>.json). Env CART_VARIANT_IDS=a,b để seed giỏ 1 dòng cho /cart.
 * Chỉ đọc: không sửa file theme. Icon (chuỗi d các path, bỏ khoảng trắng) đo ở viewport 1440 trên thẻ đầu /collections/all,
 * so với assets/*.svg (và snippets/icon.liquid nếu không khớp asset). Favicon: số link[rel~=icon] ở "/".
 * Badge: lấy .product-card__badge đầu tiên của trang; nếu /collections/all không có thì thử BADGE_PATHS (mặc định /collections/qa-test).
 */
const fs = require('fs');
const path = require('path');
const { openPreview, settle } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');

const outDir = process.argv[2] || path.join(__dirname, '..', '..', 'docs', 'reports', 'settings-wiring-b0');
const tag = process.argv[3] || 'b0';
const widths = (process.argv[4] || '375,1440').split(',').map(Number);
const ROOT = path.join(__dirname, '..', '..');
const BADGE_PATHS = (process.env.BADGE_PATHS || '/collections/qa-test').split(',');

const PAGES = [
  { path: '/collections/all', els: [
    ['facet-select', '.facet-filters__select'],
    ['facet-price-input', '.facet-filters__price-input'],
    ['facet-checkbox', '.facet-filters__input'],
    ['size-radio', '.main-collection__size-input'],
    ['card-media', '.product-card__media'],
    ['card-badge', '.product-card__badge'],
    ['card-icon-add', '.product-card__icon--add'],
    ['card-icon-quick-view', '.product-card__icon--quick-view'],
    ['button-ref', '.button'],
    ['checkbox-ref', 'input[type=checkbox]'],
    ['radio-ref', 'input[type=radio]'],
  ] },
  { path: '/products/heeled-sandals', els: [
    ['qty-field', '.quantity-input__field'],
    ['variant-select', '.product-form__variant-select'],
    ['button-first', '.button'],
  ] },
  { path: '/', els: [['newsletter-input', '.newsletter-form__input']] },
  { path: '/cart', seed: true, els: [['cart-note', '.cart-note__field']] },
  { path: '/search?q=a', els: [['search-input', 'input[type=search]']] },
];

const MEASURE = ({ sel }) => {
  const all = [...document.querySelectorAll(sel)];
  const visible = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const el = all.find(visible) || all[0];
  if (!el) return { found: false, count: 0, reason: 'selector không khớp phần tử nào' };
  const cs = getComputedStyle(el);
  const r = el.getBoundingClientRect();
  return {
    found: true, count: all.length, visibleCount: all.filter(visible).length, tag: el.tagName.toLowerCase(), cls: el.className && el.className.toString().slice(0, 120),
    rect: { w: Math.round(r.width), h: Math.round(r.height) },
    radius: { tl: cs.borderTopLeftRadius, tr: cs.borderTopRightRadius, br: cs.borderBottomRightRadius, bl: cs.borderBottomLeftRadius },
    note: visible(el) ? undefined : 'phần tử có nhưng rect 0 (ẩn); computed vẫn đọc được',
  };
};

const ROOT_VARS = () => {
  const cs = getComputedStyle(document.documentElement);
  const names = ['--stf-button-r', '--stf-radius-md', '--stf-radius-xs', '--stf-button-radius-factor', '--stf-input-radius-factor', '--stf-card-radius-factor', '--stf-badge-radius-factor', '--stf-block-radius-factor'];
  const o = {};
  for (const n of names) o[n] = JSON.stringify(cs.getPropertyValue(n));
  return o;
};

const norm = (s) => String(s).replace(/\s+/g, '');
function assetIndex() {
  const dir = path.join(ROOT, 'assets');
  const out = {};
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.svg'))) {
    const txt = fs.readFileSync(path.join(dir, f), 'utf8');
    out['assets/' + f] = [...txt.matchAll(/\sd="([^"]+)"/g)].map((m) => norm(m[1]));
  }
  const ic = path.join(ROOT, 'snippets', 'icon.liquid');
  if (fs.existsSync(ic)) {
    const txt = fs.readFileSync(ic, 'utf8');
    out['snippets/icon.liquid(all-paths)'] = [...txt.matchAll(/\sd="([^"]+)"/g)].map((m) => norm(m[1]));
  }
  return out;
}

const ICONS = () => {
  const pick = (sel) => {
    const b = document.querySelector(sel);
    if (!b) return { found: false };
    const svgs = [...b.querySelectorAll('svg')];
    return {
      found: true, ariaLabel: b.getAttribute('aria-label'), text: (b.textContent || '').trim().slice(0, 60),
      svgCount: svgs.length,
      paths: svgs.flatMap((s) => [...s.querySelectorAll('path')].map((p) => p.getAttribute('d') || '')),
      otherShapes: svgs.flatMap((s) => [...s.querySelectorAll('circle,rect,line,polyline,polygon,ellipse')].map((n) => n.outerHTML.slice(0, 120))),
    };
  };
  return { add: pick('.product-card__icon--add'), quickView: pick('.product-card__icon--quick-view') };
};

(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const result = { tag, date: new Date().toISOString(), base: process.env.QA_BASE || '', byViewport: {}, icons: null, favicon: null, badge: {}, absent: [] };
  const assets = assetIndex();
  const matchIcon = (paths) => {
    const want = paths.map(norm);
    if (!want.length) return [];
    const hits = [];
    for (const [f, ds] of Object.entries(assets)) {
      if (f.startsWith('snippets/')) continue;
      if (ds.length === want.length && want.every((d) => ds.includes(d))) hits.push(f);
    }
    if (!hits.length) for (const [f, ds] of Object.entries(assets)) if (want.every((d) => ds.includes(d))) hits.push(f + ' (chứa tất cả path)');
    return hits;
  };

  for (const w of widths) {
    const vp = { width: w, height: w === 375 ? 812 : 900 };
    const res = { rootVars: null, pages: {} };
    for (const pg of PAGES) {
      const { page, browser } = await openPreview({ path: pg.path, viewport: vp, noPopup: true, contextOptions: w === 375 ? { isMobile: true, hasTouch: true } : {} });
      try {
        await page.waitForLoadState('load');
        if (pg.seed) { await seedCart(page, { lines: 1 }); await page.goto(new URL(pg.path, page.url()).href); await page.waitForLoadState('load'); }
        await settle(page, 'body');
        if (!res.rootVars) res.rootVars = await page.evaluate(ROOT_VARS);
        const out = {};
        for (const [name, sel] of pg.els) {
          out[name] = await page.evaluate(MEASURE, { sel });
          if (!out[name].found) result.absent.push(`${w} ${pg.path} ${name} (${sel}): ${out[name].reason}`);
        }
        res.pages[pg.path] = out;
        if (w === 1440 && pg.path === '/collections/all') result.icons = await page.evaluate(ICONS);
        if (w === 1440 && pg.path === '/') result.favicon = await page.evaluate(() => [...document.querySelectorAll('link[rel~=icon]')].map((l) => ({ rel: l.rel, href: l.getAttribute('href'), type: l.type })));
        if (pg.path === '/collections/all' && !out['card-badge'].found) {
          for (const bp of BADGE_PATHS) {
            const b = await openPreview({ path: bp, viewport: vp, noPopup: true, contextOptions: w === 375 ? { isMobile: true, hasTouch: true } : {} });
            try { await b.page.waitForLoadState('load'); await settle(b.page, 'body'); (res.badgeFallback ||= {})[bp] = await b.page.evaluate(MEASURE, { sel: '.product-card__badge' }); }
            finally { await b.browser.close(); }
          }
        }
      } finally { await browser.close(); }
    }
    result.byViewport[w] = res;
  }
  if (result.icons) {
    for (const k of ['add', 'quickView']) if (result.icons[k].found) result.icons[k].matchedAssets = matchIcon(result.icons[k].paths);
  }
  const f = path.join(outDir, tag + '.json');
  fs.writeFileSync(f, JSON.stringify(result, null, 2));
  console.log('written', f);
})().catch((e) => { console.error(e.message); process.exit(1); });
