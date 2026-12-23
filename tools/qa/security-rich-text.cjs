/* SEC-03, SEC-04: HTML vô hại nằm trong thuộc tính phải vẫn vô hại sau snippets/rich-text.liquid (fixture ?view=qa-sec-rich-text).
   Từ tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=… QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 timeout 110 node qa/security-rich-text.cjs
   In PASS/FAIL từng mẫu; "raw" là đối chứng (in thẳng, không qua phép chèn). Thoát 1 khi có FAIL, 2 khi không đo được. */
const { openPreview } = require('./preview.cjs');

(async () => {
  const { browser, page } = await openPreview({ path: '/?view=qa-sec-rich-text', browserName: 'chromium', viewport: { width: 1280, height: 900 } });
  try {
    if (!(await page.locator('[data-qa="raw"]').count())) throw new Error('fixture không render: ' + page.url());
    await page.locator('[data-qa="size-chart-replace"]').scrollIntoViewIfNeeded();
    await page.waitForTimeout(2000);
    const result = await page.evaluate(() => ({
      flag: window.__sec ?? null,
      cases: [...document.querySelectorAll('[data-qa]')].map((el) => ({
        name: el.dataset.qa,
        live: el.querySelectorAll('[data-sec], [onfocus]').length,
        html: el.innerHTML.trim().slice(0, 260),
      })),
    }));
    console.log('window.__sec =', result.flag);
    result.cases.forEach((item) => console.log(item.live ? 'FAIL' : 'PASS', item.name, '\n   ', item.html));
    process.exitCode = result.flag !== null || result.cases.some((item) => item.live) ? 1 : 0;
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error.message);
  process.exit(2);
});
