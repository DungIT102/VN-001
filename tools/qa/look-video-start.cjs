/**
 * look-video-start.cjs: PRD-37 vòng 5, thời gian từ lúc chạm một bộ đồ có video (shoppable-gallery) tới khung hình đầu tiên.
 * Chạy: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=… node tools/qa/look-video-start.cjs [số lượt=5] [warm]
 *   warm: tự tải sẵn đúng file video 4 s trước khi chạm: cận dưới để so, KHÔNG phải kết quả của theme.
 * Chromium, 412 px, chạm, 9 Mbps, trễ 80 ms. In từng lượt, trung vị [khoảng], và số byte video đã tải TRƯỚC khi chạm.
 * Env QA_MBPS (mặc định 9): tốc độ tải; QA_WAIT_MS (mặc định 4000): dừng ở phần đó bao lâu rồi mới chạm.
 * Không có ngưỡng: so hai bản đo xen kẽ. Thoát 1 khi trang không có bộ nào có video, hoặc video không chạy trong 20 s.
 */
const { openPreview } = require('./preview.cjs');

const rounds = Number(process.argv[2]) || 5;
const isWarm = process.argv.includes('warm');
const MBPS = Number(process.env.QA_MBPS) || 9;
const NETWORK = { offline: false, latency: 80, downloadThroughput: (MBPS * 1e6) / 8, uploadThroughput: 3e6 / 8 };
const WAIT_BEFORE_TAP_MS = Number(process.env.QA_WAIT_MS) || 4000; // cùng khoảng cho mọi bản, để bản có tải sẵn kịp làm việc của nó

async function measure(index) {
  const { browser, page } = await openPreview({
    path: '/', noPopup: true, viewport: { width: 412, height: 839 },
    contextOptions: { isMobile: true, hasTouch: true, deviceScaleFactor: 2.6 },
  });
  try {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', NETWORK);
    const videos = new Set();
    let bytesBefore = 0;
    let isTapped = false;
    cdp.on('Network.requestWillBeSent', ({ requestId, request }) => /\.mp4/.test(request.url) && videos.add(requestId));
    cdp.on('Network.dataReceived', ({ requestId, encodedDataLength, dataLength }) => {
      if (!isTapped && videos.has(requestId)) bytesBefore += encodedDataLength || dataLength;
    });
    const name = await page.evaluate((index) => {
      const looks = [...document.querySelectorAll('[data-look]')].filter((look) => look.querySelector('[data-look-template]')?.content.querySelector('video'));
      const look = looks[index];
      if (!look) return null;
      look.id = 'measured-look';
      look.scrollIntoView({ block: 'center' });
      window.times = {};
      document.addEventListener('click', () => (window.times.click ??= performance.now()), true);
      document.addEventListener('playing', (event) => event.target.closest('dialog') && (window.times.playing ??= performance.now()), true);
      return new URL(look.querySelector('[data-look-open]').href).pathname.split('/').pop();
    }, index);
    if (!name) return null;
    if (isWarm) {
      await page.evaluate(() => {
        const sources = [...document.querySelector('#measured-look [data-look-template]').content.querySelectorAll('source')];
        const video = document.createElement('video');
        Object.assign(video, { muted: true, preload: 'auto', src: sources.find((source) => !source.media || matchMedia(source.media).matches).src });
        document.body.append(video);
      });
    }
    await page.waitForTimeout(WAIT_BEFORE_TAP_MS);
    isTapped = true;
    await page.locator('#measured-look [data-look-open]').tap();
    const isPlaying = await page.waitForFunction(() => window.times?.playing, null, { timeout: 20000 }).then(() => true, () => false);
    if (!isPlaying) throw new Error(`${name}: video không chạy trong 20 s (${page.url()})`);
    const time = await page.evaluate(() => Math.round(window.times.playing - window.times.click));
    return { name, time, bytesBefore };
  } finally { await browser.close(); }
}

(async () => {
  const results = {};
  for (let round = 1; round <= rounds; round += 1) {
    for (let index = 0; ; index += 1) {
      const result = await measure(index);
      if (!result) break;
      (results[result.name] ||= []).push(result);
      console.log(`lượt ${round} ${result.name}: ${result.time} ms, tải trước ${Math.round(result.bytesBefore / 1024)} KB`);
    }
  }
  if (!Object.keys(results).length) throw new Error('trang chủ không có bộ đồ nào có video');
  for (const [name, runs] of Object.entries(results)) {
    const times = runs.map((run) => run.time).sort((a, b) => a - b);
    const middle = times.length / 2;
    const median = times.length % 2 ? times[Math.floor(middle)] : (times[middle - 1] + times[middle]) / 2;
    console.log(`${name}${isWarm ? ' (warm)' : ''}: trung vị ${median} ms [${times[0]}–${times.at(-1)}], ${times.length} lượt`);
  }
})().catch((error) => { console.error(error.message); process.exit(1); });
