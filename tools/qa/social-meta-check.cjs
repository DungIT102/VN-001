// FIX-36: đếm thẻ og/twitter/description/canonical trong <head>; PASS/FAIL từng trang, thoát 1 khi FAIL
// node social-meta-check.cjs <path> [<path>...]   (env BASE, default http://127.0.0.1:9239)
// MSYS rewrites leading-slash args in Git Bash, so paths may be passed without the slash.
const { execFileSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const base = process.env.BASE || 'http://127.0.0.1:9239';
const required = ['og:site_name', 'og:url', 'og:title', 'og:type', 'twitter:card'];
let failed = false;

process.argv.slice(2).forEach((arg, index) => {
  const route = '/' + arg.replace(/^\/+/, '');
  const file = path.join(__dirname, '.state', `social-meta-${index}.html`);
  const status = execFileSync('curl', ['-s', '-o', file, '-w', '%{http_code}', base + route]).toString();
  const html = fs.readFileSync(file, 'utf8');
  const head = (html.match(/<head[\s\S]*?<\/head>/i) || [''])[0];
  const tags = head.match(/<meta\b[^>]*>|<link\b[^>]*rel=["']canonical["'][^>]*>/gi) || [];
  const attr = (tag, name) => (tag.match(new RegExp(`\\b${name}=["']([^"']*)["']`, 'i')) || [])[1];
  const byKey = (key) => tags.filter((t) => attr(t, 'property') === key || attr(t, 'name') === key);
  const canonical = tags.filter((t) => /rel=["']canonical["']/i.test(t));
  const errors = [];

  required.forEach((key) => {
    if (byKey(key).length !== 1) errors.push(`${key}=${byKey(key).length}`);
  });
  if (canonical.length !== 1) errors.push(`canonical=${canonical.length}`);
  if (byKey('og:image').length > 1) errors.push(`og:image=${byKey('og:image').length}`);
  if (byKey('description').length > 1) errors.push(`description=${byKey('description').length}`);
  const ogUrl = byKey('og:url')[0];
  if (ogUrl && canonical[0] && attr(ogUrl, 'content') !== attr(canonical[0], 'href')) errors.push('og:url!=canonical');
  const type = byKey('og:type')[0];
  if (route.startsWith('/products/') && type && attr(type, 'content') !== 'product') errors.push('og:type!=product');
  const ours = tags.filter((t) => /(property|name)=["'](og:|twitter:|description)/i.test(t));
  if (ours.some((t) => !(attr(t, 'content') || '').trim() && !/content="[^"]+"/.test(t))) errors.push('empty content');
  if (ours.some((t) => /&amp;(amp|quot|lt|gt|#\d+);/.test(t) && !/og:image/.test(t))) errors.push('double escape');

  if (errors.length) failed = true;
  console.log(`${errors.length ? 'FAIL' : 'PASS'} ${route} [${status}] og:image=${byKey('og:image').length} description=${byKey('description').length} ${errors.join(', ')}`);
  if (process.env.SHOW === route.slice(1)) ours.concat(canonical).forEach((t) => console.log(t));
});

process.exit(failed ? 1 : 0);
