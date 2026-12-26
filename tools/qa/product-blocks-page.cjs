/**
 * product-blocks-page.cjs - PRD-30: cột thông tin trang sản phẩm tách thành khối kéo được. AC: docs/tasks/product-blocks.md mục 9.
 *
 *   node tools/qa/product-blocks-page.cjs <chế độ> <trình duyệt> <bề rộng> <ca> [thư mục] [--product=<handle>] [--root=<theme>] [--force] [--allow-old]
 *
 * chế độ  capture  lưu số gốc, CHỈ trên code cũ (thấy code mới thì từ chối; đã có file thì cần --force)
 *         compare  so với số gốc; trang còn code cũ thì từ chối (--allow-old: đo nhiễu, cũ so cũ)
 *         behave   ca hành vi trên code mới
 *         fixtures <thư mục>        ghi product.qa-blocks-*.json vào thư mục đó (không cần mạng, không cần ba tham số kia)
 *         selftest <trình duyệt> [--only=<chữ>]   tự thử trên máy chủ tĩnh ở 127.0.0.1, không gọi cửa hàng (4 đến 6 phút, chạy nền)
 * trình duyệt  chromium | firefox | webkit        bề rộng  320 | 375 | 768 | 1440
 * thư mục số gốc mặc định: tools/qa/.state/f12-before
 *
 * ca của capture, compare:  default (product.json) · action · grid · html (B-N5, chỉ HTML máy chủ, một bề rộng là đủ)
 * ca của behave:  <việc>:<bố cục>
 *   việc    frame (thứ tự, khoảng cách, đường kẻ, trùng id) · change · fast · error · reload · cart (tự dọn giỏ) · app · sticky · nojs · cls
 *   bố cục  default · action · grid · order · bare · nopick · nobuy · twice · twice-hidden · app · hide-<vendor|badges|title|price|stock|picker|buy|description>
 *   hide-*: gỡ khối khỏi HTML máy chủ. Shopify không in khối đang ẩn và section.blocks không chứa nó (C1), nên trang nhận được như nhau.
 *
 * Môi trường: QA_BASE=http://127.0.0.1:9239 (WebKit: https://127.0.0.1:9242), STORE_PASSWORD. Mã thoát: 0 đạt · 1 có FAIL · 2 lỗi môi trường, tham số.
 * Dòng SKIP = chưa kiểm, không phải đạt. Ví và banner trả góp của Shopify bị ẩn khi đo. JS đổi biến thể gọi section_id không kèm view,
 * nên với bố cục dùng ?view= script tự thêm view vào request đó; khách thật không gặp vì mẫu trang gắn vào sản phẩm.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');
const { openPreview, settle, safeGoto, safeRequest, check429, STORE, QA_BASE, THEME_ID } = require('./preview.cjs');

const REPO = path.resolve(__dirname, '../..');
const DRAFT = path.resolve(REPO, '../VN-003-product');
const HEIGHTS = { 320: 640, 375: 812, 768: 1024, 1440: 900 };
const MAX_OFFSET = 0.5;
const MAX_PIXELS = 0.001;
const MAX_CLS = 0.01;
const MIN_GAP = 16;
const MIN_INFO_GAP = 8;
const INFO = ['vendor', 'badges', 'title', 'price', 'stock'];
const EIGHT = [...INFO, 'picker', 'buy', 'description'];
const TYPES = { picker: '_product-variant-picker', buy: '_product-buy-buttons', custom: 'custom-liquid' };
const typeOf = (name) => TYPES[name] || `_product-${name}`;
const nameOf = (type) => Object.keys(TYPES).find((name) => TYPES[name] === type) || type.replace('_product-', '');
const LAYOUTS = {
  order: ['picker', 'description', 'buy', 'price', 'title', 'vendor', 'stock', 'badges'],
  bare: ['picker', 'buy', 'description'],
  nopick: [...INFO, 'buy', 'description'],
  nobuy: [...INFO, 'picker', 'description'],
  twice: [...EIGHT, ...EIGHT],
  'twice-hidden': [...EIGHT, ...EIGHT],
  app: ['vendor', 'badges', 'title', 'custom', 'price', 'stock', 'custom', 'picker', 'buy', 'description']
};
const HIDDEN_FIRST = ['title', 'picker', 'buy']; // twice-hidden: bản đầu bị ẩn, bản sau phải hiện

const positional = process.argv.slice(2).filter((arg) => !arg.startsWith('--'));
const options = Object.fromEntries(process.argv.slice(2).filter((arg) => arg.startsWith('--')).map((arg) => [...arg.slice(2).split(/=(.*)/s), true].slice(0, 2)));
const THEME_ROOT = path.resolve(options.root || REPO);

let failed = 0;
const check = (label, isOk, detail) => {
  if (!isOk) failed += 1;
  console.log(`${isOk ? 'PASS' : 'FAIL'} ${label}${isOk || detail === undefined ? '' : ' ' + JSON.stringify(detail).slice(0, 700)}`);
};
const info = (text) => console.log(`INFO ${text}`);
const skip = (text) => console.log(`SKIP ${text}`);
class SetupError extends Error {}

/* ---------- Fixture ---------- */
const fixtureJson = (layout) => {
  const seen = {};
  const blocks = { media: { type: '_product-media', static: true, settings: {} } };
  const order = LAYOUTS[layout].map((name) => {
    seen[name] = (seen[name] || 0) + 1;
    const id = `${name}_${seen[name]}`;
    blocks[id] = { type: typeOf(name), settings: name === 'custom' ? { custom_liquid: `<p>QA custom ${seen[name]}</p>` } : {} };
    if (layout === 'twice-hidden' && seen[name] === 1 && HIDDEN_FIRST.includes(name)) blocks[id].disabled = true;
    return id;
  });
  return { sections: { main: { type: 'main-product', blocks, block_order: order, settings: {} } }, order: ['main'] };
};
const writeFixtures = (dir) => {
  fs.mkdirSync(dir, { recursive: true });
  Object.keys(LAYOUTS).forEach((layout) => {
    fs.writeFileSync(path.join(dir, `product.qa-blocks-${layout}.json`), JSON.stringify(fixtureJson(layout), null, 2) + '\n');
  });
};

/* ---------- Trang cần mở ---------- */
// qa-action và qa-support có templateSuffix riêng, nên product.json phải xem bằng sản phẩm khác
const pageOf = (layout) => {
  if (layout === 'default' || layout.startsWith('hide-')) return { handle: 'qa-stock-states', view: '', template: 'product.json' };
  if (layout === 'action') return { handle: 'qa-action', view: '', template: 'product.qa-action.json' };
  if (layout === 'grid') return { handle: 'qa-action', view: 'qa-action-grid', template: 'product.qa-action-grid.json' };
  if (!LAYOUTS[layout]) throw new SetupError(`bố cục lạ: ${layout}`);
  return { handle: 'qa-action', view: `qa-blocks-${layout}`, template: `product.qa-blocks-${layout}.json` };
};
const urlOf = (target, params = {}) => {
  const url = new URL(`/products/${target.handle}`, STORE);
  if (target.view) url.searchParams.set('view', target.view);
  Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));
  if (!QA_BASE) url.searchParams.set('preview_theme_id', THEME_ID);
  return url.href;
};
const expectedOrder = (target, layout) => {
  const file = path.join(THEME_ROOT, 'templates', target.template);
  if (!fs.existsSync(file)) throw new SetupError(`thiếu ${file}`);
  const json = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\s*\/\*[\s\S]*?\*\//, ''));
  const section = Object.values(json.sections).find((item) => item.type === 'main-product');
  const names = (section.block_order || []).map((id) => section.blocks[id]).filter((block) => !block.disabled).map((block) => nameOf(block.type));
  return layout.startsWith('hide-') ? names.filter((name) => name !== layout.slice(5)) : names;
};

/* ---------- Hàm chạy trong trang (window.__pb) ---------- */
const installHelpers = () => {
  const COLUMN = '.main-product__info';
  const FOREIGN = 'script,style,link,template,noscript,shopify-accelerated-checkout,shopify-payment-terms,.shopify-payment-button';
  const RENAMED = { 'product-info__vendor': 'b-product-vendor__name', 'product-info__title': 'b-product-title__heading',
    'product-info__tax': 'b-product-price__tax', 'product-info__unavailable': 'b-product-price__unavailable' };
  const MARKERS = { vendor: '.b-product-vendor', badges: '.b-product-badges', title: '.b-product-title', price: '.b-product-price',
    stock: '.b-product-stock', picker: '.product-variant-picker', buy: '.product-buy-buttons', description: '.b-product-description',
    custom: '.b-custom-liquid', accordion: '.product-accordion', share: '.product-share', perks: '.product-perks', pickup: '.product-pickup',
    videos: '.product-videos', 'style-with': '.product-style-with' };
  const squash = (text) => (text || '').replace(/\s+/g, ' ').trim();
  const parse = (html) => new DOMParser().parseFromString(html, 'text/html');
  // Khối lặp của picker, nút mua chỉ còn thẻ bọc rỗng: đọc tên ở đuôi id (shopify-block-<mã>__buy_2). Thẻ bọc còn nội dung lạ thì không đoán, để ca FAIL
  const nameFromId = (el) => {
    if (!el.matches('.shopify-block') || el.children.length || squash(el.textContent) || !el.id.includes('__')) return undefined;
    const tail = el.id.split('__').pop().replace(/^product_(variant_)?/, '');
    return Object.keys(MARKERS).find((name) => new RegExp(`^${name.replace('-', '[_-]')}([_-]|$)`).test(tail));
  };
  const nameOfBlock = (el) => Object.keys(MARKERS).find((name) => el.matches(MARKERS[name]) || (el.matches('.shopify-block') && el.querySelector(`:scope > ${MARKERS[name]}`))) || nameFromId(el) || 'other';
  const blocksOf = (column) => [...column.children].filter((el) => !el.matches('[data-status],script,style,link,template'));
  const ownText = (el) => squash([...el.childNodes].filter((node) => node.nodeType === 3).map((node) => node.data).join(' '));
  // Phần tử khách nhìn thấy: có chữ của chính nó, hoặc ô nhập, hình
  const visibleParts = (scope) => [scope, ...scope.querySelectorAll('*')].filter((el) => {
    if (el.closest(`${FOREIGN},sticky-buy,dialog,[data-status],.shopify-app-block iframe`) || (el.parentElement && el.parentElement.closest('svg'))) return false;
    if (!ownText(el) && !el.matches('input,select,textarea,img,svg,video')) return false;
    const box = el.getBoundingClientRect();
    return box.width > 1 && box.height > 1 && getComputedStyle(el).visibility !== 'hidden';
  });

  window.__pb = {
    isOldCode: () => !!document.querySelector(`${COLUMN} .product-info`),
    geometry: () => {
      const column = document.querySelector(COLUMN);
      const origin = column.getBoundingClientRect();
      const lines = [...column.querySelectorAll('[data-product-region="info"]')].filter((el) => parseFloat(getComputedStyle(el).borderBottomWidth) > 0);
      const measure = (el, text) => {
        const box = el.getBoundingClientRect();
        return { text, x: box.x - origin.x, y: box.y - origin.y, w: box.width, h: box.height };
      };
      return {
        parts: [...visibleParts(column).map((el) => measure(el, `${el.tagName.toLowerCase()} ${ownText(el).slice(0, 60)}`)),
          ...lines.map((el) => { const box = measure(el, 'divider'); return { ...box, y: box.y + box.h, h: 0 }; })],
        column: { x: origin.x + scrollX, y: origin.y + scrollY, w: origin.width, h: origin.height },
        nodes: column.querySelectorAll('*').length
      };
    },
    // HTML cột thông tin, bỏ thẻ bọc và tên đã đổi có chủ ý
    canonical: (html) => {
      const column = parse(html).querySelector(COLUMN);
      if (!column) return null;
      column.querySelectorAll(FOREIGN.replace('noscript,', '')).forEach((el) => el.remove());
      column.querySelectorAll('.shopify-block:not(.shopify-app-block), .product-info, [class^="b-product-"][data-product-region="info"]').forEach((el) => el.replaceWith(...el.childNodes));
      const clean = (value) => squash(value).replace(/template--\d+__/g, 'template__').replace(/([?&])v=\d+/g, '$1v=')
        .replace(/\b(Product(?:Accordion|Share|Perks|Pickup|Videos|StyleWith))-[\w-]+/g, '$1');
      const lines = [];
      const walk = (node) => {
        if (node.nodeType === 3 && squash(node.data)) lines.push(clean(node.data));
        if (node.nodeType !== 1) return;
        const attributes = [...node.attributes].filter((attribute) => !attribute.name.startsWith('data-shopify-editor'))
          .map((attribute) => `${attribute.name}="${attribute.name === 'class' ? squash(attribute.value).split(' ').map((name) => RENAMED[name] || name).join(' ') : clean(attribute.value)}"`).sort();
        lines.push(`<${[node.localName, ...attributes].join(' ')}>`);
        node.childNodes.forEach(walk);
        lines.push(`</${node.localName}>`);
      };
      column.childNodes.forEach(walk);
      return lines;
    },
    // Mọi vùng thay được, đọc từ trang đang mở hoặc từ HTML máy chủ
    regions: (html) => {
      const column = (html ? parse(html) : document).querySelector(COLUMN);
      if (!column) return null;
      return [...column.querySelectorAll('[data-product-region]')].map((region) => {
        const copy = region.cloneNode(true);
        copy.querySelectorAll(`${FOREIGN},[data-product-form-added]`).forEach((el) => el.remove());
        const button = copy.querySelector('[data-product-form] [type="submit"], .sticky-buy__button');
        const radios = [...copy.querySelectorAll('[data-option-input]')];
        return { region: region.dataset.productRegion, block: region.className, variant: region.dataset.variantId || '', soldOut: region.hasAttribute('data-sold-out'), text: squash(copy.textContent),
          checked: radios.filter((radio) => radio.checked).map((radio) => radio.value).join(), disabled: radios.filter((radio) => radio.disabled).map((radio) => radio.value).join(),
          id: copy.querySelector('[data-product-form] [name="id"]')?.value || '', button: button ? `${squash(button.textContent)}|${button.disabled}` : '' };
      });
    },
    picker: () => [...document.querySelectorAll(`${COLUMN} [data-product-region="picker"] fieldset`)].map((group) =>
      [...group.querySelectorAll('[data-option-input]')].map((radio) => ({ id: radio.id, value: radio.value, isOn: radio.checked, isOff: radio.disabled }))),
    frame: () => {
      const column = document.querySelector(COLUMN);
      const blocks = blocksOf(column).map((el) => {
        const parts = visibleParts(el).map((part) => part.getBoundingClientRect());
        const style = getComputedStyle(el);
        const isInfo = el.matches('[data-product-region="info"]');
        return { name: nameOfBlock(el), isInfo, hasContent: parts.length > 0, line: isInfo && parseFloat(style.borderBottomWidth) > 0,
          top: Math.min(...parts.map((box) => box.top)), bottom: Math.max(...parts.map((box) => box.bottom)),
          inner: el.getBoundingClientRect().height - parseFloat(style.borderBottomWidth) - parseFloat(style.paddingBottom) };
      });
      const count = (selector) => column.querySelectorAll(selector).length;
      const ids = [...document.querySelectorAll('[id]')].map((el) => el.id);
      const button = column.querySelector('[data-product-region="buy"] [data-product-form] [type="submit"]');
      return { blocks, h1: count('h1'), picker: count('.product-variant-picker,[data-product-region="picker"]'), buy: count('.product-buy-buttons,[data-product-region="buy"]'), form: count('[data-product-form]'), sticky: count('sticky-buy'),
        repeatedIds: [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))].filter((id) => document.querySelector(`.main-product [id="${CSS.escape(id)}"]`)),
        isSoldOut: !!column.querySelector('[data-product-region="buy"][data-sold-out]'), hasButton: !!button && button.getBoundingClientRect().height > 0,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    },
    without: (html, name) => {
      const doc = parse(html);
      const column = doc.querySelector(COLUMN);
      if (!column) return html;
      blocksOf(column).filter((el) => nameOfBlock(el) === name).forEach((el) => el.remove());
      if (name === 'buy') column.querySelectorAll('sticky-buy').forEach((el) => el.remove());
      return `<!doctype html>${doc.documentElement.outerHTML}`;
    }
  };
  window.__shifts = [];
  try {
    new PerformanceObserver((list) => list.getEntries().forEach((entry) => window.__shifts.push({ value: entry.value,
      from: entry.sources.map((source) => source.node && (source.node.className || source.node.nodeName)).slice(0, 3) }))).observe({ type: 'layout-shift', buffered: true });
  } catch (error) { /* chỉ Chromium có layout-shift */ }
};

const QUIET_CSS = `shopify-accelerated-checkout, shopify-payment-terms, .shopify-payment-button { display: none !important }
  .site-header, sticky-buy, #preview-bar-iframe { visibility: hidden !important } *, *::before, *::after { caret-color: transparent !important }`;
const SHOPIFY_NOISE = /shopifycloud|\/cdn\/wpm|web-pixels|perf-kit|monorail|shop-js|shop\.app|hot-reload|checkouts\/|privacy-banner|webmcp|standard-actions|origin_trials|\/sf_private/;

/* ---------- Mở trang ---------- */
const openTarget = async ({ target, browserName, width, layout = '', params = {}, isScripted = true, blockFonts = false }) => {
  // .js của sản phẩm: trang rẻ để đăng nhập và lấy biến thể, trước khi gắn route
  const { browser, context, page } = await openPreview({ path: `/products/${target.handle}.js`, browserName, noPopup: true,
    viewport: { width, height: HEIGHTS[width] }, contextOptions: isScripted ? {} : { javaScriptEnabled: false } });
  const state = { browser, context, page, target, errors: [], ignored: 0, badResponses: [], sectionRequests: [], sectionPlan: [], moduleDelay: 0, blocked: '' };
  try {
    const productText = await page.evaluate(() => document.body.innerText);
    if (!productText.trim().startsWith('{')) throw new SetupError(`không đọc được /products/${target.handle}.js (sản phẩm chưa có?)`);
    state.product = JSON.parse(productText);
    if (isScripted) await context.addInitScript(installHelpers);
    const hidden = layout.startsWith('hide-') ? layout.slice(5) : '';
    if (hidden) {
      state.helper = await context.newPage(); // trang trống: chỉ để sửa HTML bằng DOMParser
      await state.helper.goto('about:blank');
      await state.helper.evaluate(installHelpers);
    }
    state.edit = (html) => (hidden ? state.helper.evaluate(([text, name]) => window.__pb.without(text, name), [html, hidden]) : html);
    if (blockFonts) await context.route((url) => /\.woff2?$/.test(url.pathname), (route) => route.abort());
    await context.route((url) => url.pathname.endsWith('/main-product.js'), async (route) => {
      if (state.moduleDelay) await new Promise((done) => setTimeout(done, state.moduleDelay));
      await route.continue().catch(() => {});
    });
    await context.route((url) => url.searchParams.has('section_id') && url.searchParams.has('option_values'), async (route) => {
      const url = new URL(route.request().url());
      if (target.view) url.searchParams.set('view', target.view);
      state.sectionRequests.push(url.searchParams.get('option_values'));
      const { delay = 0, status = 200 } = state.sectionPlan.shift() || {};
      if (delay) await new Promise((done) => setTimeout(done, delay));
      try {
        if (status !== 200) return await route.fulfill({ status, contentType: 'text/html', body: 'qa error' });
        if (!hidden) return await route.continue({ url: url.href });
        const response = await route.fetch({ url: url.href });
        return await route.fulfill({ response, body: await state.edit(await response.text()) });
      } catch (error) { return undefined; } // request đã bị trang hủy
    });
    if (hidden) await page.route((url) => url.pathname === `/products/${target.handle}` && !url.searchParams.has('section_id'), async (route) => {
      if (!route.request().isNavigationRequest()) return route.continue();
      const response = await route.fetch();
      return route.fulfill({ response, body: await state.edit(await response.text()) });
    });
    page.on('console', (message) => {
      if (message.type() !== 'error') return;
      const text = `${message.text()} @ ${message.location().url}`;
      if (SHOPIFY_NOISE.test(text)) state.ignored += 1; else state.errors.push(text);
    });
    page.on('pageerror', (error) => { if (SHOPIFY_NOISE.test(error.stack || '')) state.ignored += 1; else state.errors.push(`pageerror: ${error.message}`); });
    page.on('response', (response) => {
      if (response.status() === 429) state.blocked = response.url();
      else if (response.status() >= 400 && !SHOPIFY_NOISE.test(response.url())) state.badResponses.push(`${response.status()} ${response.url()}`);
    });
    const response = await safeGoto(page, urlOf(target, params), { waitUntil: 'load' });
    if (response.status() !== 200) throw new SetupError(`HTTP ${response.status()} ${page.url()}`);
    if (!(await page.locator('.main-product__info').count())) throw new SetupError(`không có .main-product__info ở ${page.url()}`);
    return state;
  } catch (error) {
    await browser.close();
    throw error;
  }
};
const guardBlocked = (state) => { if (state.blocked) check429(429, state.blocked); };
const checkClean = (state, label) => {
  guardBlocked(state);
  check(`${label}: 0 lỗi console, pageerror`, !state.errors.length, state.errors.slice(0, 4));
  check(`${label}: 0 phản hồi 4xx, 5xx`, !state.badResponses.length, state.badResponses.slice(0, 4));
  if (state.ignored) info(`${label}: bỏ qua ${state.ignored} dòng log của Shopify`);
};
const fetchText = async (state, url) => {
  const response = await safeRequest(state.context.request, 'get', url);
  if (!response.ok()) throw new SetupError(`HTTP ${response.status()} ${url}`);
  return response.text();
};
/** URL section mà JS của trang sẽ gọi cho một lựa chọn */
const sectionUrlOf = async (state, values) => {
  const url = new URL(await state.page.evaluate(() => document.querySelector('[data-main-product]').dataset.sectionUrl), STORE);
  url.searchParams.set('option_values', values);
  if (state.target.view) url.searchParams.set('view', state.target.view);
  if (!QA_BASE) url.searchParams.set('preview_theme_id', THEME_ID);
  return url.href;
};

/* ---------- capture, compare ---------- */
const snapshot = async (state, width) => {
  const { page } = state;
  await page.addStyleTag({ content: QUIET_CSS });
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await settle(page);
  const geometry = await page.evaluate(() => window.__pb.geometry());
  const cls = await page.evaluate(() => (PerformanceObserver.supportedEntryTypes || []).includes('layout-shift') ? window.__shifts.reduce((sum, shift) => sum + shift.value, 0) : null);
  const shot = await page.locator('.main-product__info').screenshot({ animations: 'disabled' });
  return { width, geometry, cls, shot, isOld: await page.evaluate(() => window.__pb.isOldCode()) };
};
const HTML_PAGES = ['qa-sold-out', 'qa-over-250', 'qa-no-media', 'qa-missing-combo', 'qa-stock-states'];
const MAX_HTML_VARIANTS = 6;
const htmlPages = async (browserName, width, handles) => {
  const result = {};
  let isOld = false;
  for (const handle of handles) {
    const state = await openTarget({ target: { handle, view: '' }, browserName, width });
    try {
      isOld = await state.page.evaluate(() => window.__pb.isOldCode());
      const add = async (key, url) => {
        const html = await fetchText(state, url);
        result[key] = await state.page.evaluate((text) => window.__pb.canonical(text), html);
      };
      const variants = state.product.variants.length > MAX_HTML_VARIANTS ? state.product.variants.slice(0, 1) : state.product.variants;
      for (const variant of variants) await add(`${handle} ${variant.title}`, urlOf(state.target, { variant: variant.id }));
      if (handle === 'qa-missing-combo') {
        const groups = await state.page.evaluate(() => window.__pb.picker());
        await add(`${handle} (Black, L: không có biến thể)`, await sectionUrlOf(state, groups.map((group) => group[group.length - 1].value).join()));
      }
    } finally { await state.browser.close(); }
  }
  return { isOld, pages: result };
};
const PIXEL_TOLERANCE = 8; // khử răng cưa giữa hai lần vẽ
const pixelDifference = async (context, before, after) => {
  const page = await context.newPage();
  const result = await page.evaluate(async ([first, second, tolerance]) => {
    const read = async (data) => {
      const image = new Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height });
      const drawing = canvas.getContext('2d');
      drawing.drawImage(image, 0, 0);
      return { size: `${image.width}x${image.height}`, pixels: drawing.getImageData(0, 0, image.width, image.height).data };
    };
    const [a, b] = [await read(first), await read(second)];
    if (a.size !== b.size) return { size: [a.size, b.size], ratio: 1 };
    let different = 0;
    for (let i = 0; i < a.pixels.length; i += 4) if ([0, 1, 2].some((c) => Math.abs(a.pixels[i + c] - b.pixels[i + c]) > tolerance)) different += 1;
    return { size: [a.size, b.size], ratio: different / (a.pixels.length / 4) };
  }, [before.toString('base64'), after.toString('base64'), PIXEL_TOLERANCE]);
  await page.close();
  return result;
};
const requireVersion = (mode, isOld) => {
  if (mode === 'capture' && !isOld) throw new SetupError('trang đang chạy code MỚI (không còn .product-info): số gốc phải lấy trước khi đổi code');
  if (mode === 'compare' && isOld && !options['allow-old']) throw new SetupError('trang còn chạy code CŨ: so lúc này sẽ đạt giả. Đo nhiễu thì thêm --allow-old');
};
const compareGeometry = (before, after, label) => {
  const names = (parts) => parts.map((part) => part.text);
  const missing = names(before.parts).filter((text) => !names(after.parts).includes(text));
  const added = names(after.parts).filter((text) => !names(before.parts).includes(text));
  check(`${label}: cùng ${before.parts.length} phần tử nhìn thấy, cùng thứ tự`, names(before.parts).join('\n') === names(after.parts).join('\n'), { missing, added, count: [before.parts.length, after.parts.length] });
  const moved = before.parts.map((part, index) => ({ part, now: after.parts[index] })).filter(({ part, now }) => now && now.text === part.text)
    .map(({ part, now }) => ({ text: part.text, by: ['x', 'y', 'w', 'h'].map((side) => +(now[side] - part[side]).toFixed(2)) }))
    .filter(({ by }) => by.some((offset) => Math.abs(offset) > MAX_OFFSET));
  check(`${label}: mọi toạ độ lệch ≤ ${MAX_OFFSET} px`, !moved.length, { count: moved.length, first: moved.slice(0, 4) });
  const column = ['x', 'y', 'w', 'h'].map((side) => +(after.column[side] - before.column[side]).toFixed(2));
  check(`${label}: khung cột không đổi`, column.every((offset) => Math.abs(offset) <= MAX_OFFSET), column);
  info(`${label}: số node trong cột ${before.nodes} → ${after.nodes}`);
};
const runHtml = async (mode, browserName, width, before) => {
  const now = await htmlPages(browserName, width, options.product ? [options.product] : HTML_PAGES);
  requireVersion(mode, now.isOld);
  if (mode === 'capture') {
    Object.keys(now.pages).forEach((key) => check(`lưu HTML ${key}`, (now.pages[key] || []).length > 0));
    return now;
  }
  Object.keys(before.pages).forEach((key) => {
    const [old, lines] = [before.pages[key], now.pages[key] || []];
    const at = old.findIndex((line, index) => line !== lines[index]);
    check(`HTML ${key} như bản trước`, at < 0 && lines.length === old.length, { line: at, before: old.slice(at, at + 3), after: lines.slice(at, at + 3) });
  });
  return null;
};
const runBaseline = async (mode, browserName, width, name, dir) => {
  const file = path.join(dir, `${browserName}-${width}-${name}.json`);
  const picture = file.replace(/json$/, 'png');
  const hasBaseline = fs.existsSync(file);
  if (mode === 'capture' && hasBaseline && !options.force) throw new SetupError(`đã có ${file}; ghi đè thì thêm --force`);
  if (mode === 'compare' && !hasBaseline) throw new SetupError(`chưa có số gốc ${file}`);
  const before = hasBaseline ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
  const save = (data) => { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(file, JSON.stringify({ at: new Date().toISOString(), store: STORE, ...data }, null, 1)); };

  if (name === 'html') {
    const captured = await runHtml(mode, browserName, width, before);
    if (captured) save(captured);
    return;
  }
  const target = { ...pageOf(name), ...(options.product ? { handle: options.product } : {}) };
  const state = await openTarget({ target, browserName, width });
  try {
    const { shot, ...now } = await snapshot(state, width);
    requireVersion(mode, now.isOld);
    if (mode === 'capture') {
      save(now);
      fs.writeFileSync(picture, shot);
      check(`lưu ${file} (${now.geometry.parts.length} phần tử, ${now.geometry.nodes} node, CLS ${now.cls === null ? 'không đo được' : now.cls.toFixed(4)})`, now.geometry.parts.length > 0);
      return;
    }
    const label = `${name} ${width}`;
    compareGeometry(before.geometry, now.geometry, label);
    const pixels = await pixelDifference(state.context, fs.readFileSync(picture), shot);
    fs.writeFileSync(picture.replace(/png$/, 'after.png'), shot);
    check(`${label}: ảnh khác ≤ ${MAX_PIXELS * 100}% (${(pixels.ratio * 100).toFixed(3)}%)`, pixels.ratio <= MAX_PIXELS, pixels);
    if (now.cls === null) skip(`${label}: CLS, ${browserName} không có layout-shift`);
    else check(`${label}: CLS lúc tải ${before.cls.toFixed(4)} → ${now.cls.toFixed(4)}`, now.cls <= before.cls + MAX_CLS);
    checkClean(state, label);
  } finally { await state.browser.close(); }
};

/* ---------- behave: thao tác chung ---------- */
const PICKER = '.main-product__info [data-product-region="picker"]';
const readPicker = (state) => state.page.evaluate(() => window.__pb.picker());
const chosen = (groups) => groups.map((group) => (group.find((radio) => radio.isOn) || {}).value);
const variantOf = async (state, values) => {
  // giá trị option → nhãn → biến thể trong /products/<handle>.js, độc lập với mã đang thử
  const labels = await state.page.evaluate((list) => list.map((value) => {
    const label = document.querySelector(`[data-option-input][value="${value}"]`).labels[0];
    const own = [...label.childNodes].filter((node) => node.nodeType === 3).map((node) => node.data).join('').trim();
    return own || label.querySelector('.visually-hidden').textContent.trim(); // ô màu: tên nằm trong chữ ẩn
  }), values);
  return state.product.variants.find((variant) => variant.options.every((option, index) => option === labels[index]));
};
const clickRadio = (state, id) => state.page.locator(`${PICKER} label[for="${id}"]`).click();
const waitIdle = async (state) => {
  await state.page.waitForFunction(() => !document.querySelector('.main-product__info').hasAttribute('aria-busy'), null, { timeout: 15000 });
  await settle(state.page, '.main-product__info');
};
const waitSection = (state, values) => state.page.waitForResponse((item) => new URL(item.url()).searchParams.get('option_values') === values.join(), { timeout: 20000 });
const choose = async (state, radio, values) => {
  const response = waitSection(state, values);
  await clickRadio(state, radio.id);
  await response;
  await waitIdle(state);
  guardBlocked(state);
};
// Máy chủ in gì cho lựa chọn này. Tổ hợp không có biến thể thì chỉ hỏi được bằng option_values
const serverHtml = async (state, values, variant) => state.edit(await fetchText(state, variant ? urlOf(state.target, { variant: variant.id }) : await sectionUrlOf(state, values.join())));
const compareWithServer = async (state, label, values, hasChanged = true) => {
  const variant = await variantOf(state, values);
  const html = await serverHtml(state, values, variant);
  const [want, got] = await state.page.evaluate((text) => [window.__pb.regions(text), window.__pb.regions()], html);
  const kind = !variant ? 'không có biến thể' : variant.available ? 'còn hàng' : 'hết hàng';
  const tag = `${label} [${variant ? variant.title : values}, ${kind}]`;
  check(`${tag}: số vùng (${want.length})`, want.length === got.length, got.length);
  want.forEach((region, index) => {
    const now = got[index] || {};
    const wrong = Object.keys(region).filter((key) => region[key] !== now[key]);
    check(`${tag}: vùng ${index + 1} ${region.region} ${region.block}`, !wrong.length, wrong.map((key) => ({ key, want: region[key], got: now[key] })));
  });
  const shown = new URL(state.page.url()).searchParams.get('variant');
  if (variant && hasChanged) check(`${tag}: ?variant=`, shown === String(variant.id), shown);
  return kind;
};
/** Lượt chọn kế tiếp. Lấy giá trị bấm được cuối cùng để đi qua cả hết hàng lẫn tổ hợp không có. */
const planStep = (groups, step) => {
  let group = 0;
  let radio;
  if (groups.length === 1) {
    const rest = groups[0].filter((item) => !item.isOff);
    radio = rest[(rest.findIndex((item) => item.isOn) + rest.length - 1) % rest.length];
  } else {
    group = step % 2 === 0 ? groups.length - 1 : 0;
    radio = groups[group].filter((item) => !item.isOff && !item.isOn).pop();
  }
  return { group, radio, values: chosen(groups).map((value, index) => (index === group && radio ? radio.value : value)) };
};
const MIDDLE_STEPS = 3;
const requirePicker = (groups) => { if (!groups.length || groups.every((group) => group.length < 2)) throw new SetupError('ca này cần sản phẩm có nhiều biến thể và khối picker'); };

/* ---------- behave: từng việc ---------- */
const checkSpacing = (blocks) => {
  const filled = blocks.map((block, index) => ({ ...block, index })).filter((block) => block.hasContent);
  const gaps = filled.slice(1).map((block, index) => {
    const before = filled[index];
    const isSameRun = blocks.slice(before.index, block.index + 1).every((item) => item.isInfo);
    return { pair: `${before.name} > ${block.name}`, gap: +(block.top - before.bottom).toFixed(2), min: isSameRun ? MIN_INFO_GAP : MIN_GAP };
  });
  const small = gaps.filter((item) => item.gap < item.min - 0.02); // sai số làm tròn
  check(`khoảng cách ≥ ${MIN_GAP} px (cùng cụm info ≥ ${MIN_INFO_GAP})`, !small.length, small);
  info(`khoảng cách: ${gaps.map((item) => `${item.pair} ${item.gap}`).join(' · ')}`);
  const badLines = blocks.filter((block, index) => block.line !== !!(block.isInfo && blocks[index + 1] && !blocks[index + 1].isInfo)).map((block) => block.name);
  check('mỗi cụm info một đường kẻ ở khối cuối, không có khi đứng cuối cột', !badLines.length, badLines);
  const tall = blocks.filter((block) => !block.hasContent && block.inner > MAX_OFFSET && EIGHT.includes(block.name)).map((block) => [block.name, block.inner]);
  check('khối trống cao 0', !tall.length, tall);
};
const checkOrder = (order, names) => {
  const isOptional = (name) => !EIGHT.includes(name) || name === 'description'; // có thể không in gì khi thiếu dữ liệu
  let at = 0;
  names.forEach((name) => {
    while (at < order.length && order[at] !== name && isOptional(order[at])) at += 1;
    at = order[at] === name ? at + 1 : Infinity;
  });
  check('đúng thứ tự khối trong JSON', at <= order.length && order.slice(at).every(isOptional), { json: order, page: names });
  if (names.length < order.length) info(`khối không in gì: ${order.length - names.length}`);
};
const behaviours = {
  frame: async (state, layout, width) => {
    const order = expectedOrder(state.target, layout);
    await state.page.addStyleTag({ content: QUIET_CSS });
    await settle(state.page);
    const frame = await state.page.evaluate(() => window.__pb.frame());
    checkOrder(order, frame.blocks.map((block) => block.name));
    const has = (name) => (order.includes(name) ? 1 : 0);
    check(`${has('title')} h1, ${has('picker')} picker, ${has('buy')} khối mua, ${has('buy')} form mua, ${has('buy')} sticky-buy`,
      frame.h1 === has('title') && frame.picker === has('picker') && frame.buy === has('buy') && frame.form === has('buy') && frame.sticky === has('buy'),
      { h1: frame.h1, picker: frame.picker, buy: frame.buy, form: frame.form, sticky: frame.sticky });
    check('0 id trùng', !frame.repeatedIds.length, frame.repeatedIds);
    if (has('buy') && !frame.isSoldOut) check('nút mua nhìn thấy', frame.hasButton);
    check(`không cuộn ngang ở ${width}`, frame.overflow <= 0, frame.overflow);
    checkSpacing(frame.blocks);
  },

  change: async (state) => {
    const start = await readPicker(state);
    requirePicker(start);
    const first = chosen(start);
    const seen = new Set([await compareWithServer(state, 'lúc tải', first, false)]);
    let requests = 0;
    const go = async (radio, values, label) => {
      await choose(state, radio, values);
      requests += 1;
      seen.add(await compareWithServer(state, label, values));
    };
    const steps = start.length === 1 ? start[0].filter((radio) => !radio.isOff).length - 1 : MIDDLE_STEPS;
    for (let step = 0; step < steps; step += 1) {
      const { radio, values } = planStep(await readPicker(state), step);
      if (radio) await go(radio, values, `lần ${step + 1}`);
    }
    for (let group = start.length - 1; group >= 0; group -= 1) {
      const now = await readPicker(state);
      const radio = now[group].find((item) => item.value === first[group]);
      if (!radio.isOn) await go(radio, chosen(now).map((value, index) => (index === group ? radio.value : value)), 'về lại');
    }
    check('về đúng lựa chọn ban đầu', chosen(await readPicker(state)).join() === first.join());
    check(`mỗi lần đổi một request (${requests})`, state.sectionRequests.length === requests, state.sectionRequests);
    if (state.product.variants.some((variant) => !variant.available)) check('có đi qua biến thể hết hàng', seen.has('hết hàng'), [...seen]);
    if (!seen.has('không có biến thể')) info('chưa đi qua tổ hợp không có biến thể (dùng --product=qa-missing-combo)');
  },

  fast: async (state) => {
    const burst = async (label) => {
      const groups = await readPicker(state);
      requirePicker(groups);
      const values = chosen(groups);
      const last = groups.length - 1;
      const other = (group) => [group, groups[group].filter((radio) => !radio.isOff && !radio.isOn).pop()];
      const back = [last, groups[last].find((radio) => radio.isOn)];
      const moves = [other(last), last ? other(0) : back, last ? back : other(0)];
      if (moves.some(([, radio]) => !radio)) throw new SetupError('không đủ giá trị bấm được cho ba lần đổi');
      moves.forEach(([group, radio]) => { values[group] = radio.value; });
      const response = waitSection(state, values);
      for (const [, radio] of moves) await clickRadio(state, radio.id);
      await response;
      await waitIdle(state);
      await state.page.waitForTimeout(900); // câu trả lời đến muộn của hai lần đầu sẽ rơi vào đây
      const now = chosen(await readPicker(state));
      check(`${label}: còn lựa chọn cuối`, now.join() === values.join(), now);
      await compareWithServer(state, label, values);
    };
    await burst('module trễ 2 s, đổi 3 lần');
    state.sectionPlan = [{ delay: 700 }, { delay: 400 }, { delay: 50 }];
    await burst('trả lời ngược thứ tự, đổi 3 lần');
  },

  error: async (state) => {
    const groups = await readPicker(state);
    requirePicker(groups);
    const { radio, values } = planStep(groups, 0);
    state.sectionPlan = [{ status: 500 }];
    await choose(state, radio, values);
    const status = await state.page.evaluate(() => { const el = document.querySelector('[data-status]'); return { said: el.textContent, want: el.dataset.error }; });
    check('lỗi 500: về lựa chọn cũ', chosen(await readPicker(state)).join() === chosen(groups).join());
    check('lỗi 500: có câu báo', !!status.said && status.said === status.want, status);
    // lỗi do chính ca này gây ra
    state.errors = state.errors.filter((text) => !/500/.test(text));
    state.badResponses = state.badResponses.filter((text) => !(text.startsWith('500') && text.includes('option_values')));
    await choose(state, radio, values);
    await compareWithServer(state, 'thử lại sau lỗi', values);
  },

  reload: async (state) => {
    const html = await state.edit(await fetchText(state, urlOf(state.target)));
    const groups = await readPicker(state);
    requirePicker(groups);
    const first = planStep(groups, 0);
    await choose(state, first.radio, first.values);
    await state.page.evaluate((text) => {
      const fresh = new DOMParser().parseFromString(text, 'text/html').querySelector('[data-main-product]').closest('.shopify-section');
      const host = document.querySelector('[data-main-product]').closest('.shopify-section');
      for (let i = 0; i < 3; i += 1) {
        host.dispatchEvent(new CustomEvent('shopify:section:unload', { bubbles: true }));
        host.replaceChildren(...document.importNode(fresh, true).childNodes);
        host.dispatchEvent(new CustomEvent('shopify:section:load', { bubbles: true }));
      }
    }, html);
    state.sectionRequests.length = 0;
    const { radio, values } = planStep(await readPicker(state), 0);
    await choose(state, radio, values);
    await state.page.waitForTimeout(500); // request thừa của listener bị nhân đôi
    check('section:load 3 lần: 1 lần đổi = 1 request', state.sectionRequests.length === 1, state.sectionRequests);
    await compareWithServer(state, 'sau section:load', values);
  },

  cart: async (state) => {
    const cart = async () => JSON.parse(await fetchText(state, `${STORE}/cart.js`));
    await state.context.clearCookies({ name: 'cart' }); // giỏ riêng, không chạm giỏ của phiên đã lưu
    const variant = [...state.product.variants].reverse().find((item) => item.available);
    if (!variant) throw new SetupError('cần sản phẩm có biến thể còn hàng');
    await safeGoto(state.page, urlOf(state.target, { variant: variant.id }), { waitUntil: 'load' });
    check('giỏ trống trước khi thử', (await cart()).item_count === 0);
    try {
      const added = state.page.waitForResponse((item) => /\/cart\/add(\.js)?$/.test(new URL(item.url()).pathname), { timeout: 20000 }).catch(() => null);
      await state.page.locator('[data-product-region="buy"] [data-product-form] [type="submit"]:visible').first().click({ timeout: 5000 });
      if (!(await added)) throw new Error('không thấy request /cart/add');
      await state.page.waitForLoadState('load');
      const items = (await cart()).items.map((item) => `${item.variant_id} x${item.quantity}`);
      check(`Add to cart thêm biến thể đang chọn (${variant.title})`, items.join() === `${variant.id} x1`, items);
    } catch (error) {
      check('Add to cart gửi được', false, error.message.split('\n')[0]);
    } finally {
      await safeRequest(state.context.request, 'post', `${STORE}/cart/clear.js`);
      check('giỏ đã dọn', (await cart()).item_count === 0);
    }
  },

  app: async (state) => {
    requirePicker(await readPicker(state));
    const total = await state.page.evaluate(() => {
      const column = document.querySelector('.main-product__info');
      const app = Object.assign(document.createElement('div'), { className: 'shopify-block shopify-app-block', textContent: 'QA app' });
      column.querySelector('[data-product-region="info"]').after(app);
      window.__kept = [app, ...column.querySelectorAll('.b-custom-liquid')];
      window.__places = window.__kept.map((node) => [...column.children].indexOf(node));
      return window.__kept.length;
    });
    check('có khối app chèn tay và ≥ 2 custom-liquid', total >= 3, total);
    for (let step = 0; step < 2; step += 1) {
      const { radio, values } = planStep(await readPicker(state), step);
      await choose(state, radio, values);
      const kept = await state.page.evaluate(() => {
        const column = document.querySelector('.main-product__info');
        return { isSame: window.__kept.every((node) => node.isConnected), hasPlaces: window.__kept.map((node) => [...column.children].indexOf(node)).join() === window.__places.join(),
          count: column.querySelectorAll('.b-custom-liquid,.shopify-app-block').length };
      });
      check(`đổi lần ${step + 1}: vẫn cùng node, cùng chỗ`, kept.isSame && kept.hasPlaces && kept.count === total, kept);
      await compareWithServer(state, `đổi lần ${step + 1}`, values);
    }
    skip('app thật trong theme editor: chờ người');
  },

  sticky: async (state, layout) => {
    const { page } = state;
    const order = expectedOrder(state.target, layout);
    const bars = await page.locator('.main-product__info sticky-buy').count();
    if (!order.includes('buy')) { check('không có nút mua thì không có thanh dính', bars === 0); return; }
    check('một thanh dính', bars === 1);
    const becomes = (test) => page.waitForFunction(test, null, { timeout: 5000 }).then(() => true, () => false);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    check('cuộn qua nút mua thì thanh hiện', await becomes(() => document.querySelector('sticky-buy').hasAttribute('data-visible')));
    await settle(page, 'sticky-buy');
    const opener = page.locator('sticky-buy [data-sticky-options]');
    if (!order.includes('picker')) { check('không có picker thì ẩn nút đổi lựa chọn', !(await opener.isVisible())); return; }
    if (await opener.count()) {
      await opener.click();
      check('nút đổi lựa chọn đưa focus về picker', await becomes(() => !!document.activeElement.closest('[data-product-region="picker"]')));
      const { radio, values } = planStep(await readPicker(state), 0);
      await choose(state, radio, values);
      await compareWithServer(state, 'thanh dính sau khi đổi', values);
    }
    const target = await page.evaluate(() => {
      const button = document.querySelector('sticky-buy .sticky-buy__button');
      const id = button.getAttribute('form') || button.dataset.notifyTarget;
      return { id, isFound: !id || !!document.getElementById(id) };
    });
    check('nút của thanh trỏ đúng form', target.isFound, target);
  },

  nojs: async (state) => {
    const seen = await state.page.evaluate(() => {
      const column = document.querySelector('.main-product__info');
      const isShown = (el) => !!el && el.getBoundingClientRect().height > 1;
      const form = column.querySelector('[data-product-form]');
      return { title: isShown(column.querySelector('h1')), price: isShown(column.querySelector('.product-price, .b-product-price')), button: isShown(form && form.querySelector('[type="submit"]')),
        action: form && form.getAttribute('action'), select: isShown(form && form.querySelector('select[name="id"]')) };
    });
    check('tắt JS: đọc được tên và giá', seen.title && seen.price, seen);
    check('tắt JS: có nút mua, form gửi về /cart/add', seen.button && /\/cart\/add$/.test(seen.action || ''), seen);
    if (state.product.variants.length > 1) check('tắt JS: có ô chọn biến thể', seen.select, seen);
  },

  cls: async (state) => {
    if (!(await state.page.evaluate(() => (PerformanceObserver.supportedEntryTypes || []).includes('layout-shift')))) { skip('CLS: chỉ đo được ở Chromium'); return; }
    // chỉ đổi giữa các biến thể còn hàng: hết hàng thì giao diện đổi hình có chủ ý
    const nextAvailable = async (groups, group) => {
      for (const radio of groups[group].filter((item) => !item.isOn && !item.isOff)) {
        const values = chosen(groups).map((value, index) => (index === group ? radio.value : value));
        const variant = await variantOf(state, values);
        if (variant && variant.available) return { radio, values };
      }
      return null;
    };
    let changes = 0;
    for (let attempt = 0; attempt < 12 && changes < 3; attempt += 1) {
      const groups = await readPicker(state);
      requirePicker(groups);
      const next = await nextAvailable(groups, attempt % groups.length);
      if (!next) continue;
      await state.page.locator(`${PICKER} label[for="${next.radio.id}"]`).scrollIntoViewIfNeeded();
      if (!changes) await state.page.evaluate(() => { window.__shifts.length = 0; });
      await choose(state, next.radio, next.values);
      changes += 1;
    }
    if (changes < 3) throw new SetupError('cần sản phẩm có đủ biến thể còn hàng để đổi 3 lần');
    const shifts = await state.page.evaluate(() => window.__shifts);
    const total = shifts.reduce((sum, shift) => sum + shift.value, 0);
    check(`CLS khi đổi 3 lần ≤ ${MAX_CLS} (${total.toFixed(4)}, tính cả hadRecentInput)`, total <= MAX_CLS, shifts.slice(0, 4));
  }
};
const DEFAULT_PRODUCT = { cls: 'qa-missing-combo' };

const runBehave = async (browserName, width, name) => {
  const [action, layout = 'default'] = name.split(':');
  if (!behaviours[action]) throw new SetupError(`ca lạ: ${name}`);
  const handle = options.product || DEFAULT_PRODUCT[action];
  const target = { ...pageOf(layout), ...(handle ? { handle } : {}) };
  const state = await openTarget({ target, browserName, width, layout, isScripted: action !== 'nojs', blockFonts: action === 'cls' });
  try {
    if (await state.page.locator('.main-product__info .product-info').count()) throw new SetupError('trang còn chạy code CŨ');
    if (action === 'fast') {
      state.moduleDelay = 2000;
      await safeGoto(state.page, urlOf(target), { waitUntil: 'load' });
    }
    await behaviours[action](state, layout, width);
    // tập font bị chặn có chủ ý ở ca cls: trình duyệt ghi ERR_FAILED
    if (action === 'cls') state.errors = state.errors.filter((text) => !/\.woff2?/.test(text));
    checkClean(state, name);
  } finally { await state.browser.close(); }
};

/* ---------- selftest: máy chủ tĩnh ---------- */
const STATIC_VALUES = [{ Black: '11', Red: '12' }, { S: '21', M: '22', L: '23' }];
const STATIC_VARIANTS = [['Black', 'S', 900, true], ['Black', 'M', 950, false], ['Red', 'S', 700, false], ['Red', 'M', 750, true], ['Red', 'L', 800, true]]
  .map(([color, size, price, available], index) => ({ id: 101 + index, title: `${color} / ${size}`, options: [color, size], price, available }));
const staticVariants = (url) => STATIC_VARIANTS.map((variant) => ({ ...variant, available: variant.available || url.pathname.includes('qa-missing-combo') }));
const STATIC_CSS = (kind) => `body{margin:0;font:16px/24px Arial}p,h1,h2{margin:0}h1{font-size:28px;line-height:36px}fieldset{border:0;margin:0 0 24px;padding:0}
  .visually-hidden{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.main-product{padding:24px 16px}.spacer{height:2000px}
  .name{margin-bottom:8px}.product-info__title,.b-product-title__heading{margin-bottom:16px}.product-info__tax,.b-product-price__tax{margin-top:${kind === 'shift' ? 17 : 16}px}.stock{margin-top:12px}
  .product-info{padding-bottom:24px;margin-bottom:32px;border-bottom:1px solid #ccc}.b-product-description,.b-custom-liquid,.shopify-app-block{margin-top:24px}
  .main-product__info>:where([data-product-region=info]:not(:empty))~[data-product-region=info]:not(:empty){margin-top:8px}
  .main-product__info>:not([data-status],[data-product-region=info],:has(>[data-product-region=picker]))+:is(.shopify-block,[data-product-region=info]){margin-top:24px}
  .main-product__info>[data-product-region=info]:has(+:not([data-product-region=info])){margin-bottom:32px;padding-bottom:24px;border-bottom:1px solid #ccc}
  .main-product__info>[data-status]:first-child+*{margin-top:0}
  sticky-buy{position:fixed;inset:auto 0 0;background:#fff;visibility:hidden}sticky-buy[data-visible]{visibility:visible}`;
const staticInfo = (name, title, variant, isFirst) => ({
  vendor: '<p class="b-product-vendor__name name">Acme</p>',
  badges: variant && !variant.available ? '<p>Sold out badge</p>' : '',
  title: isFirst ? '<h1 class="b-product-title__heading">QA &amp; dress</h1>' : '',
  price: variant ? `<div class="product-price">$${variant.price}</div><p class="b-product-price__tax">Tax included</p>` : '<p class="b-product-price__unavailable">Unavailable</p>',
  stock: variant ? `<p class="stock">Stock ${title}</p>` : ''
})[name];
const staticPicker = (chosenValues, variant) => `<div class="product-variant-picker" data-product-region="picker" data-variant-id="${variant ? variant.id : ''}">
  ${STATIC_VALUES.map((group, at) => `<fieldset><legend>Option ${at + 1}</legend>${Object.entries(group).map(([label, value], i) => `<input class="visually-hidden" type="radio" id="o-${at}-${i}"
    name="option-${at + 1}" value="${value}" form="F" data-option-input ${chosenValues[at] === label ? 'checked' : ''}><label for="o-${at}-${i}">${label}</label> `).join('')}</fieldset>`).join('')}</div>`;
const staticBuy = (title, variant, kind) => {
  const off = variant && variant.available ? '' : 'disabled';
  return `<div class="product-buy-buttons" data-product-region="buy" ${off && 'data-sold-out'}>
    <form id="F" action="/cart/add" method="post" data-product-form>${variant ? `<input type="hidden" name="id" value="${variant.id}">` : ''}
    <noscript><select name="id">${STATIC_VARIANTS.map((item) => `<option value="${item.id}">${item.title}</option>`).join('')}</select></noscript>
    ${kind === 'nobuy' ? '' : `<button type="submit" ${off}>Add to cart</button>`}</form></div>
    <sticky-buy><div data-product-region="sticky"><p>$${variant ? variant.price : ''}</p><button type="button" data-sticky-options>${title}</button>
    <button type="submit" form="F" class="sticky-buy__button">Add</button></div><script type="module" src="/a/sticky-buy.js"></script></sticky-buy>`;
};
// Thẻ bọc của Shopify. Bản lặp: main-product.liquid bỏ hết ruột; bản 'repeat' in lại cả khối, 'leftover' còn thẻ gốc của khối
const staticWrapped = (id, html, isFirst, kind) => {
  const leftover = html.match(/^<div class="([\w-]+)"/)[1];
  const repeated = { repeat: html, leftover: `<div class="${leftover}"></div>` }[kind] || '';
  return `<div id="shopify-block-AStaticHash1__${id}" class="shopify-block">${isFirst ? html : repeated}</div>`;
};
const staticBlock = (id, name, index, chosenValues, variant, kind, isFirst) => {
  const title = chosenValues.join(' / ');
  if (INFO.includes(name)) return `<div class="b-product-${name}" data-product-region="info">${staticInfo(name, title, variant, isFirst)}</div>`;
  if (name === 'picker') return staticWrapped(id, staticPicker(chosenValues, variant), isFirst, kind);
  if (name === 'buy') return staticWrapped(id, staticBuy(title, variant, kind), isFirst, kind);
  if (name === 'custom') return `<div class="b-custom-liquid"><p>custom ${index}</p></div>`;
  return '<div class="b-product-description"><p>A description that is long enough to wrap on a narrow phone screen, twice.</p></div>';
};
/** Khối đang hiện của một bố cục: [id trong JSON, tên]. Bản 'lost' mất khối mua cuối, bản 'swapped' đảo hai khối picker, mua cuối */
const staticBlocks = (layout, kind) => {
  if (!LAYOUTS[layout]) return EIGHT.map((name) => [name === 'buy' ? 'buy_buttons' : name, name]);
  const { blocks, block_order: order } = fixtureJson(layout).sections.main;
  const list = order.filter((id) => !blocks[id].disabled).map((id) => [id, nameOf(blocks[id].type)]);
  const last = list.map(([, name]) => name).lastIndexOf('buy');
  if (kind === 'lost') list.splice(last, 1);
  if (kind === 'swapped') list.splice(last - 1, 2, list[last], list[last - 1]);
  return list;
};
const staticColumn = (blocks, chosenValues, variant, kind) => {
  const names = blocks.map(([, name]) => name);
  const parts = blocks.map(([id, name], index) => staticBlock(id, name, index, chosenValues, variant, kind, names.indexOf(name) === index));
  if (kind !== 'old') return parts.join('\n');
  const inside = parts.slice(0, INFO.length).map((html) => html.replace(/^<div[^>]*>|<\/div>$/g, '')).join('')
    .replace('b-product-vendor__name', 'product-info__vendor').replace('b-product-title__heading', 'product-info__title')
    .replace('b-product-price__tax', 'product-info__tax').replace('b-product-price__unavailable', 'product-info__unavailable');
  return `<div class="product-info" data-product-region="info">${inside}</div>${parts.slice(INFO.length).join('\n')}`;
};
const staticSection = (url, kind) => {
  const layout = (url.searchParams.get('view') || '').replace('qa-blocks-', '');
  const variants = staticVariants(url);
  const ids = (url.searchParams.get('option_values') || '').split(',');
  const byId = variants.find((variant) => String(variant.id) === url.searchParams.get('variant')) || variants[0];
  const values = ids.length === 2 ? STATIC_VALUES.map((group, at) => Object.keys(group).find((label) => group[label] === ids[at])) : byId.options;
  const variant = variants.find((item) => item.options.join() === values.join());
  let column = staticColumn(staticBlocks(layout, kind), values, variant, kind);
  const isSection = url.searchParams.has('section_id');
  if (kind === 'price' && isSection) column = column.replace(/(class="product-price">)\$\d+/g, `$1$$${STATIC_VARIANTS[0].price}`);
  if (kind === 'jump' && isSection) column = column.replaceAll('Tax included</p>', 'Tax included<br><br><br><br></p>');
  return `<div class="shopify-section" id="shopify-section-main"><div class="main-product" data-main-product data-section-url="${url.pathname}?section_id=main"
    data-product-form-src="/a/product-form.js" data-product-card-src="/a/product-card.js" data-src="/a/main-product.js"><div class="main-product__info">
    <p class="visually-hidden" role="status" data-status data-loading="Loading" data-error="Error" data-soldout="Sold out"></p>${column}</div></div><script type="module" src="/a/main-product-loader.js"></script></div>`;
};
const startStaticServer = async (assets) => {
  const server = { kind: 'good', cart: [] };
  const handler = async (request, response) => {
    const url = new URL(request.url, 'http://127.0.0.1');
    const send = (body, type = 'text/html') => { response.writeHead(200, { 'content-type': `${type}; charset=utf-8` }); response.end(body); };
    const sendCart = () => send(JSON.stringify({ item_count: server.cart.length, items: server.cart }), 'application/json');
    if (url.pathname.startsWith('/a/')) return send(fs.readFileSync(path.join(assets, path.basename(url.pathname))), 'text/javascript');
    if (url.pathname === '/favicon.ico') return send('', 'image/x-icon');
    if (url.pathname === '/cart/clear.js') { server.cart = []; return sendCart(); }
    if (url.pathname === '/cart.js') return sendCart();
    if (url.pathname.startsWith('/cart/add')) {
      let body = '';
      for await (const chunk of request) body += chunk;
      const id = (body.match(/name="id"\s+(\d+)/) || body.match(/(?:^|&)id=(\d+)/) || [])[1];
      server.cart.push({ variant_id: Number(id), quantity: 1 });
      return send('<title>cart</title>ok');
    }
    if (url.pathname.endsWith('.js')) return send(JSON.stringify({ variants: staticVariants(url) }), 'text/javascript');
    if (url.searchParams.has('section_id')) return send(staticSection(url, server.kind));
    return send(`<!doctype html><html lang="en"><meta name="viewport" content="width=device-width"><title>x</title><style>${STATIC_CSS(server.kind)}</style><body>${staticSection(url, server.kind)}<div class="spacer">end</div></body></html>`);
  };
  const listener = http.createServer((request, response) => handler(request, response).catch((error) => { response.writeHead(500); response.end(error.message); }));
  await new Promise((done) => listener.listen(0, '127.0.0.1', done));
  return Object.assign(server, { base: `http://127.0.0.1:${listener.address().port}`, close: () => listener.close() });
};
const runSelf = (base, args) => new Promise((done) => {
  const child = spawn(process.execPath, [__filename, ...args], { env: { ...process.env, QA_BASE: base, QA_LOCAL_FILES: '' } });
  let text = '';
  child.stdout.on('data', (data) => { text += data; });
  child.stderr.on('data', (data) => { text += data; });
  child.on('close', (code) => done({ code, text }));
});
// [bản, tham số, mã thoát mong đợi, dòng phải thấy]
const selftestCases = (dir, browserName) => {
  const html = [dir, '--product=qa-missing-combo'];
  return [
    ['good', ['capture', '375', 'default', dir], 2, /code MỚI/],
    ['old', ['capture', '375', 'default', dir], 0],
    ['old', ['capture', '375', 'html', ...html], 0],
    ['old', ['compare', '375', 'default', dir], 2, /code CŨ/],
    ['old', ['compare', '375', 'default', dir, '--allow-old'], 0],
    ['good', ['compare', '375', 'default', dir], 0],
    ['good', ['compare', '375', 'html', ...html], 0],
    ['shift', ['compare', '375', 'default', dir], 1, /FAIL default 375: mọi toạ độ/],
    ['nobuy', ['compare', '375', 'default', dir], 1, /FAIL default 375: cùng .* phần tử/],
    ['nobuy', ['compare', '375', 'html', ...html], 1, /FAIL HTML/],
    ['good', ['behave', '375', 'change:default'], 0],
    ['price', ['behave', '375', 'change:default'], 1, /FAIL .*vùng \d info b-product-price/],
    ['nobuy', ['behave', '375', 'frame:default'], 1, /FAIL nút mua/],
    ['nobuy', ['behave', '375', 'cart:nopick'], 1, /FAIL Add to cart/],
    ...['frame', 'fast', 'error', 'reload', 'cart', 'sticky', 'nojs'].map((name) => ['good', ['behave', '375', `${name}:default`], 0]),
    ...Object.keys(LAYOUTS).map((name) => ['good', ['behave', '320', `frame:${name}`], 0]),
    ['lost', ['behave', '375', 'frame:twice'], 1, /FAIL đúng thứ tự khối/],
    ['swapped', ['behave', '375', 'frame:twice'], 1, /FAIL đúng thứ tự khối/],
    ['repeat', ['behave', '375', 'frame:twice'], 1, /FAIL 1 h1, 1 picker/],
    ['leftover', ['behave', '375', 'frame:twice'], 1, /FAIL 1 h1, 1 picker/],
    ...['order', 'bare', 'nobuy', 'twice', 'hide-price'].map((name) => ['good', ['behave', '1440', `change:${name}`], 0]),
    ['good', ['behave', '375', 'app:app'], 0],
    ['good', ['behave', '375', 'cart:nopick'], 0],
    ['good', ['behave', '375', 'sticky:nopick'], 1, /FAIL không có picker thì ẩn/], // trang tĩnh cố ý không có luật ẩn nút
    ['good', ['behave', '375', 'cls:default'], 0],
    ...(browserName === 'chromium' ? [['jump', ['behave', '375', 'cls:default'], 1, /FAIL CLS/]] : []),
    ...EIGHT.map((name) => ['good', ['behave', '375', `frame:hide-${name}`], 0])
  ];
};
const selftest = async (browserName, only) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'product-blocks-'));
  writeFixtures(path.join(root, 'templates'));
  const blocks = Object.fromEntries(EIGHT.map((name) => [name, { type: typeOf(name) }]));
  fs.writeFileSync(path.join(root, 'templates', 'product.json'), JSON.stringify({ sections: { main: { type: 'main-product', blocks, block_order: EIGHT } } }));
  const theme = path.resolve(options.root || (fs.existsSync(DRAFT) ? DRAFT : REPO));
  const server = await startStaticServer(path.join(theme, 'assets'));
  info(`JS của ${theme}, ${browserName}`);
  const cases = selftestCases(path.join(root, 'before'), browserName).filter(([kind, args]) => !only || `${kind} ${args.join(' ')}`.includes(only));
  for (const [kind, [mode, width, name, ...rest], code, pattern] of cases) {
    server.kind = kind;
    server.cart = [];
    const result = await runSelf(server.base, [mode, browserName, width, name, ...rest, `--root=${root}`]);
    const isOk = result.code === code && (!pattern || pattern.test(result.text));
    check(`bản ${kind}: ${mode} ${width} ${name} → mã ${code}`, isOk, { code: result.code });
    if (!isOk) console.log(result.text.split('\n').filter((line) => !line.startsWith('PASS')).join('\n').slice(0, 1800));
    if (name.startsWith('cart:')) check('  giỏ tĩnh trống sau ca', server.cart.length === 0);
  }
  server.close();
  fs.rmSync(root, { recursive: true, force: true });
};

/* ---------- Dòng lệnh ---------- */
const main = async () => {
  const [mode, browserName, width, name, dir] = positional;
  if (mode === 'fixtures' && browserName) { writeFixtures(path.resolve(browserName)); info(`đã ghi ${Object.keys(LAYOUTS).length} fixture vào ${path.resolve(browserName)}`); return; }
  if (mode === 'selftest') { await selftest(browserName || 'chromium', options.only); return; }
  if (!['capture', 'compare', 'behave'].includes(mode) || !['chromium', 'firefox', 'webkit'].includes(browserName) || !HEIGHTS[width] || !name) {
    throw new SetupError('cách chạy: <capture|compare|behave> <chromium|firefox|webkit> <320|375|768|1440> <ca> [thư mục]; xem đầu file');
  }
  if (mode === 'behave') await runBehave(browserName, Number(width), name);
  else await runBaseline(mode, browserName, Number(width), name, path.resolve(dir || path.join(__dirname, '.state', 'f12-before')));
};
main().then(() => {
  console.log(`FAILED ${failed}`);
  process.exit(failed ? 1 : 0);
}, (error) => {
  console.log(`FAILED ${failed} · KHÔNG CHẠY HẾT: ${error.message}`);
  process.exit(2);
});
