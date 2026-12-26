// Footer (inline) and popup form: do field, button or form move once Shopify adds its captcha element? Nothing is submitted.
// node newsletter-captcha-gap.cjs <popup|inline> [now|old] [chromium|firefox|webkit]   old = serve the stylesheet before FIX-70 (must FAIL)
const fs = require('fs');
const { spawnSync } = require('child_process');
const REPO = require('path').resolve(__dirname, '../..');
const FILE = 'snippets/newsletter-form.liquid';
const { openPreview, settle, safeGoto, STORE } = require(REPO + '/tools/qa/preview.cjs');
const BEFORE_FIX = 'cb195b6d'; // pinned: HEAD holds the fix once it is committed
const variant = process.argv[2] || 'popup';
const old = process.argv[3] === 'old';
const browserName = process.argv[4] || 'chromium';
const css = (s) => s.match(/\{% stylesheet %\}([\s\S]*?)\{% endstylesheet/)[1].replace(/\r\n/g, '\n').trim();
const now = css(fs.readFileSync(`${REPO}/${FILE}`, 'utf8'));
const head = css(spawnSync('git', ['show', BEFORE_FIX + ':' + FILE], { cwd: REPO, encoding: 'utf8' }).stdout);
const read = (page) => page.evaluate((v) => {
  const form = document.querySelector('.newsletter-form--' + v);
  const box = (n) => { const r = n.getBoundingClientRect(); return [r.left, r.top + (v === 'inline' ? scrollY : 0), r.width, r.height].map((x) => Math.round(x * 100) / 100).join('/'); };
  const cap = form.querySelector('.h-captcha');
  const cs = cap && getComputedStyle(cap);
  return {
    field: box(form.querySelector('.newsletter-form__input')), button: box(form.querySelector('.newsletter-form__submit')), form: box(form),
    divs: [...form.children].filter((n) => n.tagName === 'DIV').map((n) => n.className),
    captcha: cap && [cs.display, cs.visibility, cs.position, box(cap)].join(' '),
    iframes: [...document.querySelectorAll('iframe[src*=hcaptcha]')].length,
    scrollW: document.documentElement.scrollWidth,
  };
}, variant);
(async () => {
  let bad = 0;
  for (const width of [320, 1440]) {
    const { browser, context, page } = await openPreview({ path: '/collections/all', browserName, viewport: { width, height: 900 }, noPopup: variant === 'inline' });
    let swapped = !old;
    if (old) await context.route((u) => u.pathname.endsWith('/compiled_assets/styles.css'), async (route) => {
      const response = await route.fetch();
      const body = (await response.text()).replace(/\r\n/g, '\n');
      swapped = body.includes(now);
      await route.fulfill({ response, body: body.replace(now, () => head) });
    });
    if (old || variant === 'popup') {
      await page.evaluate(() => { localStorage.removeItem('stf-newsletter-dismissed'); localStorage.removeItem('stf-newsletter-subscribed'); });
      await safeGoto(page, STORE + (variant === 'popup' ? '/' : '/collections/all'), { waitUntil: 'load' });
    }
    if (variant === 'popup') await page.waitForFunction(() => document.querySelector('newsletter-popup dialog')?.open, null, { timeout: 25000 });
    await settle(page);
    const field = page.locator(`.newsletter-form--${variant} .newsletter-form__input`);
    await field.scrollIntoViewIfNeeded();
    const before = await read(page);
    await field.click();
    await field.pressSequentially('qa', { delay: 80 });
    await page.waitForTimeout(8000);
    const after = await read(page);
    const same = ['field', 'button', 'form'].every((k) => before[k] === after[k]);
    const alive = !!after.captcha && !/none|hidden/.test(after.captcha) && after.iframes > 0;
    if (!old) swapped = / absolute /.test(after.captcha); // the rule reached the page
    if (!same || !alive || !swapped) bad += 1;
    console.log(same && alive && swapped ? 'PASS' : 'FAIL', variant, old ? BEFORE_FIX : 'now', width, JSON.stringify({ swapped, same, alive, before, after }));
    await browser.close();
  }
  console.log('FAIL=' + bad);
  process.exitCode = bad ? 1 : 0;
})();
