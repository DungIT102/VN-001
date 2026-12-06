/**
 * countdown-timer-compare.cjs — ghep anh thiet ke (Sources/Countdown timer.png) voi anh render, phong 3x.
 * Chay tu tools/: node qa/countdown-timer-compare.cjs <outDir>   (can <outDir>/far-1440-bar.png tu countdown-timer-measure.cjs)
 * Ra <outDir>/cmp-left.png (x 0-320) va cmp-right.png (anh x 1580-1904 vs render x 1116-1440); hang tren = thiet ke, hang duoi = render.
 */
const pw = require('@playwright/test');
const fs = require('fs');
(async () => {
  const S = process.argv[2];
  const b = await pw.chromium.launch();
  const p = await b.newPage({ viewport: { width: 1000, height: 300 } });
  const ref = fs.readFileSync(__dirname + '/../../Sources/Countdown timer.png').toString('base64');
  const mine = fs.readFileSync(S + '/far-1440-bar.png').toString('base64');
  await p.setContent('<body style="margin:0;background:#888"><canvas id=c width=1000 height=300></canvas></body>');
  for (const [name, rx, mx] of [['left', 0, 0], ['right', 1580, 1116]]) {
    await p.evaluate(async ([ref, mine, rx, mx]) => {
      const L = (s) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + s; });
      const a = await L(ref), m = await L(mine);
      const c = document.getElementById('c').getContext('2d');
      c.clearRect(0, 0, 1000, 300); c.imageSmoothingEnabled = false;
      c.drawImage(a, rx, 0, 324, 45, 0, 0, 972, 135);
      c.drawImage(m, mx, 0, 324, 45, 0, 150, 972, 135);
    }, [ref, mine, rx, mx]);
    await p.locator('#c').screenshot({ path: `${S}/cmp-${name}.png` });
  }
  await b.close();
})();
