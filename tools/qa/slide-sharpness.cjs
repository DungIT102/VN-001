// slide-sharpness.cjs — độ nét ảnh slide 1: px ảnh được tải so với px vật lý cần khi ảnh phủ kín khung (object-fit: cover).
// Chạy (từ tools/): QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=… MSYS_NO_PATHCONV=1 node qa/slide-sharpness.cjs [thư mục ảnh chụp]
// tỷ lệ = px có / px cần; 1 = nét đúng từng điểm ảnh.
const { openPreview } = require('./preview.cjs');
const outDir = process.argv[2];
const SCREENS = [
  ['iphone-390x3', 390, 844, 3],
  ['android-412x1.75', 412, 823, 1.75],
  ['macbook-1440x2', 1440, 900, 2],
  ['desktop-1920x1', 1920, 1080, 1],
];

(async () => {
  for (const [name, width, height, dpr] of SCREENS) {
    const { page, browser } = await openPreview({ path: '/', browserName: 'chromium', noPopup: true, viewport: { width, height }, contextOptions: { deviceScaleFactor: dpr, ...(width < 768 ? { isMobile: true, hasTouch: true } : {}) } });
    await page.waitForTimeout(1200);
    const result = await page.evaluate(async () => {
      const img = document.querySelector('.slide__image');
      const box = img.getBoundingClientRect();
      const probe = new Image();
      probe.src = img.currentSrc;
      await probe.decode();
      const shownWidth = Math.max(box.width, box.height * (probe.naturalWidth / probe.naturalHeight));
      const needed = Math.round(shownWidth * devicePixelRatio);
      return { box: [Math.round(box.width), Math.round(box.height)], loaded: probe.naturalWidth, needed, ratio: +(probe.naturalWidth / needed).toFixed(2), source: img.getAttribute('width') };
    });
    console.log(name, JSON.stringify(result));
    if (outDir) await page.screenshot({ path: `${outDir}/sharp-${name}.png` });
    await browser.close();
  }
})();
