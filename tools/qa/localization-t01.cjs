/**
 * localization-t01.cjs — PRD-06 Task.01: AC-N2 (header 1440 + drawer 375 dùng chung 1 dialog, chọn nước) và AC-N3 (JS tắt).
 * Chạy từ tools/: STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/localization-t01.cjs <n2|n3> <chromium|firefox|webkit> [path] [outDir]
 *  n2: JS bật, flow header 1440 và flow drawer 375 (mở Menu trước). n3: JS tắt (javaScriptEnabled:false), cùng 2 flow.
 * Mỗi flow: bấm toggle -> dialog mở -> chọn nước đích (mặc định Austria, mã AT) -> trang tải lại cùng path,
 * đọc tên nút toggle + aria-current -> chọn lại Vietnam (VN). Mật khẩu qua env, không ghi file.
 */
const pw = require('@playwright/test');
const { STORE, THEME_ID } = require('./preview.cjs');

const [mode = 'n2', engine = 'chromium', path = '/?view=qa-localization', outDir = ''] = process.argv.slice(2);
const TARGET = process.env.TARGET_CODE || 'AT';
const BACK = process.env.BACK_CODE || 'VN';

(async () => {
  const browser = await pw[engine].launch();
  const out = { mode, engine, flows: [], console: [], failed: [] };
  for (const flow of ['header', 'drawer']) {
    const mobile = flow === 'drawer';
    const ctx = await browser.newContext({
      viewport: mobile ? { width: 375, height: 800 } : { width: 1440, height: 900 },
      hasTouch: mobile && engine !== 'firefox', isMobile: mobile && engine === 'chromium',
      javaScriptEnabled: mode !== 'n3',
    });
    const page = await ctx.newPage();
    page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) out.console.push(`${flow} ${m.type()}: ${m.text()}`); });
    page.on('pageerror', (e) => out.console.push(`${flow} pageerror: ${e.message}`));
    page.on('response', (r) => { if (r.status() >= 400) out.failed.push(`${flow} ${r.status()} ${r.url()}`); });
    const r = { flow, steps: {} };
    try {
      await page.goto(`${STORE}/password`);
      const input = await page.$('input[type=password]');
      if (input) { await input.fill(process.env.STORE_PASSWORD); await Promise.all([page.waitForNavigation(), input.press('Enter')]); }
      const url = `${STORE}${path}${path.includes('?') ? '&' : '?'}preview_theme_id=${THEME_ID}`;
      await page.goto(url, { waitUntil: 'load' });
      r.dialogCount = await page.locator('dialog[id^="Localization-"]').count();
      const dlg = page.locator('dialog[id^="Localization-"]').first();
      r.dialogId = await dlg.getAttribute('id');
      for (const [step, code] of [['to', TARGET], ['back', BACK]]) {
        let toggle;
        if (flow === 'header') toggle = page.locator('.localization-form__trigger--header .localization-form__toggle:visible').first();
        else {
          await page.locator('.site-header__menu').first().click();
          await page.locator('dialog[id^="MenuDrawer-"][open]').first().waitFor();
          toggle = page.locator('dialog[id^="MenuDrawer-"] .localization-form__toggle').first();
        }
        const sel = `dialog[id^="Localization-"] button[name="country_code"][value="${code}"]`;
        r.steps[step] = { toggleCommandfor: await toggle.getAttribute('commandfor'), toggleBefore: (await toggle.locator('.visually-hidden').first().textContent()).trim() };
        await toggle.click();
        await page.locator('dialog[id^="Localization-"][open]').first().waitFor({ timeout: 5000 });
        r.steps[step].dialogOpen = true;
        const opt = page.locator(sel);
        r.steps[step].optionAriaCurrentBefore = await opt.getAttribute('aria-current');
        const before = page.url();
        await Promise.all([page.waitForNavigation({ waitUntil: 'load', timeout: 20000 }), opt.click()]);
        r.steps[step].urlBefore = before.replace(/preview_theme_id=\d+/, '');
        r.steps[step].urlAfter = page.url().replace(/preview_theme_id=\d+/, '');
        const t2 = page.locator('.localization-form__toggle').first();
        r.steps[step].toggleAfter = (await t2.locator('.visually-hidden').first().textContent()).trim();
        r.steps[step].ariaCurrentOnTarget = await page.locator(sel).getAttribute('aria-current');
        r.steps[step].ariaCurrentCount = await page.locator('dialog[id^="Localization-"] [name="country_code"][aria-current]').count();
        r.steps[step].dialogClosedAfterReload = (await page.locator('dialog[id^="Localization-"][open]').count()) === 0;
        if (outDir) await page.screenshot({ path: `${outDir}/loc-${mode}-${engine}-${flow}-${step}.png` });
      }
    } catch (e) { r.error = e.message.split('\n')[0]; }
    out.flows.push(r);
    await ctx.close();
  }
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
