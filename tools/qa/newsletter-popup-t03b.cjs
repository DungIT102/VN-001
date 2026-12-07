// PRD-12b Task.03b: popup newsletter khi gửi từ footer (hash) vs popup. AC-T03b-N1/A1.
// Chạy từ tools/: QA_BASE=http://127.0.0.1:9239 MSYS_NO_PATHCONV=1 node qa/newsletter-popup-t03b.cjs <out.json> [chromium|firefox|webkit]
// Mỗi URL x viewport = context mới (localStorage rỗng). Ghi modal/open/subscribed/activeElement/lỗi console.
const fs = require('fs');
const { openPreview } = require('./preview.cjs');
const out = process.argv[2];
const engine = process.argv[3] || 'chromium';
(async () => {
  const sizes = [{ width: 1440, height: 900 }, { width: 375, height: 800 }];
  const rows = [];
  let fid = null;
  {
    const { browser, page } = await openPreview({ path: '/', browserName: engine, viewport: sizes[0] });
    fid = await page.evaluate(() => { const f = document.querySelector('footer form[id$="-Form"], .site-footer form[id$="-Form"]'); return f && f.id; });
    await browser.close();
  }
  const urls = [
    '/?customer_posted=true#' + fid,
    '/?customer_posted=true#NewsletterPopup-Form',
    '/?customer_posted=true',
    '/?form_type=customer&utf8=%E2%9C%93#' + fid,
    '/',
  ];
  for (const vp of sizes) for (const u of urls) {
    const { browser, page } = await openPreview({ path: u, browserName: engine, viewport: vp });
    const errs = [];
    page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text()); });
    page.on('pageerror', (e) => errs.push('pageerror ' + e.message));
    const delay = await page.evaluate(() => { const p = document.querySelector('newsletter-popup'); return p ? Number(p.dataset.delay || 0) : null; });
    const wait = u === '/' ? (delay || 0) * 1000 + 1500 : 2500;
    await page.waitForTimeout(wait); // chờ hẹn giờ popup (không có điều kiện DOM để đợi vắng mặt)
    const r = await page.evaluate(() => {
      const d = document.querySelector('newsletter-popup dialog');
      const a = document.activeElement;
      return {
        hasDialog: !!d, modal: d ? d.matches(':modal') : null, open: d ? d.hasAttribute('open') : null,
        subscribed: localStorage.getItem('stf-newsletter-subscribed'), dismissed: localStorage.getItem('stf-newsletter-dismissed'),
        anyModal: !!document.querySelector('dialog:modal'),
        activeInDialog: !!(d && a && d.contains(a)), active: a ? a.tagName + '#' + a.id + '.' + a.className : null,
        dataPosted: (document.querySelector('newsletter-popup') || {}).dataset ? document.querySelector('newsletter-popup').dataset.posted : null,
        hash: location.hash,
      };
    });
    rows.push({ url: u, vp: vp.width, delay, ...r, errs });
    await browser.close();
  }
  fs.mkdirSync(require('path').dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify({ engine, fid, at: new Date().toISOString(), rows }, null, 1));
  console.log(JSON.stringify({ fid, rows }, null, 1));
})().catch((e) => { console.error(e.message); process.exit(1); });
