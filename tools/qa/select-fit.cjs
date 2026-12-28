/**
 * select-fit.cjs: ô chọn biến thể không cắt giá trị thành "…" (docs/tasks/home-feedback-3.md, V1-V5), trang thật.
 * Chạy: QA_BASE=http://127.0.0.1:9239 node tools/qa/select-fit.cjs [chromium|firefox|webkit]
 * Bề rộng chữ đo bằng <span> cùng font và letter-spacing: canvas bỏ sót letter-spacing (khoảng 8px ở chữ 200%), còn
 * scrollWidth của <select> không báo chữ bị cắt. Chấm mọi giá trị trong ô, không chỉ giá trị đang chọn.
 * Thoát: 0 đạt, 1 có FAIL, 2 lỗi môi trường.
 */
process.env.QA_NO_POPUP = process.env.QA_NO_POPUP || '1';
const { openPreview } = require('./preview.cjs');

const [, , engine = 'chromium'] = process.argv;
const CASES = [['375', 375, 812, ''], ['320', 320, 568, ''], ['375-200', 375, 812, '32px']];
let failures = 0;
const check = (name, ok, data) => {
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${engine} ${name} ${JSON.stringify(data)}`);
};

// chạy trong trang: mọi giá trị của ô có vừa chỗ của ô khi chính giá trị đó được chọn không
const fit = (select) => {
  const probe = document.createElement('span');
  const style = getComputedStyle(select);
  ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'letterSpacing', 'textTransform'].forEach((p) => { probe.style[p] = style[p]; });
  Object.assign(probe.style, { position: 'absolute', visibility: 'hidden', whiteSpace: 'pre' });
  document.body.append(probe);
  const index = select.selectedIndex;
  const rows = [...select.options].map((option, i) => {
    select.selectedIndex = i; // không phát sự kiện change; field-sizing co ô theo giá trị
    probe.textContent = option.text.trim();
    const now = getComputedStyle(select);
    const room = select.clientWidth - parseFloat(now.paddingLeft) - parseFloat(now.paddingRight);
    return { value: option.text.trim(), need: Math.round(probe.getBoundingClientRect().width * 10) / 10, room: Math.round(room * 10) / 10 };
  });
  select.selectedIndex = index;
  probe.remove();
  const cut = rows.filter((r) => r.need > r.room + 0.5);
  return { values: rows.length, widest: rows.reduce((a, b) => (b.need > a.need ? b : a)), cut };
};

(async () => {
  const mobile = engine !== 'firefox';
  const { browser, page } = await openPreview({
    path: '/', browserName: engine, viewport: { width: 375, height: 812 },
    contextOptions: mobile ? { isMobile: true, hasTouch: true } : {},
  });
  const wait = (ms) => page.waitForTimeout(ms);
  let measured = 0;
  const loaded = () => page.waitForFunction(() => {
    const c = document.querySelector('dialog[open] [data-look-product-content]');
    return c && c.querySelector('[name=add], a[href]') && !c.matches('[aria-busy=true]');
  }, null, { timeout: 15000 });

  for (const [name, width, height, font] of CASES) {
    await page.setViewportSize({ width, height });
    await page.evaluate((f) => { document.documentElement.style.fontSize = f; }, font);
    await wait(700);

    const sets = page.locator('outfit-set');
    for (let s = 0; s < (await sets.count()); s += 1) {
      const selects = sets.nth(s).locator('[data-set-item] select');
      for (let i = 0; i < (await selects.count()); i += 1) {
        const result = await selects.nth(i).evaluate(fit);
        if (result.widest.room <= 0) { console.log(`INFO ${engine} ${name} outfit ${s} select ${i} không hiện (tab ẩn)`); continue; }
        measured += 1;
        check(`${name} outfit ${s} select ${i}`, result.cut.length === 0, result);
      }
      const titles = await sets.nth(s).locator('.sn-outfit-set__title').evaluateAll((all) => all.map((e) => Math.round(e.getBoundingClientRect().height * 10) / 10).filter(Boolean));
      if (titles.length) check(`${name} outfit ${s} title link >= 24px`, titles.every((h) => h >= 24), titles);
    }

    await page.locator('shoppable-gallery [data-look-open]').first().evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await wait(700);
    await page.locator('shoppable-gallery [data-look-open]').first().focus();
    await page.keyboard.press('Enter');
    await wait(300);
    await loaded();
    await wait(700);
    const thumbs = page.locator('dialog[open] [data-look-product]');
    for (let i = 0; i < (await thumbs.count()); i += 1) {
      await thumbs.nth(i).focus();
      await wait(200);
      const clipped = await thumbs.nth(i).evaluate((e) => {
        const r = e.getBoundingClientRect();
        let p = e.parentElement;
        while (p && getComputedStyle(p).overflowX === 'visible') p = p.parentElement;
        const b = p ? p.getBoundingClientRect() : { left: 0, right: innerWidth };
        return Math.round(Math.max(0, b.left - r.left, r.right - b.right));
      });
      check(`${name} look thumb ${i} whole when focused`, clipped === 0, { clipped });
      await page.keyboard.press('Enter');
      await wait(300);
      await loaded();
      await wait(500);
      const select = page.locator('dialog[open] [data-look-variant]');
      if (!(await select.count())) continue;
      const result = await select.first().evaluate(fit);
      measured += 1;
      check(`${name} look product ${i}`, result.cut.length === 0, result);
    }
    if (name === '320') {
      // từ ảnh nhỏ đầu tiên lùi về hai nút lên/xuống khi cửa sổ đang cuộn ở cuối
      await page.locator('dialog[open] [data-look-product]').first().focus();
      await page.locator('dialog[open] .overlay-dialog__body').evaluate((e) => e.scrollTo({ top: e.scrollHeight, behavior: 'instant' }));
      await wait(300);
      const back = engine === 'webkit' ? 'Alt+Shift+Tab' : 'Shift+Tab';
      const seen = [];
      for (let i = 0; i < 4 && !seen.some((x) => x.step === '-1'); i += 1) {
        await page.keyboard.press(back);
        await wait(400);
        seen.push(await page.evaluate(() => {
          const e = document.activeElement;
          const a = e.getBoundingClientRect();
          const c = document.querySelector('dialog[open] .overlay-dialog__close').getBoundingClientRect();
          return { step: e.dataset.lookStep, box: [a.top, a.bottom].map(Math.round), close: [c.top, c.bottom].map(Math.round), over: a.top < c.bottom && a.bottom > c.top && a.left < c.right && a.right > c.left };
        }));
      }
      const previous = seen.find((x) => x.step === '-1');
      check('320 Previous look clear of Close when focused', !!previous && !previous.over, seen);
    }
    const sideways = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    check(`${name} no sideways scroll`, sideways <= 0, { sideways });
    await page.keyboard.press('Escape');
    await wait(700);
  }
  if (!measured) check('có ô chọn để đo', false, { measured });
  await browser.close();
  console.log(`FAIL=${failures} đã đo ${measured} ô`);
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error('ERROR', e.message); process.exit(2); });
