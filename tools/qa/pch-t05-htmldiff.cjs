// Cách chạy (từ tools/): node qa/pch-t05-htmldiff.cjs <before.html> <after.html> [outJson]
// Trích từng thẻ <div class="product-card ..." data-product-card> (đếm độ sâu div), chuẩn hóa rồi so byte.
// Trước: bỏ ` color-scheme-N` trong class của product-card__icon--add. Sau: bỏ ` body-xs` trong class của product-card__size.
const fs = require('fs');
const [b, a, out] = process.argv.slice(2);
function cards(html) {
  const res = []; const re = /<div class="product-card[ "][^>]*data-product-card>/g; let m;
  while ((m = re.exec(html))) {
    let i = m.index, depth = 0; const t = /<(\/?)div\b[^>]*>/g; t.lastIndex = i; let x;
    while ((x = t.exec(html))) { depth += x[1] ? -1 : 1; if (!depth) { res.push(html.slice(i, t.lastIndex)); break; } }
  }
  return res;
}
const cls = (s, tag, fn) => s.replace(/<button[^>]*>/g, (h) => h.includes(tag) ? h.replace(/class="([^"]*)"/, (_, c) => `class="${fn(c)}"`) : h);
const A = cards(fs.readFileSync(b, 'utf8')), B = cards(fs.readFileSync(a, 'utf8'));
let lostScheme = 0, bodyXs = 0, bodyXsBefore = 0, schemeAfter = 0;
const nb = A.map((s) => cls(s, 'product-card__icon--add', (c) => { const n = c.replace(/ color-scheme-\d+/g, ''); if (n !== c) lostScheme++; return n; }));
B.forEach((s) => { (s.match(/<button[^>]*product-card__size[^>]*>/g) || []).forEach((h) => { if (/class="[^"]*\bbody-xs\b/.test(h)) bodyXs++; }); if (/product-card__icon--add[^"]*color-scheme/.test(s)) schemeAfter++; });
A.forEach((s) => (s.match(/<button[^>]*product-card__size[^>]*>/g) || []).forEach((h) => { if (/\bbody-xs\b/.test(h)) bodyXsBefore++; }));
const na = B.map((s) => cls(s, 'product-card__size', (c) => c.replace(/ body-xs\b/g, '')));
let diff = 0, first = null;
nb.forEach((s, i) => { if (s !== na[i]) { diff++; if (!first) { let k = 0; while (s[k] === (na[i] || '')[k]) k++; first = { card: i, before: s.slice(Math.max(0, k - 60), k + 240), after: (na[i] || '').slice(Math.max(0, k - 60), k + 240) }; } } });
const r = { before: A.length, after: B.length, differing: diff + Math.abs(A.length - B.length), lostSchemeButtons: lostScheme, schemeStillAfter: schemeAfter, bodyXsAfter: bodyXs, bodyXsBefore, first };
console.log(JSON.stringify(r, null, 1)); if (out) fs.writeFileSync(out, JSON.stringify(r, null, 1));
