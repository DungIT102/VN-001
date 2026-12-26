/**
 * contact-form.cjs — PRD-31: section contact-form (AC B-N1, B-N2, B-N3, B-A2) và main-page (C-N2, một phần C-N1).
 *
 * Cách chạy (ở gốc repo, mỗi lệnh một trình duyệt; các lệnh chạy lần lượt, không song song):
 *   STORE_PASSWORD=… QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 \
 *     node tools/qa/contact-form.cjs <chromium|firefox|webkit> <bề rộng[,bề rộng]> <ca[,ca]>
 *   WebKit cần HTTPS (cookie Secure): QA_BASE=https://127.0.0.1:9242
 *
 * Ca (KHÔNG gửi form; mọi POST tới /contact bị chặn và đếm):
 *   fields   CHẠY ĐẦU TIÊN. URL lỗi có name, email a@b, phone, body: form in lại đủ bốn ô, escape đúng một lần;
 *            thêm mã chèn <img onerror>, chữ có dấu, 2.000 ký tự
 *   error    câu trạng thái, aria-invalid, câu lỗi, viền dày; email trống hoặc sai: 0 POST; form 2 không có ô điện thoại
 *   success  câu trạng thái, ẩn ô; tải lại vẫn đúng
 *   two      hai form: URL trỏ form 1, form 2, không #, #MainContent; id trùng; form bản tin không báo
 *   focus    focus ở form hoặc câu trạng thái, không bị header che; có JS và tắt JS
 *   layout   không cuộn ngang, tên và email chung hàng từ 768, chữ không bị cắt, nút >= 44 px; chữ 100 % và 200 %
 *   page     main-page: một h1, bề rộng cột, bảng 8 cột, ảnh, iframe (cần PAGE_PATH)
 * Ca GỬI THẬT (chỉ chạy khi SEND=1; đúng một POST mỗi ca, chỉ ở bề rộng đầu; gặp captcha thì dừng, ghi CHƯA KIỂM):
 *   fields-send   gửi a@b, đọc lại bốn ô
 *   success-send  gửi qa-contact@example.com, rồi Back: không gửi lại
 *   Gửi qua 127.0.0.1 bị captcha chặn: bỏ QA_BASE để dùng tên miền myshopify.
 *
 * Env: FORMS_PATH (mặc định /?view=qa-forms) · PAGE_PATH, PAGE_EMPTY_PATH (ví dụ /pages/<handle>?view=qa-plain) · SHOT_DIR (chụp ảnh khi có) · SEND
 * Mã thoát: 0 mọi ý PASS · 1 có FAIL · 2 lỗi môi trường · 3 không FAIL nhưng còn ý CHƯA KIỂM.
 */
const fs = require('fs');
const path = require('path');
const { openPreview, settle, safeGoto, markBlocked, STORE, THEME_ID, QA_BASE } = require('./preview.cjs');

const [, , BROWSER = 'chromium', WIDTHS = '1440', CASES = 'fields'] = process.argv;
const FORMS_PATH = process.env.FORMS_PATH || '/?view=qa-forms';
const { PAGE_PATH, PAGE_EMPTY_PATH, SHOT_DIR } = process.env;
const CAN_SEND = process.env.SEND === '1';
const FORM = '.s-contact-form__form';
const TWO_COLUMNS_FROM = 768;

let failed = 0;
let unverified = 0;
let label = '';
const check = (name, isOk, measured) => {
  if (!isOk) failed++;
  console.log(`${isOk ? 'PASS' : 'FAIL'} ${label} ${name} | ${JSON.stringify(measured)}`);
};
const skip = (name, reason) => {
  unverified++;
  console.log(`CHUA KIEM ${label} ${name} | ${reason}`);
};
const info = (name, value) => console.log(`INFO ${label} ${name} | ${JSON.stringify(value)}`);

const VALUES = {
  name: 'Zoë & "Co" <b>',
  email: 'a@b',
  phone: '+1 555-0100 "&<b>',
  body: 'Line one <b>bold</b> "quoted" & \'single\'\nLine two &amp; end'
};
const HOSTILE = '"><img src=x onerror=alert(1)></textarea><img src=x onerror=alert(1)>';
const normalize = (text) => (text === null || text === undefined ? text : text.replace(/\r\n/g, '\n'));

/* ---------- trang ---------- */

const watch = { posts: 0, allowed: 0, dialogs: [], errors: [], failedRequests: [] };

const isContactUrl = (url) => url.pathname.replace(/\/$/, '').endsWith('/contact');
const isContactPost = (request) => request.method() === 'POST' && isContactUrl(new URL(request.url()));

async function openSession(width, { javaScript = true, startPath = FORMS_PATH } = {}) {
  const contextOptions = javaScript ? {} : { javaScriptEnabled: false };
  const session = await openPreview({ path: startPath, browserName: BROWSER, viewport: { width, height: 900 }, noPopup: true, contextOptions });
  if (session.status >= 400) {
    await session.browser.close();
    throw new Error(`ENV: ${startPath} trả ${session.status}`);
  }
  await session.context.route(isContactUrl, (route) => {
    if (!isContactPost(route.request())) return route.continue();
    watch.posts++;
    if (watch.allowed < 1) return route.abort();
    watch.allowed--;
    return route.continue();
  });
  session.page.on('dialog', (dialog) => {
    watch.dialogs.push(dialog.message());
    dialog.dismiss().catch(() => {});
  });
  session.page.on('pageerror', (error) => watch.errors.push(error.message));
  session.page.on('response', (response) => {
    if (response.status() >= 400 && response.url().startsWith(STORE)) watch.failedRequests.push(`${response.status()} ${response.url()}`);
  });
  return session;
}

function urlFor(basePath, query = '', hash = '') {
  const url = new URL(basePath, STORE);
  const parts = [url.search.slice(1), query, QA_BASE ? '' : `preview_theme_id=${THEME_ID}`].filter(Boolean);
  return `${url.origin}${url.pathname}${parts.length ? '?' + parts.join('&') : ''}${hash ? '#' + hash : ''}`;
}

/** about:blank trước: chỉ khác phần # thì trình duyệt không tải lại trang. */
async function go(page, query, hash, basePath = FORMS_PATH) {
  await page.goto('about:blank');
  const response = await safeGoto(page, urlFor(basePath, query, hash), { waitUntil: 'load' });
  if (page.url().includes('/password')) throw new Error('ENV: bị đẩy về /password');
  if (!response || response.status() >= 400) throw new Error(`ENV: ${page.url()} trả ${response && response.status()}`);
  return response;
}

const errorQuery = (values = VALUES) =>
  Object.entries(values).map(([key, value]) => `${encodeURIComponent(`contact[${key}]`)}=${encodeURIComponent(value)}`).join('&') + '&form_type=contact';
const SUCCESS_QUERY = 'contact_posted=true';

async function formIds(page, minimum) {
  const ids = await page.$$eval(FORM, (forms) => forms.map((form) => form.id));
  if (ids.length < minimum) throw new Error(`ENV: cần ${minimum} form contact ở ${FORMS_PATH}, thấy ${ids.length}`);
  return ids;
}

const shot = async (page, name) => {
  if (SHOT_DIR) await page.screenshot({ path: path.join(SHOT_DIR, `contact-${label.replace(/\W+/g, '-')}-${name}.png`) });
};

/** Mọi thứ cần biết của từng form, theo điều khách nhìn thấy. */
function readForms(page) {
  return page.$$eval(FORM, (forms) => forms.map((form) => {
    const isShown = (element) => !!element && element.checkVisibility({ visibilityProperty: true });
    const status = form.querySelector('.s-contact-form__status');
    const email = form.querySelector('[name="contact[email]"]');
    const error = form.querySelector('.s-contact-form__error');
    const text = (element) => (element ? element.textContent.trim() : '');
    const border = (element) => (element ? parseFloat(getComputedStyle(element).borderTopWidth) : null);
    const value = (key) => {
      const field = form.querySelector(`[name="contact[${key}]"]`);
      return field ? field.value : null;
    };
    const visibleFields = [...form.querySelectorAll('.s-contact-form__input')].filter(isShown);
    return {
      id: form.id,
      state: (status && status.dataset.state) || '',
      status: isShown(status) && text(status) !== '',
      error: isShown(error) && text(error) !== '',
      fields: visibleFields.length,
      expectedFields: form.querySelectorAll('.s-contact-form__input').length,
      hasPhone: !!form.querySelector('[name="contact[phone]"]'),
      unlabeled: visibleFields.filter((field) => !field.labels.length || !isShown(field.labels[0]) || !text(field.labels[0])).length,
      isInvalid: !!email && email.getAttribute('aria-invalid') === 'true',
      errorLinked: !!error && !!email && email.getAttribute('aria-describedby') === error.id,
      emailBorder: border(email),
      nameBorder: border(form.querySelector('[name="contact[name]"]')),
      values: { name: value('name'), email: value('email'), phone: value('phone'), body: value('body') },
      foreign: form.querySelectorAll('img, b, script, iframe').length
    };
  }));
}

/** Trạng thái không dựng được bằng URL thì mọi ý của ca là CHƯA KIỂM, không phải FAIL. */
function hasState(forms, state, name) {
  if (forms.length && forms.every((form) => form.state === state)) return true;
  skip(name, `URL không đưa form vào trạng thái "${state}" (đo: ${JSON.stringify(forms.map((form) => form.state))}); cần ca -send`);
  return false;
}

/* ---------- ca ---------- */

function checkValues(name, form, sent) {
  for (const key of Object.keys(sent)) {
    const got = normalize(form.values[key]);
    const isKept = got === sent[key];
    check(`${name}: ô ${key} còn đúng chữ khách gõ`, isKept, isKept ? { length: got.length } : { got: got === null ? 'thiếu ô' : got.slice(0, 160), want: sent[key].slice(0, 160) });
  }
}

async function runFields({ page }) {
  const [first] = await formIds(page, 1);
  const response = await go(page, errorQuery(), first);
  const forms = await readForms(page);
  if (!hasState(forms, 'error', 'fields')) return;
  checkValues('fields', forms[0], VALUES);
  const html = await response.text();
  const start = html.indexOf(`id="${first}"`);
  const source = html.slice(start, html.indexOf('</form>', start));
  const textarea = (source.match(/<textarea[\s\S]*?<\/textarea>/) || [''])[0];
  check('fields: HTML máy chủ escape một lần', start > 0 && textarea.includes('&lt;b&gt;bold&lt;/b&gt;') && !/<b>|&amp;lt;|&amp;quot;/.test(source), { found: start > 0, textarea: textarea.slice(-140) });
  await shot(page, 'fields');

  const hostile = { name: HOSTILE, email: 'a@b', phone: HOSTILE, body: HOSTILE };
  await go(page, errorQuery(hostile), first);
  const [attacked] = await readForms(page);
  checkValues('fields mã chèn', attacked, hostile);
  check('fields mã chèn: 0 phần tử lạ, 0 hộp thoại', attacked.foreign === 0 && watch.dialogs.length === 0, { foreign: attacked.foreign, dialogs: watch.dialogs });

  const long = { name: 'Nguyễn Thị Ánh Tuyết', email: 'a@b', phone: '0900 000 000', body: 'Xin chào, tôi cần đổi cỡ áo. '.repeat(80).slice(0, 2000).trim() };
  await go(page, errorQuery(long), first);
  checkValues('fields chữ có dấu, dài', (await readForms(page))[0], long);
}

async function runError({ page, context }) {
  const [first] = await formIds(page, 1);
  await go(page, errorQuery(), first);
  await settle(page);
  const [form] = await readForms(page);
  if (hasState([form], 'error', 'error')) {
    check('error: hiện câu trạng thái và đủ ô', form.status && form.fields === form.expectedFields && form.fields >= 3, { status: form.status, fields: form.fields });
    check('error: ô email có aria-invalid và câu lỗi gắn vào ô', form.isInvalid && form.error && form.errorLinked, { isInvalid: form.isInvalid, error: form.error, errorLinked: form.errorLinked });
    check('error: viền ô email dày hơn ô khác', form.emailBorder > form.nameBorder, { email: form.emailBorder, name: form.nameBorder });
    check('error: mọi ô có nhãn nhìn thấy', form.unlabeled === 0, { unlabeled: form.unlabeled });
    await shot(page, 'error');
  }

  await go(page);
  const idle = await readForms(page);
  check('error: lúc thường không có câu trạng thái, câu lỗi', idle.every((item) => item.state === '' && !item.status && !item.error && !item.isInvalid), idle.map((item) => [item.status, item.error]));
  if (idle.length > 1) check('error: form 1 có ô điện thoại, form 2 (đã tắt) thì không', idle[0].hasPhone && !idle[1].hasPhone, idle.map((item) => item.hasPhone));

  const email = page.locator(`[id="${first}"] [name="contact[email]"]`);
  const submit = page.locator(`[id="${first}"] [type="submit"]`);
  const pageUrl = page.url();
  for (const typed of ['', 'abc']) {
    for (const round of [1, 2]) {
      const before = watch.posts;
      await email.fill(typed);
      await submit.click();
      const isFocusedAfterClick = await email.evaluate((field) => field === document.activeElement);
      await email.press('Enter');
      const isBlocked = await email.evaluate((field) => field.matches(':invalid'));
      await context.cookies(); // một vòng qua trình duyệt, để POST lỡ gửi kịp được đếm
      check(`error: email "${typed}" bấm nút và Enter, lần ${round}: 0 POST`, watch.posts === before && isBlocked && isFocusedAfterClick && page.url() === pageUrl, { posts: watch.posts - before, isBlocked, isFocusedAfterClick });
    }
  }
}

async function runSuccess({ page }) {
  const [first] = await formIds(page, 1);
  await go(page, SUCCESS_QUERY, first);
  for (const step of ['lần đầu', 'tải lại']) {
    if (step === 'tải lại') await page.reload({ waitUntil: 'load' });
    const [form] = await readForms(page);
    if (!hasState([form], 'success', `success ${step}`)) return;
    check(`success ${step}: có câu trạng thái, 0 ô, 0 lỗi`, form.status && form.fields === 0 && !form.error && !form.isInvalid, { status: form.status, fields: form.fields, error: form.error });
  }
  await shot(page, 'success');
}

async function runTwo({ page }) {
  const ids = await formIds(page, 2);
  const targets = [['form 1', ids[0], [0]], ['form 2', ids[1], [1]], ['không #', '', [0, 1]], ['#MainContent', 'MainContent', [0, 1]]];
  for (const [state, query] of [['error', errorQuery()], ['success', SUCCESS_QUERY]]) {
    for (const [target, hash, reporting] of targets) {
      await go(page, query, hash);
      await settle(page);
      const forms = await readForms(page);
      const name = `two ${state} ${target}`;
      if (!hasState(forms, state, name)) break;
      const isRight = forms.slice(0, 2).every((form, index) => {
        const isReporting = reporting.includes(index);
        const wantsFields = !(isReporting && state === 'success');
        return form.status === isReporting && form.fields === (wantsFields ? form.expectedFields : 0)
          && form.error === (isReporting && state === 'error')
          && (isReporting || form.emailBorder === form.nameBorder);
      });
      check(`${name}: chỉ form ${reporting.map((index) => index + 1).join(', ')} báo`, isRight, forms.map((form) => ({ status: form.status, error: form.error, fields: form.fields })));
      const newsletter = await page.evaluate(() => ({
        forms: document.querySelectorAll('.newsletter-form').length,
        reporting: document.querySelectorAll('.newsletter-form__success, .newsletter-form__error, .newsletter-form [aria-invalid="true"]').length
      }));
      if (newsletter.forms || newsletter.reporting) check(`${name}: form bản tin không báo`, newsletter.reporting === 0, newsletter);
      else skip(`${name}: form bản tin không báo`, 'trang không có form bản tin');
      await shot(page, `two-${state}-${targets.findIndex((item) => item[0] === target) + 1}`);
    }
  }
  const duplicates = await page.evaluate(() => {
    const all = [...document.querySelectorAll('[id]')].map((element) => element.id);
    const repeated = [...new Set(all.filter((id, index) => all.indexOf(id) !== index))];
    const isInForm = (id) => [...document.querySelectorAll(`[id="${CSS.escape(id)}"]`)].some((element) => element.closest('.s-contact-form, .newsletter-form'));
    return { inForms: repeated.filter(isInForm), wholePage: repeated };
  });
  check('two: 0 id trùng ở form contact, form bản tin', duplicates.inForms.length === 0, duplicates.inForms);
  if (duplicates.wholePage.length) info('two: id trùng trên cả trang', duplicates.wholePage);
}

/** Đọc lại tới khi vị trí và focus đứng yên; hẹn giờ ở Node vì trang tắt JS không chạy hẹn giờ. */
async function untilStable(page, read) {
  const deadline = Date.now() + 4000;
  let previous = '';
  let sameCount = 0;
  let current;
  while (Date.now() < deadline && sameCount < 3) {
    current = await read();
    const text = JSON.stringify(current);
    sameCount = text === previous ? sameCount + 1 : 0;
    previous = text;
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  return current;
}

const readFocus = (page) => page.evaluate((selector) => {
  const active = document.activeElement;
  const form = active && active.closest(selector);
  const status = form && form.querySelector('.s-contact-form__status');
  const isFormOrStatus = !!form && (active === form || active === status);
  if (!isFormOrStatus) return { active: active ? `${active.tagName}#${active.id}` : null, isFormOrStatus };
  const cover = (element) => {
    const box = element.getBoundingClientRect();
    const y = box.top + 2;
    if (y < 0 || y >= innerHeight) return `ngoài màn hình (${Math.round(box.top)})`;
    for (const share of [0.05, 0.5, 0.95]) {
      const hit = document.elementFromPoint(box.left + box.width * share, y);
      if (hit && !element.contains(hit) && !hit.contains(element)) return `${hit.tagName}.${String(hit.className).slice(0, 50)}`;
    }
    return null;
  };
  return {
    active: active.id,
    form: form.id,
    isFormOrStatus,
    formCover: active === form ? cover(form) : null,
    statusCover: cover(status),
    top: Math.round(active.getBoundingClientRect().top),
    scrollY: Math.round(scrollY),
    isDescribed: form.getAttribute('aria-describedby') === status.id && status.textContent.trim() !== ''
  };
}, FORM);

async function runFocus(session, width) {
  const ids = await formIds(session.page, 2);
  for (const javaScript of [true, false]) {
    const current = javaScript ? session : await openSession(width, { javaScript });
    const mode = javaScript ? 'có JS' : 'tắt JS';
    try {
      for (const [state, query] of [['error', errorQuery()], ['success', SUCCESS_QUERY]]) {
        for (const [target, hash] of [['form 1', ids[0]], ['form 2', ids[1]], ['không #', '']]) {
          await go(current.page, query, hash);
          const got = await untilStable(current.page, () => readFocus(current.page));
          const name = `focus ${mode} ${state} ${target}`;
          if (!hasState(await readForms(current.page), state, name)) break;
          check(`${name}: focus ở form đích hoặc câu trạng thái`, got.isFormOrStatus && (!hash || got.form === hash) && got.isDescribed, got);
          if (got.isFormOrStatus) check(`${name}: đỉnh không bị che`, !got.formCover && !got.statusCover, { formCover: got.formCover, statusCover: got.statusCover, top: got.top, scrollY: got.scrollY });
          else skip(`${name}: đỉnh không bị che`, 'focus không ở form nên không có mốc đo');
          await shot(current.page, `focus-${javaScript ? 'js' : 'nojs'}-${state}-${target.replace(/\W+/g, '')}`);
        }
      }
    } finally {
      if (!javaScript) await current.browser.close();
    }
  }
}

const readLayout = (page) => page.evaluate(() => {
  const root = document.documentElement;
  const sections = [...document.querySelectorAll('.s-contact-form')];
  const scrollRange = () => {
    window.scrollTo(9999, 0);
    const reached = window.scrollX;
    window.scrollTo(0, 0);
    return reached;
  };
  const scrolled = scrollRange();
  // đo lại khi ẩn form: phần cuộn còn lại là của khối khác trên trang
  sections.forEach((section) => section.style.setProperty('display', 'none', 'important'));
  const scrolledWithoutForm = scrollRange();
  sections.forEach((section) => section.style.removeProperty('display'));
  const right = root.clientWidth + 0.5;
  const isShown = (element) => element.checkVisibility({ visibilityProperty: true });
  const nameOf = (element) => `${element.tagName}.${String(element.className).slice(0, 60)}`;
  const inForm = [...document.querySelectorAll('.s-contact-form, .s-contact-form *')].filter(isShown);
  // khung chữ của font tiêu đề cao hơn line-height vài px: chỉ là cắt khi overflow khác visible; dư > 8 px vẫn báo vì đè khối dưới
  const isCut = (element) => {
    const extra = element.scrollHeight - element.clientHeight;
    return element.scrollWidth > element.clientWidth + 1 || extra > (getComputedStyle(element).overflowY === 'visible' ? 8 : 1);
  };
  const canBeCut = (element) => !/^(TEXTAREA|INPUT)$/.test(element.tagName) && getComputedStyle(element).display !== 'inline';
  const box = (form, selector) => {
    const element = form.querySelector(selector);
    return element && isShown(element) ? element.getBoundingClientRect() : null;
  };
  return {
    scrolled,
    scrolledWithoutForm,
    wideInForm: inForm.filter((element) => element.getBoundingClientRect().right > right).map(nameOf),
    cut: inForm.filter((element) => canBeCut(element) && isCut(element)).map(nameOf),
    forms: [...document.querySelectorAll('.s-contact-form__form')].map((form) => {
      const name = box(form, '[name="contact[name]"]');
      const email = box(form, '[name="contact[email]"]');
      const button = box(form, '[type="submit"]');
      return {
        isSameRow: !!name && !!email && Math.abs(name.top - email.top) < 1,
        buttonHeight: button && Math.round(button.height * 10) / 10,
        button: form.querySelector('[type="submit"]').textContent.trim(),
        terms: form.querySelectorAll('.s-contact-form__terms').length
      };
    })
  };
});

function checkLayout(name, got, { width, zoom }) {
  const isOwnFit = got.wideInForm.length === 0 && got.scrolled <= got.scrolledWithoutForm;
  const measured = { scrolled: got.scrolled, scrolledWithoutForm: got.scrolledWithoutForm, wideInForm: got.wideInForm.slice(0, 5) };
  check(`${name}: form không gây cuộn ngang`, isOwnFit, measured);
  if (zoom === 100) check(`${name}: cả trang không cuộn ngang`, got.scrolled === 0, measured);
  else if (got.scrolled && isOwnFit) info(`${name}: ẩn form trang vẫn cuộn ngang, do khối khác`, got.scrolledWithoutForm);
  check(`${name}: chữ không bị cắt`, got.cut.length === 0, got.cut.slice(0, 5));
  const open = got.forms.filter((form) => form.buttonHeight);
  if (!open.length) return;
  const wantsSameRow = width >= TWO_COLUMNS_FROM;
  check(`${name}: nút cao >= 44`, open.every((form) => form.buttonHeight >= 44), open.map((form) => form.buttonHeight));
  check(`${name}: tên, email ${wantsSameRow ? 'chung hàng' : 'xếp dọc'}`, open.every((form) => form.isSameRow === wantsSameRow), open.map((form) => form.isSameRow));
}

async function runLayout({ page }, width) {
  const [first] = await formIds(page, 1);
  for (const [state, stateName, query] of [['', 'thường', ''], ['error', 'error', errorQuery()], ['success', 'success', SUCCESS_QUERY]]) {
    await go(page, query, query ? first : '');
    if (!hasState(await readForms(page), state, `layout ${stateName}`)) continue;
    for (const zoom of [100, 200]) {
      if (zoom === 200) {
        const size = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
        await page.addStyleTag({ content: `html{font-size:${size * 2}px !important}` });
      }
      await settle(page);
      const got = await readLayout(page);
      const name = `layout ${stateName} chữ ${zoom} %`;
      checkLayout(name, got, { width, zoom });
      if (!state && zoom === 100) {
        check(`${name}: nút có chữ`, got.forms.every((form) => form.button), got.forms.map((form) => form.button));
        if (got.forms.length > 1) check(`${name}: terms có ở form 1, 0 phần tử ở form 2`, got.forms[0].terms === 1 && got.forms[1].terms === 0, got.forms.map((form) => form.terms));
      }
      await shot(page, `layout-${state || 'idle'}-${zoom}`);
    }
  }
}

const readMainPage = (page) => page.evaluate(() => {
  window.scrollTo(9999, 0);
  const scrolled = window.scrollX;
  window.scrollTo(0, 0);
  const right = document.documentElement.clientWidth + 0.5;
  const main = document.querySelector('main');
  const sections = [...document.querySelectorAll('.s-main-page')];
  const inContent = (selector) => [...document.querySelectorAll(`.s-main-page ${selector}`)];
  const isWide = (element) => element.getBoundingClientRect().right > right;
  const matchesWidth = (section, name) => (name ? section.classList.contains(`s-main-page--${name}`) : !/s-main-page--/.test(section.className));
  return {
    scrolled,
    sections: sections.length,
    h1: main ? [...main.querySelectorAll('h1')].filter((heading) => !heading.closest('.sn-rich-text')).map((heading) => heading.textContent.trim()) : [],
    typedH1: inContent('.sn-rich-text h1').length,
    widths: ['narrow', '', 'wide'].map((name) => {
      const section = sections.find((item) => matchesWidth(item, name));
      return section ? Math.round(section.querySelector('.s-main-page__inner').getBoundingClientRect().width) : null;
    }),
    columns: Math.max(0, ...inContent('table tr').map((row) => row.cells.length)),
    tables: inContent('.sn-rich-text__table').map((area) => ({ isFocusable: area.tabIndex === 0, name: area.getAttribute('aria-label'), isInside: !isWide(area) })),
    looseTables: inContent('table').filter((table) => !table.closest('.sn-rich-text__table')).length,
    media: ['img', 'iframe'].map((tag) => ({ tag, count: inContent(tag).length, wide: inContent(tag).filter((element) => !element.closest('table') && isWide(element)).length }))
  };
});

async function runPage({ page }, width) {
  if (!PAGE_PATH) return skip('page', 'thiếu PAGE_PATH, ví dụ PAGE_PATH="/pages/<handle>?view=qa-plain"');
  await go(page, '', '', PAGE_PATH);
  await settle(page);
  const got = await readMainPage(page);
  if (!got.sections) throw new Error(`ENV: ${PAGE_PATH} không có section main-page`);
  check('page: đúng một h1 của theme, có chữ', got.h1.length === 1 && got.h1[0] !== '', { h1: got.h1, typedH1: got.typedH1 });
  check('page: trang không cuộn ngang', got.scrolled === 0, got.scrolled);
  if (got.widths.includes(null)) skip('page: ba bề rộng cột', `fixture thiếu bản hẹp, vừa hoặc rộng: ${JSON.stringify(got.widths)}`);
  else if (width >= 1440) check('page: hẹp < vừa < rộng', got.widths[0] < got.widths[1] && got.widths[1] < got.widths[2], got.widths);
  else info('page: ba bề rộng cột', got.widths);
  if (got.columns < 8) skip('page: bảng 8 cột', `nội dung trang chỉ có bảng ${got.columns} cột`);
  else check('page: bảng nằm trong vùng cuộn có tên, focus được', got.looseTables === 0 && got.tables.every((area) => area.isFocusable && area.name && area.isInside), got.tables);
  for (const media of got.media) {
    if (media.count) check(`page: ${media.tag} không tràn`, media.wide === 0, media);
    else skip(`page: ${media.tag} không tràn`, `nội dung trang không có ${media.tag}`);
  }
  await shot(page, 'page');

  if (!PAGE_EMPTY_PATH) return skip('page: tắt tiêu đề và trống nội dung', 'thiếu PAGE_EMPTY_PATH');
  await go(page, '', '', PAGE_EMPTY_PATH);
  const leftovers = await page.locator('.s-main-page').count();
  check('page: tắt tiêu đề và trống nội dung thì 0 phần tử', leftovers === 0, leftovers);
}

/* ---------- gửi thật ---------- */

/** Gửi đúng một lần; trả null khi gặp captcha hoặc trang về không có form (đã ghi CHƯA KIỂM). */
async function sendOnce(page, values, name) {
  const [first] = await formIds(page, 1);
  await go(page);
  for (const [key, value] of Object.entries(values)) await page.locator(`[id="${first}"] [name="contact[${key}]"]`).fill(value);
  watch.allowed = 1;
  const before = watch.posts;
  const posted = page.waitForResponse((response) => isContactPost(response.request()), { timeout: 30000 }).catch(() => null);
  await page.locator(`[id="${first}"] [type="submit"]`).click();
  const response = await posted;
  watch.allowed = 0;
  if (!response) {
    skip(name, `không thấy phản hồi POST /contact sau 30 s (POST đã đếm: ${watch.posts - before}), URL ${page.url()}`);
    return null;
  }
  if (response.status() === 429) markBlocked(response.url());
  await page.waitForURL((url) => /contact_posted|form_type|\/challenge/.test(url.href), { timeout: 30000 }).catch(() => {});
  await page.waitForLoadState('load');
  info(`${name}: URL sau khi gửi`, page.url());
  const isChallenge = page.url().includes('/challenge') || (await page.locator('iframe[src*="captcha"]:visible').count()) > 0;
  if (isChallenge) {
    skip(name, 'Shopify hỏi captcha; dừng ở đây, người dùng thử tay (U3)');
    return null;
  }
  check(`${name}: đúng một POST`, watch.posts - before === 1, watch.posts - before);
  const forms = await readForms(page);
  if (!forms.length) {
    skip(name, 'trang Shopify đưa về không có section contact-form (mất ?view=); đặt section vào template thật rồi thử lại');
    return null;
  }
  return forms;
}

async function runFieldsSend({ page }) {
  if (!CAN_SEND) return skip('fields-send', 'gửi form thật, cần SEND=1');
  const forms = await sendOnce(page, VALUES, 'fields-send');
  if (!forms) return;
  check('fields-send: Shopify báo lỗi với a@b', forms[0].state === 'error', forms[0].state);
  if (forms[0].state !== 'error') return;
  checkValues('fields-send', forms[0], VALUES);
  await measureSentError(page);
}

/** Trạng thái lỗi thật chỉ có một lần mỗi lượt gửi: lưu HTML, đo focus, axe, bố cục ngay, không gửi thêm. */
async function measureSentError(page) {
  const stateDir = path.join(__dirname, '.state', 'contact-form');
  fs.mkdirSync(stateDir, { recursive: true });
  fs.writeFileSync(path.join(stateDir, 'error.html'), await page.content());
  info('fields-send: focus', await untilStable(page, () => readFocus(page)));
  await page.addScriptTag({ path: require.resolve('axe-core', { paths: [path.join(__dirname, '..')] }) });
  for (const zoom of [100, 200]) {
    if (zoom === 200) {
      const size = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
      await page.addStyleTag({ content: `html{font-size:${size * 2}px !important}` });
    }
    for (const width of [320, 375, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await settle(page);
      checkLayout(`fields-send ${width} chữ ${zoom} %`, await readLayout(page), { width, zoom });
      const violations = await page.evaluate(async () => (await window.axe.run('main')).violations.map((item) => `${item.id} ${item.nodes[0].target}`));
      check(`fields-send ${width} chữ ${zoom} %: axe 0 trong main`, violations.length === 0, violations);
      await shot(page, `sent-error-${width}-${zoom}`);
    }
  }
}

async function runSuccessSend({ page }) {
  if (!CAN_SEND) return skip('success-send', 'gửi form thật, cần SEND=1');
  const forms = await sendOnce(page, { name: 'QA test', email: 'qa-contact@example.com', phone: '555-0100', body: 'Automated theme test. Please ignore.' }, 'success-send');
  if (!forms) return;
  const [sent] = forms;
  check('success-send: có câu thành công', sent.state === 'success' && sent.status, { state: sent.state, status: sent.status, fields: sent.fields });
  const before = watch.posts;
  await page.goBack({ waitUntil: 'load' });
  const [back] = await readForms(page);
  check('success-send: Back không gửi lại, form dùng được', watch.posts === before && !!back && back.fields === back.expectedFields, { posts: watch.posts - before, fields: back && back.fields });
}

/* ---------- chạy ---------- */

const RUNNERS = {
  fields: runFields,
  error: runError,
  success: runSuccess,
  two: runTwo,
  focus: runFocus,
  layout: runLayout,
  page: runPage,
  'fields-send': runFieldsSend,
  'success-send': runSuccessSend
};
const isSkipped = (name) => (name === 'page' && !PAGE_PATH) || (name.endsWith('-send') && !CAN_SEND);

async function runWidth(cases, width) {
  let session;
  try {
    const startPath = cases.every((name) => name === 'page') && PAGE_PATH ? PAGE_PATH : FORMS_PATH;
    if (!cases.every(isSkipped)) session = await openSession(width, { startPath });
    for (const name of cases) {
      if (session && name !== 'page' && !isSkipped(name)) await go(session.page);
      await RUNNERS[name](session || {}, width);
    }
    return true;
  } catch (error) {
    console.log(`ERROR ${label} | ${error.message.split('\n')[0]}`);
    return false;
  } finally {
    if (session) await session.browser.close();
  }
}

async function main() {
  const cases = CASES.split(',').filter(Boolean);
  const widths = WIDTHS.split(',').map(Number);
  const isUsable = ['chromium', 'firefox', 'webkit'].includes(BROWSER) && cases.length && cases.every((name) => RUNNERS[name]) && widths.every((width) => width >= 200);
  if (!isUsable) {
    console.error(`Dùng: contact-form.cjs <chromium|firefox|webkit> <bề rộng,…> <${Object.keys(RUNNERS).join(',')}>`);
    process.exitCode = 2;
    return;
  }
  let isComplete = true;
  for (const [index, width] of widths.entries()) {
    label = `${BROWSER} ${width}`;
    isComplete = await runWidth(cases.filter((name) => index === 0 || !name.endsWith('-send')), width);
    if (!isComplete) break;
  }
  label = BROWSER;
  const themeRequests = watch.failedRequests.filter((line) => /\/assets\/|compiled_assets|section_id=/.test(line));
  check('chung: 0 lỗi JS, 0 file theme trả 4xx, 5xx', watch.errors.length === 0 && themeRequests.length === 0, { errors: watch.errors.slice(0, 5), requests: themeRequests.slice(0, 5) });
  if (watch.failedRequests.length > themeRequests.length) info('request 4xx, 5xx khác', [...new Set(watch.failedRequests)].slice(0, 5));
  console.log(`FAILED ${failed} · CHUA KIEM ${unverified}${isComplete ? '' : ' · DUNG GIUA CHUNG, các ca sau chưa chạy'}`);
  process.exitCode = failed ? 1 : !isComplete ? 2 : unverified ? 3 : 0;
}

main();
