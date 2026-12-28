/**
 * video-sound.cjs: setting video_sound (docs/tasks/home-feedback-4.md Task.04) trên theme dev: thuộc tính in ra và tiếng thật của trình phát.
 * Chạy: QA_BASE=http://127.0.0.1:9239 node tools/qa/video-sound.cjs <off|on> [chromium|firefox]
 *   "on": bật setting trước (đổi tạm default trong config/settings_schema.json, xong trả lại). Vimeo: chưa có sản phẩm thử.
 */
process.env.QA_NO_POPUP = process.env.QA_NO_POPUP || '1';
const { openPreview } = require('./preview.cjs');
const [, , state = 'off', engine = 'chromium'] = process.argv;
const muted = state !== 'on';
let failures = 0;
const check = (name, ok, data) => { if (!ok) failures += 1; console.log(`${ok ? 'PASS' : 'FAIL'} ${engine} ${state} ${name} ${JSON.stringify(data)}`); };

(async () => {
  const view = { width: 1440, height: 900 };
  const { browser, page } = await openPreview({ path: '/products/qa-3d?view=qa-action-vid', browserName: engine, viewport: view });
  await page.waitForTimeout(2500);
  const videos = await page.evaluate(() => [...document.querySelectorAll('video.product-media__video')].map((v) => [v.hasAttribute('muted'), v.muted, v.controls]));
  check('uploaded product video', videos.length > 0 && videos.every((v) => v[0] === muted && v[1] === muted && v[2]), videos);
  const frame = page.locator('iframe[src*="youtube"]').first();
  const src = await frame.getAttribute('src');
  check('YouTube address', new URL(src).searchParams.get('mute') === (muted ? '1' : '0'), src);
  check('YouTube iframe has a name', !!(await frame.getAttribute('title')), await frame.getAttribute('title'));
  // trình phát tự báo trạng thái qua postMessage, chỉ cho trang có địa chỉ ghi ở tham số origin: dựng trang giả mang địa chỉ đó
  const host = `${new URL(src).searchParams.get('origin')}/qa-youtube`;
  await page.route(host, (route) => route.fulfill({ contentType: 'text/html', body: `<iframe width="640" height="360" allow="autoplay" src="${src.replaceAll('&', '&amp;')}"></iframe>` }));
  await page.goto(host);
  const live = await page.evaluate(() => new Promise((done) => {
    const f = document.querySelector('iframe[src*="youtube"]');
    f.loading = 'eager';
    const timer = setInterval(() => f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), '*'), 400);
    const end = (value) => { clearInterval(timer); done(value); };
    addEventListener('message', (e) => {
      if (!/youtube/.test(e.origin)) return;
      try { const { info } = JSON.parse(e.data); if (info && typeof info.muted === 'boolean') end({ muted: info.muted, volume: info.volume }); } catch { /* tin khác */ }
    });
    setTimeout(() => end(null), 15000);
  }));
  if (live) check('YouTube player reports its sound', live.muted === muted, live);
  else console.log(`INFO ${engine} ${state} CHƯA KIỂM: trình phát YouTube không trả lời`);
  await browser.close();

  const home = await openPreview({ path: '/?view=qa-hf4', browserName: engine, viewport: view });
  await home.page.waitForTimeout(1500);
  const modes = await home.page.evaluate(() => [...document.querySelectorAll('.s-video__player')].map((p) => [p.dataset.mode, p.querySelector('video').muted]));
  check('Video section: click follows the setting, auto stays muted', modes.length === 2 && modes.every(([mode, value]) => value === (mode === 'auto' || muted)), modes);
  const click = home.page.locator('.s-video__player[data-mode=click]');
  await click.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await home.page.waitForTimeout(800);
  await click.locator('[data-video-toggle]').click();
  const plays = await home.page.waitForFunction(() => { const v = document.querySelector('.s-video__player[data-mode=click] video'); return !v.paused && v.currentTime > 0.2; }, null, { timeout: 15000 }).then(() => true, () => false);
  check('Video section plays after a click with the right sound', plays && (await click.locator('video').evaluate((v) => v.muted)) === muted, { plays });
  const hover = await home.page.evaluate(() => [...document.querySelectorAll('[data-look-video]')].map((v) => v.muted));
  check('look previews stay muted', hover.length > 0 && hover.every(Boolean), hover);
  await home.browser.close();
  console.log(`FAIL=${failures}`);
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error('LỖI', e.message); process.exit(2); });
