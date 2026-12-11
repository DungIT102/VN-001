// PRD-08c T02b: so anh nghi baseline vs after (cung ten file) bang canvas; in kich thuoc va % pixel khac (nguong 16/255 moi kenh) cho toan anh va cho dai duoi vung anh.
// Chay (tu tools/): node qa/pch-t02b-diff.cjs <dirBase> <dirAfter> <outDir> ; vung anh = tren cung den mediaH px (tham so qua env MEDIA_RATIO, mac dinh 1.25 * chieu rong)
const { chromium } = require('@playwright/test');
const fs = require('fs'), path = require('path');
(async () => {
  const [a, b, out] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
  const files = fs.readdirSync(a).filter((f) => f.endsWith('-rest.png') && fs.existsSync(path.join(b, f)));
  const br = await chromium.launch(); const page = await br.newPage();
  await page.setContent('<canvas id=c></canvas>');
  for (const f of files) {
    const A = fs.readFileSync(path.join(a, f)).toString('base64'), B = fs.readFileSync(path.join(b, f)).toString('base64');
    const r = await page.evaluate(async ([A, B]) => {
      const load = (s) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.src = 'data:image/png;base64,' + s; });
      const [ia, ib] = await Promise.all([load(A), load(B)]);
      const px = (i) => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, i.width, i.height); };
      const da = px(ia), db = px(ib);
      const res = { a: [ia.width, ia.height], b: [ib.width, ib.height] };
      if (ia.width !== ib.width) return res;
      // bottom-aligned compare of the info zone: last H rows, H = min(h) - mediaH
      const w = ia.width, mediaH = Math.round(w * 1.25);
      const H = Math.min(ia.height, ib.height) - mediaH;
      let diff = 0, tot = 0;
      for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) {
        const pa = ((ia.height - 1 - y) * w + x) * 4, pb = ((ib.height - 1 - y) * w + x) * 4; tot++;
        if (Math.abs(da.data[pa] - db.data[pb]) > 16 || Math.abs(da.data[pa + 1] - db.data[pb + 1]) > 16 || Math.abs(da.data[pa + 2] - db.data[pb + 2]) > 16) diff++;
      }
      res.infoRows = H; res.diffPct = +(100 * diff / tot).toFixed(2);
      return res;
    }, [A, B]);
    console.log(f, JSON.stringify(r));
  }
  await br.close();
})();
