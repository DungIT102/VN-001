// Cách chạy (từ tools/): STORE_PASSWORD=… node qa/contrast-dialog-matrix.cjs "/?view=qa-<id>" "qa-od-1,..." [chromium]
// Bù cho axe "incomplete color-contrast": mỗi dialog × scheme-1/2 × 1440/375, đang mở, tính tỉ lệ tương phản chữ (computed color vs nền hiệu dụng đã trộn alpha) và icon nút đóng.
const { openPreview } = require('./preview.cjs');
(async () => {
  const [, , path = '/', ids = '', browserName = 'chromium'] = process.argv;
  const out = [];
  for (const vp of [{ width: 1440, height: 900 }, { width: 375, height: 812 }]) {
    const { browser, page } = await openPreview({ path, browserName, viewport: vp });
    for (const id of ids.split(',').filter(Boolean)) for (const scheme of [1, 2]) {
      await page.evaluate(({ id, scheme }) => { const d = document.getElementById(id); d.classList.remove('color-scheme-1', 'color-scheme-2'); d.classList.add('color-scheme-' + scheme); }, { id, scheme });
      await page.locator(`[commandfor="${id}"][command="show-modal"]`).first().click();
      await page.waitForTimeout(500);
      const r = await page.evaluate((id) => {
        const cv = document.createElement('canvas').getContext('2d');
        const parse = (s) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = '#000'; cv.fillStyle = s; cv.fillRect(0, 0, 1, 1); const [r, g, b, a] = cv.getImageData(0, 0, 1, 1).data; return [r, g, b, a / 255]; };
        const over = (f, b) => [0, 1, 2].map((i) => f[i] * f[3] + b[i] * (1 - f[3]));
        const lum = (c) => { const k = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * k[0] + 0.7152 * k[1] + 0.0722 * k[2]; };
        const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
        const bgOf = (el) => { const chain = []; for (let e = el; e; e = e.parentElement) chain.push(e); let base = [255, 255, 255]; for (const e of chain.reverse()) { const c = parse(getComputedStyle(e).backgroundColor); if (c[3] > 0) base = over(c, base); } return base; };
        const d = document.getElementById(id); const res = [];
        const w = document.createTreeWalker(d, NodeFilter.SHOW_TEXT);
        const seen = new Set();
        while (w.nextNode()) { const t = w.currentNode; if (!t.textContent.trim()) continue; const el = t.parentElement; if (seen.has(el)) continue; seen.add(el); const cs = getComputedStyle(el); const bg = bgOf(el); const fg = over(parse(cs.color), bg); const fs = parseFloat(cs.fontSize); const large = fs >= 24 || (fs >= 18.66 && +cs.fontWeight >= 700); res.push({ el: el.tagName + '.' + el.className, ratio: +ratio(fg, bg).toFixed(2), need: large ? 3 : 4.5, fs }); }
        const cb = d.querySelector('[command="close"]'); let icon = null;
        if (cb) { const cs = getComputedStyle(cb); const bg = bgOf(cb); const fg = over(parse(cs.color), bg); icon = { ratio: +ratio(fg, bg).toFixed(2), need: 3 }; }
        return { res, icon };
      }, id);
      const fails = r.res.filter((x) => x.ratio < x.need);
      out.push({ vp: vp.width, id, scheme, texts: r.res.length, min: Math.min(...r.res.map((x) => x.ratio)), fails, icon: r.icon });
      await page.keyboard.press('Escape'); await page.waitForTimeout(400);
    }
    await browser.close();
  }
  for (const o of out) console.log(JSON.stringify(o));
})().catch((e) => { console.error(e); process.exit(1); });
