/* FIX-40 (SEC-05): snippets/safe-rich-text.liquid.
   Từ tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=… QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 timeout 200 node qa/security-safe-rich-text.cjs <chế độ>
   matrix: fixture ?view=qa-safe-rich-text (sections/qa-safe-rich-text.liquid): PASS/FAIL từng mã (data-pass do Liquid so chuỗi),
     window.__sec sau 2 s, số [data-sec] cả trang.
     Mọi mã (B1–B20 là mẫu thêm): chỉ thẻ/thuộc tính trong danh sách cho phép, phần tử theme ngay sau mỗi mẫu còn đúng chỗ. NEG là đối chứng cố ý sai: phải ra false.
   places <out.json>: tắt JS, lưu innerHTML mọi phần tử in setting richtext (mục 2 của file task) trên PLACE_PAGES,
     khóa "trang|file:setting|thứ tự"; in bảng phủ, chỗ không có phần tử nào ghi THIẾU.
   diff <a.json> <b.json>: in từng khóa khác nhau hoặc chỉ có ở một bên.
   Thoát 0 đạt; 1 matrix có FAIL, places còn THIẾU, diff có khác biệt; 2 không đo được. */
const fs = require('fs');
const nodePath = require('path');
const { openPreview, safeGoto, STORE } = require('./preview.cjs');

const range = (prefix, count) => Array.from({ length: count }, (_, i) => `${prefix}${i + 1}`);
const LEGIT_CODES = range('L', 17);
const ATTACK_CODES = [...range('A', 32), 'A3b', 'A5b', 'A5c'];
const EXTRA_CODES = range('B', 20);
const ALLOWED_TAGS = 'strong b em i u span a time br p ul ol li div h1 h2 h3 h4 h5 h6'.split(' ');
const ALLOWED_ATTRIBUTES = ['href', 'target', 'title', 'rel', 'class', 'datetime'];
// the only style that may pass, and only on <span>
const UNDERLINE_STYLE = 'text-decoration:underline';
const CONTROL_CODE = 'NEG';
const L10_ITEM_COUNT = 130;
const VIEWPORT = { width: 1280, height: 900 };

const PLACE_PAGES = [
  '/?view=qa-countdown-timer',
  '/?view=qa-newsletter-popup',
  '/?view=qa-search-drawer',
  '/?view=qa-site-footer',
  '/?view=qa-trust-icons',
  '/?view=qa-hero',
  '/products/qa-action?view=qa-action-vid',
];
// one entry per print site of the task table; the footer menu title has two (with and without the accordion)
const PLACES = [
  ['countdown-timer:heading', '.countdown-timer__heading'],
  ['newsletter-popup:text', '.newsletter-popup__text'],
  ['newsletter-popup:secondary_text', '.newsletter-popup__secondary'],
  ['search-drawer:popular_searches_title', '.search-drawer__group:has(.search-drawer__links) .search-drawer__heading'],
  ['search-drawer:featured_products_title', '.search-drawer__group:has(.search-drawer__grid) .search-drawer__heading'],
  ['site-footer:newsletter.heading', '.site-footer__block--newsletter .site-footer__heading'],
  ['site-footer:newsletter.text', '.site-footer__block--newsletter .site-footer__text'],
  ['site-footer:newsletter.secondary_text', '.site-footer__block--newsletter .site-footer__secondary'],
  ['site-footer:links.title(accordion)', '.site-footer__details .site-footer__heading'],
  ['site-footer:links.title(plain)', '.site-footer__nav > .site-footer__heading'],
  ['site-footer:text.heading', '.site-footer__block--text .site-footer__heading'],
  ['site-footer:text.content', '.site-footer__block--text .site-footer__text'],
  ['trust-icons:item.heading', '.trust-icons__heading'],
  ['trust-icons:item.content', '.trust-icons__text'],
  ['header-text:heading', '.header-text__heading'],
  ['header-text:description', '.header-text__description'],
  ['_product-accordion:content', '.product-accordion__content'],
  ['_product-videos:heading', '.product-videos__row .scroll-row__heading'],
];

async function matrix() {
  const { browser, page } = await openPreview({ path: '/?view=qa-safe-rich-text', browserName: 'chromium', viewport: VIEWPORT });
  try {
    if (!(await page.locator('[data-qa]').count())) throw new Error('fixture không render: ' + page.url());
    await page.waitForTimeout(2000);
    const result = await page.evaluate(([tags, attributes, underline]) => ({
      flag: window.__sec ?? null,
      broken: [...document.querySelectorAll('[data-qa]')].flatMap((el, index, all) => {
        const code = el.dataset.qa;
        const found = [];
        const after = el.nextElementSibling;
        if (!after || el.nextSibling !== after || after.dataset.after !== code || after.childNodes.length) found.push(`${code}: phần tử theme ngay sau không còn đúng chỗ`);
        if (el.parentElement !== all[0].parentElement) found.push(`${code}: khung chứa bị lệch`);
        el.querySelectorAll('*').forEach((child) => {
          if (!tags.includes(child.localName)) found.push(`${code}: thẻ <${child.localName}>`);
          [...child.attributes].forEach(({ name, value }) => {
            const isUnderline = name === 'style' && child.localName === 'span' && value === underline;
            if (!attributes.includes(name) && !isUnderline) found.push(`${code}: thuộc tính ${name}`);
          });
          if (child.localName === 'a' && !['http:', 'https:', 'mailto:', 'tel:'].includes(child.protocol)) found.push(`${code}: link ${child.protocol}`);
        });
        return found;
      }),
      samples: [...document.querySelectorAll('[data-qa][data-in]')].map((el) => ({ code: el.dataset.qa, input: el.dataset.in, output: el.dataset.out })),
      injected: document.querySelectorAll('[data-sec]').length,
      cases: [...document.querySelectorAll('[data-qa]')].map((el) => ({
        code: el.dataset.qa,
        pass: el.dataset.pass,
        items: el.querySelectorAll('li').length,
        html: el.innerHTML.slice(0, 260),
      })),
    }), [ALLOWED_TAGS, ALLOWED_ATTRIBUTES, UNDERLINE_STYLE]);
    const byCode = new Map(result.cases.map((item) => [item.code, item]));
    const isPass = (code) => byCode.get(code)?.pass === 'true' && (code !== 'L10' || byCode.get(code).items === L10_ITEM_COUNT);
    const report = (label, codes) => {
      let passed = 0;
      codes.forEach((code) => {
        const item = byCode.get(code);
        const ok = isPass(code);
        passed += ok ? 1 : 0;
        console.log(ok ? 'PASS' : 'FAIL', code, item ? (ok ? '' : '\n    ' + JSON.stringify(item.html)) : '(thiếu)');
      });
      console.log(`${label}: ${passed}/${codes.length}`);
      return passed === codes.length;
    };
    const legitOk = report('L', LEGIT_CODES);
    const attackOk = report('A', ATTACK_CODES);
    const controlOk = byCode.get(CONTROL_CODE)?.pass === 'false';
    result.samples.forEach(({ code, input, output }) => console.log(code, JSON.stringify(input), '->', JSON.stringify(output)));
    const extraOk = EXTRA_CODES.every((code) => byCode.has(code));
    console.log(`B có mặt: ${EXTRA_CODES.filter((code) => byCode.has(code)).length}/${EXTRA_CODES.length} | lỗi thẻ/khung: ${result.broken.length}`);
    result.broken.forEach((line) => console.log('FAIL', line));
    console.log('L10 <li> =', byCode.get('L10')?.items);
    console.log('đối chứng NEG (phải false) =', byCode.get(CONTROL_CODE)?.pass);
    console.log('window.__sec =', result.flag, '| [data-sec] =', result.injected, '| số mã nhận =', result.cases.length);
    process.exitCode = legitOk && attackOk && controlOk && extraOk && !result.broken.length && result.flag === null && result.injected === 0 ? 0 : 1;
  } finally {
    await browser.close();
  }
}

async function places(outFile) {
  const { browser, page, status } = await openPreview({
    path: PLACE_PAGES[0],
    browserName: 'chromium',
    viewport: VIEWPORT,
    contextOptions: { javaScriptEnabled: false },
  });
  const captured = {};
  const counts = new Map(PLACES.map(([name]) => [name, 0]));
  try {
    for (const [index, path] of PLACE_PAGES.entries()) {
      const response = index ? await safeGoto(page, STORE + path, { waitUntil: 'load' }) : null;
      const pageStatus = response ? response.status() : status;
      if (pageStatus !== 200 || page.url().includes('/password')) throw new Error(`không mở được ${path}: ${pageStatus} ${page.url()}`);
      for (const [name, selector] of PLACES) {
        const contents = await page.locator(selector).evaluateAll((elements) => elements.map((el) => el.innerHTML));
        contents.forEach((html, order) => { captured[`${path}|${name}|${order}`] = html; });
        counts.set(name, counts.get(name) + contents.length);
      }
    }
  } finally {
    await browser.close();
  }
  fs.mkdirSync(nodePath.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, JSON.stringify(captured, null, 2));
  counts.forEach((count, name) => console.log(String(count).padStart(3), name, count ? '' : 'THIẾU'));
  const missing = [...counts.values()].filter((count) => !count).length;
  console.log(`chỗ in có phần tử: ${PLACES.length - missing}/${PLACES.length} | phần tử lưu: ${Object.keys(captured).length} | ${outFile}`);
  process.exitCode = missing ? 1 : 0;
}

function diff(beforeFile, afterFile) {
  const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
  const before = read(beforeFile);
  const after = read(afterFile);
  const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])];
  const different = keys.filter((key) => before[key] !== after[key]);
  different.forEach((key) => console.log('KHÁC', key, '\n  a:', JSON.stringify(before[key]) ?? '(thiếu)', '\n  b:', JSON.stringify(after[key]) ?? '(thiếu)'));
  console.log(`khóa so: ${keys.length} | khác: ${different.length}`);
  process.exitCode = different.length || !keys.length ? 1 : 0;
}

const MODES = { matrix: [matrix, 0], places: [places, 1], diff: [diff, 2] };
const [mode, ...args] = process.argv.slice(2);
if (!MODES[mode] || args.length !== MODES[mode][1]) {
  console.error('Cách dùng: node qa/security-safe-rich-text.cjs matrix | places <out.json> | diff <a.json> <b.json>');
  process.exit(2);
}
Promise.resolve()
  .then(() => MODES[mode][0](...args))
  .catch((error) => {
    console.error(error.message);
    process.exit(2);
  });
