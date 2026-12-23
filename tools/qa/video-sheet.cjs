// Contact sheets from a local video file: evenly spaced frames with their time, for reading a design video.
// Local files only, no storefront. Uses installed Edge (Playwright's own Chromium cannot decode H.264).
// Run from tools/:  node qa/video-sheet.cjs "<video.mp4>" <outPrefix> [step=2] [cols=4] [frameWidth=420] [from=0] [to=end] [perSheet=12]
//                   node qa/video-sheet.cjs "<video.mp4>" info
const { chromium } = require('@playwright/test');
const path = require('path');
const { pathToFileURL } = require('url');

const [file, out, step = 2, cols = 4, frameWidth = 420, from = 0, to = 0, perSheet = 12] = process.argv.slice(2);

(async () => {
  const browser = await chromium.launch({ channel: 'msedge' });
  const page = await browser.newPage();
  // A page on file:// may load other file:// media
  await page.goto(pathToFileURL(path.join(__dirname, 'README.md')).href);
  const info = await page.evaluate(async (src) => {
    document.body.innerHTML = '';
    document.body.style.cssText = 'margin:0;background:#222;font:14px sans-serif;color:#ff0';
    const video = Object.assign(document.createElement('video'), { src, muted: true, preload: 'auto' });
    window.sourceVideo = video;
    await new Promise((resolve, reject) => {
      video.onloadeddata = resolve;
      video.onerror = () => reject(new Error('cannot decode: ' + (video.error && video.error.message)));
    });
    return { duration: video.duration, width: video.videoWidth, height: video.videoHeight };
  }, pathToFileURL(file).href);
  console.log(JSON.stringify(info));
  if (out !== 'info') {
    const end = Math.min(+to || info.duration, info.duration - 0.05);
    const times = [];
    for (let time = +from; time <= end; time += +step) times.push(+time.toFixed(2));
    const frameHeight = Math.round((+frameWidth * info.height) / info.width);
    for (let start = 0, sheet = 1; start < times.length; start += +perSheet, sheet++) {
      const batch = times.slice(start, start + +perSheet);
      await page.setViewportSize({ width: cols * (+frameWidth + 6), height: Math.ceil(batch.length / cols) * (frameHeight + 24) });
      await page.evaluate(async ({ batch, cols, frameWidth, frameHeight }) => {
        const video = window.sourceVideo;
        const grid = document.createElement('div');
        grid.style.cssText = `display:grid;grid-template-columns:repeat(${cols},${frameWidth}px);gap:6px`;
        document.body.replaceChildren(grid);
        for (const time of batch) {
          await new Promise((resolve) => {
            video.onseeked = resolve;
            video.currentTime = time;
          });
          const canvas = Object.assign(document.createElement('canvas'), { width: frameWidth, height: frameHeight });
          canvas.style.display = 'block';
          canvas.getContext('2d').drawImage(video, 0, 0, frameWidth, frameHeight);
          const cell = document.createElement('div');
          cell.append(time + 's', canvas);
          grid.append(cell);
        }
      }, { batch, cols: +cols, frameWidth: +frameWidth, frameHeight });
      const name = `${out}-${String(sheet).padStart(2, '0')}.jpg`;
      await page.screenshot({ path: name, type: 'jpeg', quality: 82 });
      console.log(name, `${batch[0]}s-${batch.at(-1)}s`);
    }
  }
  await browser.close();
})().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
