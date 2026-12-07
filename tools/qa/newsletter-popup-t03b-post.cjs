// PRD-12b Task.03b nhánh lỗi: gửi MỘT POST thật từ form footer (email sai) rồi đọc popup. Tối đa 1 POST.
// Chạy từ tools/: QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/newsletter-popup-t03b-post.cjs <out.json> [email=a@b]
const fs = require('fs');
const { openPreview } = require('./preview.cjs');
(async () => {
  const email = process.argv[3] || 'a@b';
  const { browser, page } = await openPreview({ path: '/', viewport: { width: 1440, height: 900 } });
  const res = {};
  try {
    const form = page.locator('footer form[id$="-Form"]').first();
    await form.locator('input[type=email]').fill(email);
    await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), form.locator('button[type=submit], input[type=submit]').first().click()]);
    await page.waitForTimeout(6500);
    res.url = page.url();
    res.state = await page.evaluate(() => {
      const p = document.querySelector('newsletter-popup'); const d = p && p.querySelector('dialog'); const a = document.activeElement;
      return { posted: p && p.dataset.posted, modal: d && d.matches(':modal'), open: d && d.hasAttribute('open'), anyModal: !!document.querySelector('dialog:modal'), active: a && (a.tagName + '#' + a.id), activeInDialog: !!(d && a && d.contains(a)), subscribed: localStorage.getItem('stf-newsletter-subscribed'), title: document.title, bodyHead: document.body.innerText.slice(0, 120) };
    });
  } catch (e) { res.error = e.message; }
  fs.writeFileSync(process.argv[2], JSON.stringify(res, null, 1));
  console.log(JSON.stringify(res, null, 1));
  await browser.close();
})();
