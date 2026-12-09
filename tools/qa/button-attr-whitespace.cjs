/*
 * Kiem khoang trang thuoc tinh cua the mo nut class "button" (<button> va <a>).
 * Chay: node tools/qa/button-attr-whitespace.cjs <thu-muc-truoc> <thu-muc-sau> [out.json] [--only-after file1.html,file2.html]
 *   thu-muc-truoc/sau chua cac file .html cung ten. Bo qua thu-muc-truoc neu truyen "-".
 * Do: so nut, so cho dinh (thuoc tinh bat dau ngay sau dau nhay dong), so khoang trang thua truoc '>',
 *     khac biet tap thuoc tinh (ten=gia tri, theo thu tu nut trong trang).
 */
const fs = require('fs'), path = require('path');
function parseTags(html) {
  const out = []; const re = /<(button|a)(?=[\s>])/gi; let m;
  while ((m = re.exec(html))) {
    let i = m.index + m[0].length; const attrs = []; let stuck = 0, trailing = 0, closed = false;
    let prevWasQuoteEnd = false;
    while (i < html.length) {
      const hadWs = /\s/.test(html[i]); let j = i;
      while (j < html.length && /\s/.test(html[j])) j++;
      if (html[j] === '>' ) { trailing = hadWs ? (html.slice(i, j).length > 0 ? 1 : 0) : 0; closed = true; i = j + 1; break; }
      if (html[j] === '/' && html[j + 1] === '>') { closed = true; i = j + 2; break; }
      if (!hadWs && prevWasQuoteEnd) stuck++;
      i = j; let k = i;
      while (k < html.length && !/[\s=>"']/.test(html[k]) && !(html[k] === '/' && html[k + 1] === '>')) k++;
      const name = html.slice(i, k); let val = null; prevWasQuoteEnd = false;
      if (html[k] === '=') {
        k++;
        if (html[k] === '"' || html[k] === "'") { const q = html[k]; const e = html.indexOf(q, k + 1); val = html.slice(k + 1, e); k = e + 1; prevWasQuoteEnd = true; }
        else { let e = k; while (e < html.length && !/[\s>]/.test(html[e])) e++; val = html.slice(k, e); k = e; }
      }
      if (name) attrs.push([name, val]); else k = Math.max(k, i + 1);
      i = k;
    }
    if (!closed) continue;
    const cls = (attrs.find(a => a[0] === 'class') || [0, ''])[1] || '';
    if (!cls.split(/\s+/).includes('button')) continue;
    out.push({ tag: m[1], attrs: attrs.map(a => a[0] + '=' + a[1]), stuck, trailing });
  }
  return out;
}
const [bDir, aDir, outFile] = process.argv.slice(2);
const files = fs.readdirSync(aDir).filter(f => f.endsWith('.html'));
const res = {};
for (const f of files) {
  const after = parseTags(fs.readFileSync(path.join(aDir, f), 'utf8'));
  const r = { buttons_after: after.length, stuck_after: after.reduce((s, t) => s + t.stuck, 0), trailing_after: after.reduce((s, t) => s + t.trailing, 0) };
  if (bDir !== '-' && fs.existsSync(path.join(bDir, f))) {
    const before = parseTags(fs.readFileSync(path.join(bDir, f), 'utf8'));
    r.buttons_before = before.length; r.stuck_before = before.reduce((s, t) => s + t.stuck, 0); r.trailing_before = before.reduce((s, t) => s + t.trailing, 0);
    const diffs = [];
    for (let n = 0; n < Math.max(before.length, after.length); n++) {
      const b = JSON.stringify([before[n] && before[n].tag, before[n] && before[n].attrs]), a = JSON.stringify([after[n] && after[n].tag, after[n] && after[n].attrs]);
      if (a !== b) diffs.push({ index: n, before: before[n], after: after[n] });
    }
    r.attr_diffs = diffs.length; r.diff_detail = diffs.slice(0, 5);
  }
  res[f] = r;
}
const s = JSON.stringify(res, null, 2);
if (outFile) fs.writeFileSync(outFile, s);
console.log(s);
