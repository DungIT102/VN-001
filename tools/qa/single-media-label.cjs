/**
 * single-media-label.cjs - FIX-74: một media thì slide không mang role/aria-roledescription/aria-label; banner một slide không là region.
 * Chạy từ gốc repo (script tìm tools/qa/preview.cjs theo thư mục hiện tại):
 *   node tools/qa/single-media-label.cjs <ca,ca> [thư mục bản cũ (nháp fix74)]
 * Ca KHÔNG cần cửa hàng:
 *   strings   (chỉ chạy khi còn thư mục nháp: tham số 2 chứa before/, blocks/, sections/) chạy chuỗi append của bản cũ và bản mới với count 1, 2, 3: ≥ 2 phải giống từng ký tự (N2), 1 phải sạch (N1)
 *   selftest  thử chính bộ kiểm trên trang tĩnh: HTML đúng phải PASS, HTML bản cũ phải FAIL
 * Ca cần cửa hàng (QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... trong môi trường):
 *   single    sản phẩm 1 ảnh, trượt và lưới, hộp phóng to, axe mọi mức ở 375 và 1440
 *   many      sản phẩm ≥ 3 ảnh và sản phẩm 1 ảnh + video/3D: nhãn đúng; so HTML với bản cũ
 *   quickview xem nhanh 1 ảnh (HTML + axe ở 1440 và 375) và nhiều ảnh
 *   slideshow ?view=qa-banner, ?view=qa-slideshow: role gốc theo số slide, axe toàn trang (landmark-unique) và trong .slideshow
 * BASE_FILE=<file.json>: chưa có file thì GHI HTML nhiều ảnh (chạy ca many,quickview khi theme còn bản cũ);
 *   có rồi thì so. Không đặt BASE_FILE: ca many, quickview chỉ kiểm nhãn, phần so ghi SKIP.
 * SINGLE=<handle>, MANY=<handle>, MIXED=<handle>: chỉ định sản phẩm, bỏ bước tìm.
 * Thoát 0 đạt / 1 trượt / 2 môi trường.
 */
const fs = require('fs');
const path = require('path');
const { createRequire } = require('module');

const fromTools = createRequire(path.join(process.cwd(), 'tools', 'qa', 'preview.cjs'));
const [casesArg = 'selftest', draftDir = __dirname] = process.argv.slice(2);
const BASE_FILE = process.env.BASE_FILE || '';
const isWritingBase = !!BASE_FILE && !fs.existsSync(BASE_FILE);
const baseline = BASE_FILE && !isWritingBase ? JSON.parse(fs.readFileSync(BASE_FILE, 'utf8')) : {};
const VIEWPORTS = [{ width: 1440, height: 900 }, { width: 375, height: 812 }];
const LAYOUTS = { carousel: '', grid: 'view=qa-media-grid' };
const MAIN = '.product-media__frame .carousel__slide';
const ZOOM = '.product-media dialog .carousel__slide';
const QUICK = '.quick-view .carousel__slide';

let failures = 0;
const check = (name, ok, got) => {
  if (!ok) failures++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name} | ${JSON.stringify(got)}`);
};
const note = (state, name, got) => console.log(`${state} ${name} | ${JSON.stringify(got)}`);

// ---------- Bộ kiểm dùng chung (thuần, không cần trang) ----------
/** Lỗi của một danh sách slide theo quy tắc FIX-74; mảng rỗng = đúng. */
function slideProblems(slides, required) {
  const count = slides.length;
  if (count === 0) return ['không có slide'];
  return slides.flatMap((slide, i) => {
    const out = required.filter((name) => !slide[name]).map((name) => `slide ${i + 1} thiếu ${name}`);
    if (count === 1) return out.concat(['role', 'aria-roledescription', 'aria-label'].filter((name) => name in slide).map((name) => `slide còn ${name}="${slide[name]}"`));
    if (slide.role !== 'group') out.push(`slide ${i + 1} role=${slide.role}`);
    if (slide['aria-roledescription'] !== 'slide') out.push(`slide ${i + 1} roledescription=${slide['aria-roledescription']}`);
    const numbers = (slide['aria-label'] || '').match(/\d+/g) || [];
    if (!(numbers.includes(String(i + 1)) && numbers.includes(String(count)))) out.push(`slide ${i + 1} aria-label=${slide['aria-label']}`);
    return out;
  });
}
const rootProblem = (count, root) => {
  const role = count === 1 ? 'group' : 'region';
  const roledescription = count === 1 ? null : 'carousel';
  return root.role === role && root.roledescription === roledescription ? '' : `cần role=${role}, roledescription=${roledescription}`;
};

/** Thuộc tính của mọi slide khớp selector, đọc từ chuỗi HTML máy chủ (JS chưa đụng vào). */
const slidesOf = (page, html, selector) => page.evaluate(([source, css]) => {
  const doc = new DOMParser().parseFromString(source, 'text/html');
  return [...doc.querySelectorAll(css)].map((slide) => Object.fromEntries([...slide.attributes].map((a) => [a.name, a.value])));
}, [html, selector]);

// ---------- strings: tính lại chuỗi từ mã Liquid ----------
const DRAFTS = [
  { file: '_product-media.liquid', dir: 'blocks', results: ['slide_open', 'zoom_open'] },
  { file: 'quick-view.liquid', dir: 'sections', results: ['echo'] },
];
/** Chạy các dòng assign/echo dựng chuỗi bằng append; chỉ hiểu điều kiện so một biến đếm (và is_grid). */
function runStrings(source, env) {
  const vars = { ...env, 'media.id': '111', 'media.media_type': env.type };
  const names = /^(slide_(semantics|roledescription|type|open)|zoom_(semantics|open))$/;
  const stack = [];
  const valueOf = (token) => (/^'/.test(token) ? token.slice(1, -1) : vars[token]);
  for (const raw of source.split(/\r?\n/)) {
    const line = raw.trim();
    const condition = line.match(/^if (.+)$/);
    if (condition) {
      stack.push(condition[1].split(' and ').every((part) => {
        const [, name, op, value] = part.match(/^([\w.]+)(?: (==|>|!=) ('?[\w]+'?))?$/) || [];
        if (!['media_count', 'zoom_count', 'is_grid', 'media.media_type'].includes(name)) return true;
        const left = vars[name];
        if (!op) return !!left;
        const right = /^'/.test(value) ? value.slice(1, -1) : Number(value);
        return op === '==' ? left === right : op === '>' ? left > right : left !== right;
      }));
      continue;
    }
    if (line === 'endif') { stack.pop(); continue; }
    if (stack.includes(false)) continue;
    const label = line.match(/^assign (slide_label|zoom_label) = 'carousel\.slide_label' \| t: index: ([\w.]+), count: (\w+)$/);
    if (label) { vars[label[1]] = `L[${label[2]}/${label[3]}=${vars[label[3]]}]`; continue; }
    const build = line.match(/^(?:assign (\w+) = |(echo) )('[^']*'|[\w.]+)((?: \| append: (?:'[^']*'|[\w.]+))*)$/);
    if (!build) continue;
    const name = build[1] || (build[3].includes('carousel__slide') ? 'echo' : '');
    if (name !== 'echo' && !names.test(name)) continue;
    const parts = [build[3], ...[...build[4].matchAll(/ \| append: ('[^']*'|[\w.]+)/g)].map((m) => m[1])].map(valueOf);
    if (parts.includes(undefined)) throw new Error(`strings: biến lạ ở dòng "${line}"`);
    vars[name] = parts.join('');
  }
  return vars;
}
function strings() {
  for (const { file, dir, results } of DRAFTS) {
    const before = fs.readFileSync(path.join(draftDir, 'before', file), 'utf8');
    const after = fs.readFileSync(path.join(draftDir, dir, file), 'utf8');
    for (const type of ['image', 'model', 'video']) {
      for (const isGrid of [false, true]) {
        for (const count of [1, 2, 3]) {
          const env = { media_count: count, zoom_count: count, is_grid: isGrid, type };
          const [old, now] = [runStrings(before, env), runStrings(after, env)];
          for (const name of results) {
            // Hộp phóng to chỉ có ảnh
            if (name === 'zoom_open' && type !== 'image') continue;
            const id = `strings ${file} ${name} ${type}${isGrid ? ' grid' : ''} count=${count}`;
            if (!now[name] || !old[name]) { check(id, false, 'không dựng được chuỗi'); continue; }
            const isRight = count === 1 ? !/ (role|aria-[a-z]+)=/.test(now[name]) && now[name] === old[name].replace(/ (role|aria-[a-z]+)="[^"]*"/g, '') : now[name] === old[name];
            check(id, isRight, now[name]);
          }
        }
      }
    }
  }
}

// ---------- selftest ----------
async function selftest() {
  const browser = await fromTools('@playwright/test').chromium.launch();
  const page = await browser.newPage();
  const slide = (attributes) => `<div class="product-media__frame"><div class="carousel__slide"${attributes} data-media-id="1" data-media-type="image"></div></div>`;
  const required = ['data-media-id', 'data-media-type'];
  const problems = async (html) => slideProblems(await slidesOf(page, html, MAIN), required);
  const semantics = (i, n) => ` role="group" aria-roledescription="slide" aria-label="${i} of ${n}"`;
  check('selftest 1 slide sạch', (await problems(slide(''))).length === 0, await problems(slide('')));
  check('selftest 1 slide bản cũ bị bắt', (await problems(slide(semantics(1, 1)))).length === 3, await problems(slide(semantics(1, 1))));
  check('selftest 2 slide đúng', (await problems(slide(semantics(1, 2)) + slide(semantics(2, 2)))).length === 0, '');
  check('selftest 2 slide mất nhãn bị bắt', (await problems(slide('') + slide(''))).length > 0, '');
  check('selftest gốc', !rootProblem(1, { role: 'group', roledescription: null }) && !!rootProblem(1, { role: 'region', roledescription: null }) && !rootProblem(3, { role: 'region', roledescription: 'carousel' }), '');
  await page.setContent('<main><section role="region" aria-label="Slideshow"></section><section role="region" aria-label="Slideshow"></section></main>');
  check('selftest axe bắt landmark trùng tên', (await axeOn(page)).some((v) => v.id === 'landmark-unique'), '');
  await browser.close();
}

// ---------- Cửa hàng ----------
/** axe không giới hạn tag: mọi quy tắc, mọi mức; scope rỗng = cả trang. */
async function axeOn(page, scope) {
  await page.evaluate(fromTools('axe-core').source);
  return page.evaluate(async (css) => {
    const result = await window.axe.run(css ? { include: [css] } : document);
    return result.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.slice(0, 3).map((n) => n.target.join(' ')) }));
  }, scope);
}

function storeSession(preview, session) {
  const { page, context } = session;
  const urlOf = (target) => {
    if (preview.QA_BASE) return preview.STORE + target;
    return `${preview.STORE}${target}${target.includes('?') ? '&' : '?'}preview_theme_id=${preview.THEME_ID}`;
  };
  const get = async (target) => {
    const res = await preview.safeRequest(context.request, 'get', urlOf(target));
    if (res.status() !== 200 || res.url().includes('/password')) throw new Error(`MÔI TRƯỜNG ${target} ${res.status()} ${res.url()}`);
    return res.text();
  };
  const visit = async (target) => {
    const res = await preview.safeGoto(page, urlOf(target), { waitUntil: 'load' });
    if (!res || res.status() !== 200 || page.url().includes('/password')) throw new Error(`MÔI TRƯỜNG ${target} ${res && res.status()} ${page.url()}`);
    await preview.settle(page);
  };
  return { page, get, visit, settle: (scope) => preview.settle(page, scope) };
}

const found = {};
/** Tìm sản phẩm theo loại media thật (/products/<h>.js), không theo tên. */
async function findProduct(store, kind) {
  if (process.env[kind]) return process.env[kind];
  if (found[kind]) return found[kind];
  const wantsList = { SINGLE: (n) => n === 1, MANY: (n) => n >= 3, MIXED: (n) => n >= 1 }[kind];
  const wants = {
    SINGLE: (types) => types.length === 1 && types[0] === 'image',
    MANY: (types) => types.filter((type) => type === 'image').length >= 3,
    MIXED: (types) => types.length > 1 && types.filter((type) => type === 'image').length === 1,
  }[kind];
  for (const collection of ['qa-test', 'all']) {
    const { products } = JSON.parse(await store.get(`/collections/${collection}/products.json?limit=250`));
    const candidates = products.filter((product) => wantsList(product.images.length)).sort((a, b) => a.images.length - b.images.length || a.variants.length - b.variants.length);
    // Mỗi ứng viên là một request: đọc tối đa 10 sản phẩm mỗi bộ sưu tập
    for (const { handle } of candidates.slice(0, 10)) {
      const { media = [] } = JSON.parse(await store.get(`/products/${handle}.js`));
      if (!wants(media.map((item) => item.media_type))) continue;
      note('INFO', `sản phẩm ${kind}`, { handle, collection, media: media.map((item) => item.media_type) });
      return (found[kind] = handle);
    }
  }
  return null;
}

/** Bỏ phần đổi theo lần tải lên (phiên bản asset, số theme), giữ nguyên mọi ký tự khác. */
const normalize = (html) => html.replace(/\/t\/\d+\//g, '/t/N/').replace(/([?&]v=)\d+/g, '$1N');
const openingTags = (html) => normalize(html).match(/<div class="carousel__slide[^>]*>/g) || [];

function compareBase(key, html, region) {
  const value = { tags: openingTags(html), region: normalize(region) };
  if (!BASE_FILE) { note('SKIP', `so bản cũ ${key}`, 'chưa đặt BASE_FILE'); return; }
  if (isWritingBase) {
    baseline[key] = value;
    fs.writeFileSync(BASE_FILE, JSON.stringify(baseline));
    note('INFO', `đã ghi bản cũ ${key}`, { tags: value.tags.length });
    return;
  }
  if (!baseline[key]) { check(`so bản cũ ${key}`, false, 'BASE_FILE không có khóa này'); return; }
  const isSame = JSON.stringify(value) === JSON.stringify(baseline[key]);
  const at = [...value.region].findIndex((char, i) => char !== baseline[key].region[i]);
  check(`so bản cũ ${key}`, isSame, isSame ? { tags: value.tags.length } : { tags: value.tags, cũ: baseline[key].tags, lệch: at < 0 ? 'cuối chuỗi' : [baseline[key].region.slice(at - 40, at + 80), value.region.slice(at - 40, at + 80)] });
}
const regionOf = (page, html, selector) => page.evaluate(([source, css]) => new DOMParser().parseFromString(source, 'text/html').querySelector(css)?.outerHTML || '', [html, selector]);

const productPath = (handle, query) => `/products/${handle}${query ? '?' + query : ''}`;

async function checkGallery(store, name, html, expectedMain) {
  const main = await slidesOf(store.page, html, MAIN);
  const zoom = await slidesOf(store.page, html, ZOOM);
  const problems = slideProblems(main, ['class', 'data-media-id', 'data-media-type']);
  check(`${name}: khung chính`, problems.length === 0 && (!expectedMain || main.length === expectedMain), { slides: main.length, problems });
  const zoomIssues = slideProblems(zoom, ['class', 'data-media-id']);
  check(`${name}: hộp phóng to`, zoomIssues.length === 0, { slides: zoom.length, problems: zoomIssues });
  return zoom.length;
}

async function openZoom(store) {
  const button = store.page.locator('.product-media [command="show-modal"]').first();
  await button.scrollIntoViewIfNeeded();
  const name = await button.evaluate((el) => (el.getAttribute('aria-label') || el.textContent).trim());
  await button.focus();
  await store.page.keyboard.press('Enter');
  await store.page.locator('.product-media dialog[open]').waitFor({ state: 'visible', timeout: 10000 });
  await store.settle('.product-media dialog');
  return name;
}
const altsIn = (page, selector) => page.evaluate((css) => [...document.querySelectorAll(css + ' img')].map((img) => img.getAttribute('alt')), selector);

const storeCases = {
  async single(store) {
    const handle = await findProduct(store, 'SINGLE');
    if (!handle) { check('single', false, 'không tìm thấy sản phẩm 1 ảnh, đặt SINGLE=<handle>'); return; }
    for (const [layout, query] of Object.entries(LAYOUTS)) {
      await checkGallery(store, `single ${layout} ${handle}`, await store.get(productPath(handle, query)), 1);
      for (const viewport of VIEWPORTS) {
        const id = `single ${layout} ${viewport.width}`;
        await store.page.setViewportSize(viewport);
        await store.visit(productPath(handle, query));
        const alts = await altsIn(store.page, MAIN);
        check(`${id}: ảnh có alt`, alts.length > 0 && alts.every(Boolean), alts);
        const rest = await axeOn(store.page, '.product-media');
        check(`${id}: axe khung`, rest.length === 0, rest);
        const buttonName = await openZoom(store);
        check(`${id}: nút phóng to có tên`, !!buttonName, buttonName);
        const zoomed = await axeOn(store.page, '.product-media dialog[open]');
        check(`${id}: axe hộp phóng to`, zoomed.length === 0, zoomed);
      }
    }
  },

  async many(store) {
    for (const kind of ['MANY', 'MIXED']) {
      const handle = await findProduct(store, kind);
      if (!handle) { note('SKIP', `many ${kind}`, `không tìm thấy, đặt ${kind}=<handle>`); continue; }
      for (const [layout, query] of Object.entries(LAYOUTS)) {
        const html = await store.get(productPath(handle, query));
        const name = `many ${kind} ${layout} ${handle}`;
        if (isWritingBase) note('INFO', name, 'theme còn bản cũ: không chấm nhãn');
        else await checkGallery(store, name, html);
        // Sản phẩm 1 ảnh + video: hộp phóng to đổi có chủ ý (N1), nên chỉ sản phẩm nhiều ảnh được so nguyên khối
        if (kind === 'MANY') compareBase(name, await regionTags(store.page, html), await regionOf(store.page, html, '.product-media'));
      }
    }
  },

  async quickview(store) {
    const many = await findProduct(store, 'MANY');
    const url = (handle) => `/products/${handle}?section_id=quick-view`;
    if (many) {
      const html = await store.get(url(many));
      const problems = slideProblems(await slidesOf(store.page, html, QUICK), ['class']);
      if (!isWritingBase) check(`quickview nhiều ảnh ${many}`, problems.length === 0, problems);
      compareBase(`quickview ${many}`, html, await regionOf(store.page, html, '.quick-view__media'));
    } else note('SKIP', 'quickview nhiều ảnh', 'đặt MANY=<handle>');
    if (isWritingBase) return;

    const single = await findProduct(store, 'SINGLE');
    if (!single) { check('quickview 1 ảnh', false, 'đặt SINGLE=<handle>'); return; }
    const slides = await slidesOf(store.page, await store.get(url(single)), QUICK);
    const problems = slideProblems(slides, ['class']);
    check(`quickview 1 ảnh ${single}`, slides.length === 1 && problems.length === 0, { slides: slides.length, problems });
    await openQuickView(store, single);
    // Biểu tượng xem nhanh ẩn dưới 48em: mở ở 1440 rồi thu cửa sổ
    for (const viewport of VIEWPORTS) {
      await store.page.setViewportSize(viewport);
      await store.settle('dialog[open]');
      const alts = await altsIn(store.page, `dialog[open] ${QUICK}`);
      check(`quickview ${viewport.width}: ảnh có alt`, alts.length > 0 && alts.every(Boolean), alts);
      const violations = await axeOn(store.page, 'dialog[open]');
      check(`quickview ${viewport.width}: axe`, violations.length === 0, violations);
    }
  },

  async slideshow(store) {
    const seen = { one: 0, several: 0 };
    for (const view of ['qa-banner', 'qa-slideshow']) {
      await store.page.setViewportSize(VIEWPORTS[0]);
      await store.visit(`/?view=${view}`);
      const roots = await store.page.evaluate(() => [...document.querySelectorAll('.slideshow carousel-slider')].map((root) => ({
        count: root.querySelectorAll('.carousel__slide').length,
        role: root.getAttribute('role'),
        roledescription: root.getAttribute('aria-roledescription'),
        label: root.getAttribute('aria-label'),
      })));
      check(`slideshow ${view}: có slideshow`, roots.length > 0, roots.length);
      roots.forEach((root, i) => {
        seen[root.count === 1 ? 'one' : 'several']++;
        const problem = rootProblem(root.count, root);
        check(`slideshow ${view} #${i + 1} (${root.count} slide)`, !problem, { ...root, problem });
      });
      for (const viewport of VIEWPORTS) {
        await store.page.setViewportSize(viewport);
        await store.settle();
        const landmarks = (await axeOn(store.page)).filter((v) => v.id === 'landmark-unique');
        check(`slideshow ${view} ${viewport.width}: landmark-unique`, landmarks.length === 0, landmarks);
        const inside = await axeOn(store.page, '.slideshow');
        check(`slideshow ${view} ${viewport.width}: axe trong slideshow`, inside.length === 0, inside);
      }
    }
    check('slideshow: đã gặp cả banner 1 slide và slideshow ≥ 2 slide', seen.one > 0 && seen.several > 0, seen);
  },
};

/** Chuỗi gốc từ .product-media tới section kế: để so thẻ mở của slide đúng từng ký tự, không lẫn carousel khác trên trang. */
async function regionTags(page, html) {
  const id = await page.evaluate((source) => new DOMParser().parseFromString(source, 'text/html').querySelector('.product-media')?.id || '', html);
  const start = html.indexOf(`id="${id}"`);
  const end = html.indexOf('id="shopify-section-', start);
  return html.slice(start, end < 0 ? undefined : end);
}

async function openQuickView(store, handle) {
  await store.page.setViewportSize(VIEWPORTS[0]);
  const link = `a.product-card__icon--quick-view:is([href$="/products/${handle}"], [href*="/products/${handle}?"])`;
  // Trang danh sách phân trang: đi tới khi gặp thẻ của sản phẩm
  for (const list of ['/collections/qa-test?view=qa-quick-view', '/collections/all?view=qa-quick-view']) {
    for (let i = 1; i <= 5; i++) {
      const target = `${list}&page=${i}`;
      if (!new RegExp(`/products/${handle}["?]`).test(await store.get(target))) continue;
      await store.visit(target);
      const icon = store.page.locator(link).first();
      if (!(await icon.count())) continue;
      await icon.scrollIntoViewIfNeeded();
      await icon.focus();
      await store.page.keyboard.press('Enter');
      await store.page.locator('dialog[open] .quick-view').waitFor({ state: 'visible', timeout: 20000 });
      await store.settle('dialog[open]');
      return;
    }
  }
  throw new Error(`không thấy nút xem nhanh của ${handle}, đặt SINGLE=<handle> khác`);
}

(async () => {
  const cases = casesArg.split(',');
  const unknown = cases.filter((name) => !['strings', 'selftest', ...Object.keys(storeCases)].includes(name));
  if (unknown.length) throw new Error('ca lạ: ' + unknown.join(', '));
  if (cases.includes('strings')) strings();
  if (cases.includes('selftest')) await selftest();
  const live = cases.filter((name) => storeCases[name]);
  if (live.length) {
    const preview = fromTools('./preview.cjs');
    const session = await preview.openPreview({ path: '/', viewport: VIEWPORTS[0], noPopup: true });
    try {
      const store = storeSession(preview, session);
      for (const name of live) await storeCases[name](store);
    } finally {
      await session.browser.close();
    }
  }
  console.log(`XONG lỗi=${failures}`);
  process.exitCode = failures ? 1 : 0;
})().catch((error) => { console.error('LỖI MÔI TRƯỜNG', error.message); process.exitCode = 2; });
