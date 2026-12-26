// "Notify me" and contact page forms: do field, button or form move once Shopify adds its captcha element? Nothing is submitted.
// node notify-form-captcha-gap.cjs <notify|contact> [now|old] [chromium|firefox|webkit]   old = serve the stylesheet before FIX-71 (must FAIL)
// Env: STORE_PASSWORD, QA_BASE, QA_NO_POPUP=1. QA_PATH overrides the page (notify needs a sold-out product).
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { openPreview, settle, safeGoto, STORE } = require('./preview.cjs');

const REPO = path.resolve(__dirname, '../..');
const FORMS = {
  notify: { file: 'snippets/notify-form.liquid', path: '/products/qa-sold-out', form: '.notify-form__form', field: '.notify-form__input', button: '.notify-form__submit', toggle: '.notify-form__toggle' },
  contact: { file: 'sections/contact-form.liquid', path: '/pages/contact', form: '.s-contact-form__form', field: '.s-contact-form__input[type=email]', button: '.s-contact-form__submit' },
};
const CAPTCHA_WAIT_MS = 8000;
const [name = 'notify', version = 'now', browserName = 'chromium'] = process.argv.slice(2);
const target = FORMS[name];
const pagePath = process.env.QA_PATH || target.path;
const isOld = version === 'old';
const BEFORE_FIX = 'cb195b6d'; // pinned: HEAD holds the fix once it is committed

const stylesheetOf = (source) => source.match(/\{%-?\s*stylesheet\s*-?%\}([\s\S]*?)\{%-?\s*endstylesheet/)[1].replace(/\r\n/g, '\n').trim();
const cssNow = stylesheetOf(fs.readFileSync(path.join(REPO, target.file), 'utf8'));
const cssHead = stylesheetOf(spawnSync('git', ['show', BEFORE_FIX + ':' + target.file], { cwd: REPO, encoding: 'utf8' }).stdout);

const read = (page) => page.evaluate((t) => {
  const form = document.querySelector(t.form);
  const box = (node) => {
    const r = node.getBoundingClientRect();
    return [r.left + scrollX, r.top + scrollY, r.width, r.height].map((n) => Math.round(n * 100) / 100).join('/');
  };
  const captcha = form.querySelector('.h-captcha');
  const style = captcha && getComputedStyle(captcha);
  return {
    field: box(form.querySelector(t.field)),
    button: box(form.querySelector(t.button)),
    form: box(form),
    divs: [...form.children].filter((node) => node.tagName === 'DIV').map((node) => node.className),
    captcha: captcha && [style.display, style.visibility, style.position, box(captcha)].join(' '),
    iframes: document.querySelectorAll('iframe[src*=hcaptcha]').length,
    scrollWidth: document.documentElement.scrollWidth,
  };
}, target);

const tabFrom = async (page, field) => {
  await field.focus();
  const order = [];
  for (let i = 0; i < 3; i += 1) {
    await page.keyboard.press('Tab');
    order.push(await page.evaluate(() => {
      const node = document.activeElement;
      return node.tagName + '.' + String(node.className).split(' ')[0];
    }));
  }
  return order;
};

(async () => {
  let failures = 0;
  for (const width of [320, 1440]) {
    const { browser, context, page } = await openPreview({ path: pagePath, browserName, viewport: { width, height: 900 }, noPopup: true });
    await context.route((url) => /\/contact$/.test(url.pathname) && !url.pathname.startsWith('/pages/'), (route) => (route.request().method() === 'POST' ? route.abort() : route.continue()));
    let served = null;
    await context.route((url) => url.pathname.endsWith('/compiled_assets/styles.css'), async (route) => {
      const response = await route.fetch();
      const body = (await response.text()).replace(/\r\n/g, '\n');
      served = body.includes(cssNow);
      await route.fulfill({ response, body: isOld ? body.replace(cssNow, () => cssHead) : body });
    });
    await safeGoto(page, STORE + pagePath, { waitUntil: 'load' });
    if (target.toggle) await page.locator(target.toggle).first().click();
    const field = page.locator(`${target.form} ${target.field}`).first();
    await field.scrollIntoViewIfNeeded();
    await settle(page);
    await page.waitForTimeout(1000);
    const before = await read(page);
    await field.click();
    await field.pressSequentially('qa', { delay: 80 });
    await page.waitForTimeout(CAPTCHA_WAIT_MS);
    const after = await read(page);
    const tab = await tabFrom(page, field);
    const same = ['field', 'button', 'form'].every((key) => before[key] === after[key]);
    const alive = !!after.captcha && !/none|hidden/.test(after.captcha) && after.iframes > 0;
    // WebKit does not pass the route, so served stays null there: the computed position proves the rule arrived
    const ruled = served === true || (!isOld && name === 'notify' && / absolute /.test(after.captcha));
    const ok = same && alive && ruled;
    if (!ok) failures += 1;
    console.log(ok ? 'PASS' : 'FAIL', name, isOld ? BEFORE_FIX : 'now', browserName, width, JSON.stringify({ served, same, alive, before, after, tab }));
    await browser.close();
  }
  console.log('FAIL=' + failures);
  process.exitCode = failures ? 1 : 0;
})().catch((error) => { console.error(error.message); process.exit(2); });
