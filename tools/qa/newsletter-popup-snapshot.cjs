// PRD-12b Task.01a: chụp outerHTML của <newsletter-popup> từ HTML SERVER (không qua JS) cho 3 trạng thái.
//   default.html = GET /   ·   success.html = GET /?customer_posted=true   ·   error.html = POST /contact MỘT lần, email "a@b"
// Chạy từ tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/newsletter-popup-snapshot.cjs <outDir> [email=a@b]
// Chuẩn hóa để so diff được: authenticity_token -> TOKEN, section id (shopify-section-/data-section-id hậu tố) giữ nguyên (ổn định).
// Gặp 429/captcha/challenge/password: ghi UNVERIFIED vào <outDir>/status.json, không lặp. Ghi status.json (URL, status, giờ, data-posted).
const fs = require('fs');
const path = require('path');
const { openPreview, STORE, safeRequest } = require('./preview.cjs');

const outDir = process.argv[2];
const email = process.argv[3] || 'a@b';
if (!outDir) { console.error('thiếu <outDir>'); process.exit(2); }
fs.mkdirSync(outDir, { recursive: true });

const extract = (html) => {
  const m = html.match(/<newsletter-popup\b[\s\S]*?<\/newsletter-popup>/);
  if (!m) return null;
  return m[0].replace(/(name="authenticity_token"[^>]*value=")[^"]*(")/g, '$1TOKEN$2')
    .replace(/(value=")[^"]*("[^>]*name="authenticity_token")/g, '$1TOKEN$2');
};
const posted = (s) => (s && (s.match(/<newsletter-popup\b[^>]*?data-posted="([^"]*)"/) || [])[1]) || null;

(async () => {
  const { browser, context } = await openPreview({ path: '/' });
  const status = {};
  try {
    const q = (p) => (QA_BASE_ONLY ? p : p + (p.includes('?') ? '&' : '?') + 'preview_theme_id=' + require('./preview.cjs').THEME_ID);
    const QA_BASE_ONLY = !!require('./preview.cjs').QA_BASE;
    const req = context.request;
    const jobs = [['default', '/'], ['success', '/?customer_posted=true']];
    let defaultHtml = null;
    for (const [name, p] of jobs) {
      const url = STORE + q(p);
      const res = await safeRequest(req, 'GET', url);
      const html = await res.text();
      if (name === 'default') defaultHtml = html;
      const el = extract(html);
      status[name] = { method: 'GET', url, http: res.status(), at: new Date().toISOString(), dataPosted: posted(el), bytes: el ? el.length : 0 };
      if (el) fs.writeFileSync(path.join(outDir, name + '.html'), el + '\n');
    }
    // error: POST thật một lần
    const form = defaultHtml.match(/<form[^>]*id="NewsletterPopup-Form"[\s\S]*?<\/form>/);
    if (process.env.SKIP_POST) { status.error = { skipped: "SKIP_POST=1 (chỉ GET)" }; }
    else if (!form) { status.error = { unverified: 'không thấy form NewsletterPopup-Form trong default' }; }
    else {
      const action = (form[0].match(/action="([^"]*)"/) || [])[1] || '/contact';
      const fields = {};
      for (const m of form[0].matchAll(/<input\b[^>]*>/g)) {
        const n = (m[0].match(/name="([^"]*)"/) || [])[1]; const v = (m[0].match(/value="([^"]*)"/) || [])[1] || '';
        if (n && /type="hidden"/.test(m[0])) fields[n] = v.replace(/&amp;/g, '&');
      }
      fields['contact[email]'] = email;
      const url = STORE + action.split('#')[0];
      const res = await safeRequest(req, 'POST', url, { form: fields, maxRedirects: 5 });
      const html = await res.text();
      const el = extract(html);
      status.error = { method: 'POST', url, finalUrl: res.url(), fields: Object.keys(fields), email, http: res.status(), at: new Date().toISOString(), dataPosted: posted(el), bytes: el ? el.length : 0 };
      if (el) fs.writeFileSync(path.join(outDir, 'error.html'), el + '\n');
      else status.error.unverified = 'phản hồi không chứa <newsletter-popup> (captcha/challenge?): ' + html.slice(0, 200).replace(/\s+/g, ' ');
    }
  } finally { await browser.close(); }
  fs.writeFileSync(path.join(outDir, 'status.json'), JSON.stringify(status, null, 2));
  console.log(JSON.stringify(status, null, 2));
})().catch((e) => { console.error('LỖI', e.message); process.exit(1); });
