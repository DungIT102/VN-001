/**
 * quick-view-video.cjs - PRD-29 T03b C-N1, C-N2: video trong xem nhanh.
 * Chạy từ tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 \
 *   node qa/quick-view-video.cjs <chromium|webkit> <bề rộng ≥ 768> <ca,ca>
 * Ca C-N1: order (thứ tự media, "i of N"; handle qua QV_HANDLES), frame (khung video = khung ảnh, CLS gồm hadRecentInput)
 * Ca C-N2: close (X, Esc, nền; nguồn, iframe, byte mạng), loops (5 vòng), next (mở sản phẩm khác, mở lại ngay),
 *          loading (đóng khi mp4 chưa về), variant (đổi biến thể khi đang phát, GIẢ khối ảnh bằng page.route), youtube
 * BREAK=nostop|pauseonly|shift : bản hỏng cố ý, ca tương ứng PHẢI FAIL (nostop, pauseonly → close; shift → frame)
 * WebKit: QA_BASE=https://127.0.0.1:9242 QA_MEDIA_ORIGIN=https://dev-somehow.myshopify.com (mp4 không tải được qua chứng chỉ
 * tự ký), không đếm được byte mạng. OUT=<thư mục> chụp ảnh. Thoát 0 đạt / 1 trượt / 2 môi trường. SKIP = chưa kiểm.
 */
const { openPreview, settle, safeGoto, safeRequest, check429, QA_BASE } = require('./preview.cjs');
const [, , engine = 'chromium', widthArg = '1440', casesArg = 'order,frame,close,loops,next,loading,variant,youtube'] = process.argv;
const BREAK = process.env.BREAK || '';
const MEDIA_ORIGIN = process.env.QA_MEDIA_ORIGIN || '';
const LISTS = ['/collections/qa-test?view=qa-quick-view', '/collections/all?view=qa-quick-view']; // thẻ qa-* nằm ở qa-test
const VIDEO_PRODUCT = 'qa-3d';
const MAX_IMAGES = 8;
const D = 'dialog[open]';
const MP4 = /\.mp4(\?|$)/;

let failures = 0;
const say = (state, name, got) => { if (state === 'FAIL') failures++; console.log(`${state} ${name} | ${JSON.stringify(got)}`); };
const check = (name, ok, got) => say(ok ? 'PASS' : 'FAIL', name, got);

const errors = [];
const badResponses = [];
const net = { bytes: 0, mp4: new Set(), byId: {} };
let browser, context, page, cdp;
const pageOf = {};

async function findCards(handles) {
  const urls = LISTS.flatMap((list) => Array.from({ length: list.includes('qa-test') ? 5 : 10 }, (_, i) => `${list}&page=${i + 1}`));
  for (const url of urls) {
    if (handles.every((h) => pageOf[h])) return;
    const res = await safeRequest(context.request, 'get', QA_BASE + url);
    if (res.status() !== 200) throw new Error(`danh sách ${url}: ${res.status()}`);
    const html = await res.text();
    for (const h of handles) if (!pageOf[h] && new RegExp(`/products/${h}["?]`).test(html)) pageOf[h] = url;
  }
}
const visit = async (handle) => {
  await findCards([handle]);
  if (!pageOf[handle]) throw new Error('không thấy thẻ ' + handle);
  const res = await safeGoto(page, QA_BASE + pageOf[handle], { waitUntil: 'load' });
  if (res.status() !== 200 || page.url().includes('/password')) throw new Error(`trang ${res.status()} ${page.url()}`);
};
// khớp trọn handle: 'qa-3d' không được trúng 'qa-3d-only'
const linkOf = (handle) => page.locator(['$="/products/' + handle, '*="/products/' + handle + '?'].map((m) => `a.product-card__icon--quick-view[href${m}"]`).join(', ')).first();
const press = async (link) => {
  await link.scrollIntoViewIfNeeded();
  await link.hover({ force: true });
  await link.click({ force: true });
};
const waitOpen = async () => {
  await page.locator(`${D} .quick-view`).waitFor({ state: 'visible', timeout: 20000 });
  await page.waitForFunction((d) => { const c = document.querySelector(d + ' carousel-slider'); return !c || (c.slides && c.matches(':defined')); }, D, { timeout: 10000 });
  await settle(page, D);
};
const open = async (handle) => { await press(linkOf(handle)); await waitOpen(); };

const goTo = async (i) => {
  await page.locator(`${D} .carousel__dot`).nth(i).click();
  await page.waitForFunction(([d, n]) => {
    const c = document.querySelector(d + ' carousel-slider');
    const track = c.querySelector('.carousel__track').getBoundingClientRect();
    return c.index === n && Math.abs(c.slides[n].getBoundingClientRect().left - track.left) < 1;
  }, [D, i], { timeout: 8000 });
  await settle(page, D);
};
const videoIndex = () => page.evaluate((d) => [...document.querySelectorAll(d + ' .carousel__slide')].findIndex((s) => s.querySelector('video')), D);

// Bấm thật vào giữa video; trình duyệt không phát khi bấm (tùy thanh điều khiển) thì gọi play() và ghi rõ
const play = async () => {
  await goTo(await videoIndex());
  await page.waitForFunction((d) => !document.querySelector(d + ' video').closest('[inert]'), D, { timeout: 5000 });
  const v = page.locator(`${D} video`);
  await v.evaluate((el) => { el.muted = true; window.__old = el; });
  const box = await v.boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  const runs = (timeout) => page.waitForFunction(() => !window.__old.paused && window.__old.currentTime > 0.3, null, { timeout }).then(() => true, () => false);
  if (await runs(8000)) return 'bấm';
  await v.evaluate((el) => el.play().catch(() => {}));
  return (await runs(10000)) ? 'play()' : null;
};

const closeBy = {
  x: () => page.locator(`${D} .overlay-dialog__close`).click(),
  esc: () => page.keyboard.press('Escape'),
  backdrop: async () => {
    const p = await page.evaluate((d) => {
      const r = document.querySelector(d).getBoundingClientRect();
      const x = r.left > 6 ? r.left / 2 : innerWidth / 2;
      const y = r.left > 6 ? innerHeight / 2 : r.top / 2;
      return { x, y, hit: document.elementFromPoint(x, y) === document.querySelector(d) };
    }, D);
    if (!p.hit) throw new Error('điểm bấm không phải nền ' + JSON.stringify(p));
    await page.mouse.click(p.x, p.y);
  },
};
const slow = (kb) => cdp && cdp.send('Network.emulateNetworkConditions', { offline: false, latency: kb ? 20 : 0, downloadThroughput: kb ? kb * 1024 : -1, uploadThroughput: -1 });
// byte còn chảy về (trong 1,5 s) của các yêu cầu mp4 có TRƯỚC mốc: video cũ, không lẫn preload của video mới
const oldTraffic = async (ids) => {
  const sum = () => ids.reduce((n, id) => n + (net.byId[id] || 0), 0);
  await page.waitForTimeout(250); // gói đang trên đường
  const from = sum();
  await page.waitForTimeout(1500);
  return { trước: from, sauĐó: sum() - from };
};
const readClosed = () => page.evaluate(async () => {
  const v = window.__old;
  const dialog = document.querySelector('[data-quick-view-root] dialog');
  const at = v.currentTime;
  await new Promise((r) => setTimeout(r, 700)); // khoảng quan sát: video còn chạy thì thời gian tăng
  return {
    open: dialog.open, paused: v.paused, moved: +(v.currentTime - at).toFixed(2), network: v.networkState,
    sources: v.querySelectorAll('source').length + (v.hasAttribute('src') ? 1 : 0),
    iframes: dialog.querySelectorAll('iframe').length,
    otherPlaying: [...document.querySelectorAll('video')].filter((x) => dialog.contains(x) && !x.paused).length,
  };
});
const isStopped = (s) => !s.open && s.paused && s.moved <= 0 && s.sources === 0 && s.iframes === 0 && s.otherPlaying === 0 && s.network === 0;
const shot = (name) => (process.env.OUT ? page.screenshot({ path: `${process.env.OUT}/${name}-${engine}-${widthArg}.png` }) : null);

const cases = {
  async order() {
    const handles = (process.env.QV_HANDLES || 'qa-video,qa-3d,strappy-back-midi-dress,qa-ten-sizes').split(',');
    await findCards(handles);
    for (const h of handles) {
      await visit(h);
      await open(h);
      const got = await page.evaluate((d) => {
        const file = (u) => u.split('?')[0].split('/').pop();
        const root = document.querySelector(d);
        const slides = [...root.querySelectorAll('.carousel__slide')];
        return {
          media: slides.map((s) => {
            const f = s.querySelector('iframe'), v = s.querySelector('video');
            if (f) return 'yt:' + file(f.src);
            if (v) return 'mp4:' + v.querySelector('source').src.split('/vp/')[1].split('/')[0];
            return 'img:' + file(s.querySelector('img').getAttribute('src'));
          }),
          labels: slides.map((s) => s.getAttribute('aria-label')),
          dots: root.querySelectorAll('.carousel__dot').length,
          models: root.querySelectorAll('model-viewer, product-model').length,
        };
      }, D);
      const want = await page.evaluate(async ([handle, href, max]) => {
        const res = await fetch('/products/' + handle + '.js');
        if (!res.ok) return { status: res.status };
        const p = await res.json();
        const file = (u) => u.split('?')[0].split('/').pop();
        const words = (t) => '-' + (t || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-';
        const id = +new URL(href, location.href).searchParams.get('variant');
        const variant = p.variants.find((v) => v.id === id) || p.variants.find((v) => v.available) || p.variants[0];
        const lead = variant.featured_media?.id;
        const list = [...p.media.filter((m) => m.id === lead), ...p.media.filter((m) => m.id !== lead)];
        const color = p.options.findIndex((o) => /colou?r/i.test(o.name));
        const hit = (m) => color >= 0 && ((m.alt === p.title ? '-' : words(m.alt)) + words(file(m.src || m.preview_image.src))).includes(words(variant.options[color]));
        const isFiltered = p.media.some((m) => m.media_type === 'image' && hit(m));
        let images = 0;
        const media = list.filter((m) => {
          if (/video/.test(m.media_type)) return true;
          return m.media_type === 'image' && (!isFiltered || hit(m)) && images++ < max;
        }).map((m) => (m.media_type === 'image' ? 'img:' + file(m.src) : m.media_type === 'video' ? 'mp4:' + m.sources[0].url.split('/vp/')[1].split('/')[0] : 'yt:' + m.external_id));
        return { media, all: p.media.map((m) => m.media_type), leadPosition: p.media.findIndex((m) => m.id === lead) + 1 };
      }, [h, await linkOf(h).getAttribute('href'), MAX_IMAGES]);
      if (want.status) { check429(want.status, h); throw new Error(`${h}.js ${want.status}`); }
      const n = want.media.length;
      check(`order ${h}: thứ tự`, got.media.join() === want.media.join() && got.models === 0, { store: want.all.join(' ').replace(/external_video/g, 'yt'), ảnhBiếnThểỞ: want.leadPosition, got: got.media.map((m) => m.slice(0, 28)), ...(got.media.join() === want.media.join() ? {} : { want: want.media }) });
      check(`order ${h}: "i of N"`, got.labels.every((l, i) => l === `${i + 1} of ${n}`) && (n < 2 || got.dots === n), { labels: got.labels, dots: got.dots });
    }
  },

  async frame() {
    for (const h of ['qa-video', VIDEO_PRODUCT]) {
      await visit(h);
      await open(h);
      const count = await page.evaluate((d) => {
        window.__shifts = [];
        new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__shifts.push({ v: +e.value.toFixed(4), input: e.hadRecentInput, from: e.sources.map((s) => (s.node?.className || s.node?.nodeName || '?') + '').slice(0, 3) }))).observe({ type: 'layout-shift' });
        return document.querySelector(d + ' carousel-slider').slides.length;
      }, D).catch((e) => { throw e; });
      const boxes = [];
      for (const i of [...Array(count).keys(), 0]) {
        await goTo(i);
        if (BREAK === 'shift' && i === 1) await page.evaluate((d) => { document.querySelector(d + ' .quick-view__media').style.marginTop = '40px'; }, D);
        boxes.push(await page.evaluate(([d, n]) => {
          const el = document.querySelectorAll(d + ' .carousel__slide')[n].querySelector('.quick-view__image, .quick-view__video');
          const r = el.getBoundingClientRect(), t = document.querySelector(d + ' .carousel__track').getBoundingClientRect();
          return { tag: el.tagName, box: [r.left, r.top, r.width, r.height].map(Math.round).join(), track: [t.left, t.top, t.width, t.height].map(Math.round).join() };
        }, [D, i]));
        await shot(`frame-${h}-${i}`);
      }
      check(`frame ${h}: khung như nhau`, new Set(boxes.flatMap((b) => [b.box, b.track])).size === 1, boxes);
      if (engine !== 'chromium') { say('SKIP', `frame ${h}: CLS`, 'chỉ Chromium có layout-shift'); continue; }
      await page.waitForTimeout(500); // layout-shift được giao trễ một nhịp
      const shifts = await page.evaluate(() => window.__shifts);
      check(`frame ${h}: CLS đổi slide`, shifts.length === 0, shifts);
    }
  },

  async close() {
    await visit(VIDEO_PRODUCT);
    for (const [name, close] of Object.entries(closeBy)) {
      if (cdp) await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
      await open(VIDEO_PRODUCT);
      const frames = await page.locator(`${D} iframe`).count();
      // chậm lại để lúc đóng video vẫn còn đang tải: không thì "ngừng tải" đúng một cách vô nghĩa
      if (cdp) await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 20, downloadThroughput: 220 * 1024, uploadThroughput: -1 });
      const startBytes = net.bytes;
      const how = await play();
      if (!how) { say('SKIP', `close ${name}`, 'video không phát được'); continue; }
      const loading = await page.evaluate(() => ({ t: +window.__old.currentTime.toFixed(2), state: window.__old.networkState, buffered: window.__old.buffered.length ? +window.__old.buffered.end(window.__old.buffered.length - 1).toFixed(1) : 0, duration: +window.__old.duration.toFixed(1) }));
      const played = net.bytes - startBytes;
      await close();
      await page.waitForFunction(() => !document.querySelector('[data-quick-view-root] dialog').open, null, { timeout: 5000 });
      await page.waitForTimeout(250); // gói đang trên đường
      const settled = net.bytes;
      const s = await readClosed();
      await page.waitForTimeout(1500); // khoảng quan sát mạng
      const after = net.bytes - settled;
      if (cdp) await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
      const got = { phát: how, iframeTrước: frames, trước: loading, sau: s };
      check(`close ${name}: video dừng, hết nguồn, 0 iframe`, isStopped(s) && frames > 0, got);
      if (!cdp) say('SKIP', `close ${name}: mạng`, 'engine không đếm được byte');
      else if (loading.buffered >= loading.duration - 0.2) say('SKIP', `close ${name}: mạng`, { lý_do: 'đã tải hết trước khi đóng', played });
      else check(`close ${name}: mạng ngừng tải mp4`, after === 0 && played > 0, { byteKhiPhát: played, byteSauĐóng: after });
      const focus = await page.evaluate(() => document.activeElement.className || document.activeElement.tagName);
      check(`close ${name}: focus về nút mở`, /quick-view/.test(focus), focus);
    }
  },

  async loops() {
    await visit(VIDEO_PRODUCT);
    const ways = ['x', 'esc', 'backdrop', 'x', 'esc'];
    for (const [i, way] of ways.entries()) {
      await open(VIDEO_PRODUCT);
      const how = await play();
      const live = await page.evaluate((d) => ({ iframe: document.querySelectorAll(d + ' iframe').length, video: document.querySelectorAll(d + ' video').length, source: document.querySelectorAll(d + ' video source').length }), D);
      await closeBy[way]();
      const s = await readClosed();
      check(`vòng ${i + 1} (${way})`, !!how && live.iframe === 1 && live.video === 1 && live.source > 0 && isStopped(s), { phát: how, live, sau: s });
    }
  },

  async next() {
    await visit(VIDEO_PRODUCT);
    const other = await page.evaluate((skip) => [...document.querySelectorAll('a.product-card__icon--quick-view')].map((a) => new URL(a.href).pathname.split('/').pop()).find((h) => h !== skip), VIDEO_PRODUCT);
    if (cdp) await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    // gap 0: bấm bằng JS cùng tác vụ với close() (nhanh hơn người, sự kiện close chưa bắn); 120: giữa hiệu ứng đóng
    for (const gap of [120, 0]) {
      await open(VIDEO_PRODUCT);
      await slow(120);
      const how = await play();
      const ids = [...net.mp4];
      if (gap) {
        await closeBy.esc();
        await page.waitForTimeout(gap);
      }
      await linkOf(other).evaluate((el, now) => { if (now) document.querySelector('dialog[open]').close(); el.click(); }, !gap);
      await waitOpen();
      const traffic = await oldTraffic(ids);
      await slow(0);
      const s = await page.evaluate((d) => ({ href: document.querySelector(d + ' .quick-view__details').getAttribute('href'), videos: document.querySelectorAll(d + ' video, ' + d + ' iframe').length, paused: window.__old.paused, connected: window.__old.isConnected, oldSources: window.__old.querySelectorAll('source').length, network: window.__old.networkState, named: !!document.getElementById(document.querySelector(d).getAttribute('aria-labelledby')) }), D);
      check(`next: sản phẩm khác sau khi đóng ${gap} ms: đúng nội dung, video cũ dừng`, !!how && s.href.includes(other) && s.videos === 0 && s.paused && s.named, { other, how, ...s });
      check(`next ${gap} ms: video cũ hết nguồn, hết tải`, s.oldSources === 0 && traffic.sauĐó === 0, { oldSources: s.oldSources, network: s.network, traffic: cdp ? traffic : 'không đếm được' });
      if (gap) await closeBy.x();
    }
    await closeBy.x();
    await linkOf(VIDEO_PRODUCT).evaluate((a) => a.click());
    await waitOpen();
    const again = await play();
    check('next: quay lại sản phẩm có video, phát được', !!again, again);
    await closeBy.esc();
    await linkOf(VIDEO_PRODUCT).evaluate((a) => { a.click(); a.click(); });
    await waitOpen();
    const twice = await play();
    check('next: mở lại CHÍNH nó ngay (bấm đôi), phát được', !!twice, { twice, dialogs: await page.locator(D).count(), videos: await page.locator(`${D} video`).count() });
    await closeBy.x();
    check('next: dừng sạch', isStopped(await readClosed()), null);
  },

  async loading() {
    if (engine !== 'chromium') return say('SKIP', 'loading', 'page.route không bắt được media ngoài Chromium');
    await visit(VIDEO_PRODUCT);
    let held = 0;
    const hold = async (route) => { held++; await new Promise((r) => setTimeout(r, 2500)); await route.continue().catch(() => {}); };
    await page.route(MP4, hold);
    await open(VIDEO_PRODUCT);
    await goTo(await videoIndex());
    await page.locator(`${D} video`).evaluate((v) => { v.muted = true; window.__old = v; v.play().catch(() => {}); });
    const before = await page.evaluate(() => ({ ready: window.__old.readyState, paused: window.__old.paused }));
    await closeBy.esc();
    await page.waitForTimeout(3000); // qua mốc mp4 được thả
    const s = await readClosed();
    check('loading: đóng khi mp4 chưa về, không tự phát sau đó', held > 0 && before.ready === 0 && !before.paused && isStopped(s), { held, before, sau: s });
    await page.unroute(MP4, hold);
    await open(VIDEO_PRODUCT);
    check('loading: mở lại phát được', !!(await play()), null);
  },

  async variant() {
    const handle = process.env.QV_VARIANT_HANDLE || 'strappy-back-midi-dress';
    const donor = await (await safeRequest(context.request, 'get', `${QA_BASE}/products/${VIDEO_PRODUCT}?section_id=quick-view`)).text();
    const cut = (html) => [html.indexOf('<div class="quick-view__media">'), html.indexOf('<div class="quick-view__info">')];
    const [a, b] = cut(donor);
    const media = donor.slice(a, b);
    let faked = 0;
    let hold = 0;
    await page.route((u) => u.pathname.endsWith('/products/' + handle) && u.searchParams.has('section_id'), async (route) => {
      const res = await route.fetch();
      const html = await res.text();
      const [from, to] = cut(html);
      if (from < 0 || to < 0 || a < 0) return route.fulfill({ response: res });
      faked++;
      if (hold) await new Promise((r) => setTimeout(r, hold));
      await route.fulfill({ response: res, body: mediaOrigin(html.slice(0, from) + media + html.slice(to)) }).catch(() => {});
    });
    await visit(handle);
    await open(handle);
    if (cdp) await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await slow(80);
    const how = await play();
    if (!how) return say('SKIP', 'variant', 'video không phát được');
    const pick = async () => {
      const id = await page.evaluate((d) => { const r = [...document.querySelectorAll(d + ' .quick-view__purchase input[type=radio]:not(:checked):not(:disabled)')][0]; return r.id; }, D);
      await page.evaluate((d) => { window.__view = document.querySelector(d + ' .quick-view'); }, D);
      await page.locator(`label[for="${id}"]`).click();
      return id;
    };
    const swapped = () => page.waitForFunction((d) => document.querySelector(d + ' .quick-view') !== window.__view && !document.querySelector(d + ' [aria-busy="true"]'), D, { timeout: 15000 });
    let before = faked;
    const ids = [...net.mp4];
    const id = await pick();
    await swapped();
    const traffic = await oldTraffic(ids);
    await slow(0);
    const s = await page.evaluate(async ([d, radio]) => {
      const v = window.__old, at = v.currentTime;
      await new Promise((r) => setTimeout(r, 700));
      return { oldPaused: v.paused, moved: +(v.currentTime - at).toFixed(2), oldConnected: v.isConnected, oldNetwork: v.networkState, playing: [...document.querySelectorAll(d + ' video')].filter((x) => !x.paused).length, iframe: document.querySelectorAll(d + ' iframe').length, checked: document.getElementById(radio).checked, focus: document.activeElement.id === radio, index: document.querySelector(d + ' carousel-slider').index };
    }, [D, id]);
    check('variant: đổi khi đang phát: video cũ dừng, khung mới đủ', faked > before && s.oldPaused && s.moved === 0 && s.playing === 0 && s.iframe === 1 && s.checked, { ...s, });
    say('INFO', 'variant: tải tiếp của video cũ sau khi thay khung', cdp ? traffic : 'không đếm được');
    const again = await play();
    check('variant: video ở khung mới phát được', !!again, again);
    hold = 1500;
    before = faked;
    await pick();
    await page.waitForFunction((d) => document.querySelector(d + ' [aria-busy="true"], ' + d + ' [data-quick-view-content][aria-busy="true"]'), D, { timeout: 5000 }).catch(() => {});
    await closeBy.esc();
    const c = await readClosed();
    await page.waitForTimeout(1800); // qua mốc phản hồi bị giữ
    const late = await page.evaluate(() => { const r = document.querySelector('[data-quick-view-root] dialog'); return { open: r.open, iframes: r.querySelectorAll('iframe').length, sources: r.querySelectorAll('source').length }; });
    check('variant: đóng khi đang đổi biến thể, phản hồi muộn không chèn lại', faked > before && isStopped(c) && !late.open && late.iframes === 0 && late.sources === 0, { sau: c, late });
    hold = 0;
    await open(handle);
    check('variant: mở lại phát được', !!(await play()), null);
    await closeBy.x();
  },

  async youtube() {
    let hits = 0;
    const count = (r) => { if (/googlevideo\.com/.test(r.url())) hits++; };
    page.on('request', count);
    await visit('qa-video');
    await open('qa-video');
    await goTo(1);
    const box = await page.locator(`${D} iframe`).boundingBox();
    await page.waitForTimeout(3000); // khung khác tên miền, không có tín hiệu sẵn sàng để chờ
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForRequest(/googlevideo\.com/, { timeout: 10000 }).catch(() => {});
    await shot('youtube');
    const before = hits;
    await closeBy.x();
    await page.waitForTimeout(500);
    const base = hits;
    await page.waitForTimeout(3000);
    const left = await page.evaluate(() => document.querySelectorAll('[data-quick-view-root] iframe').length);
    check('youtube: đóng thì 0 iframe', left === 0, left);
    if (!before) say('SKIP', 'youtube: đang phát rồi đóng', 'YouTube không phát trong trình duyệt tự động');
    else check('youtube: đang phát rồi đóng, hết tải', hits === base, { before, after: hits - base });
    page.off('request', count);
  },
};

const mediaOrigin = (html) => (MEDIA_ORIGIN ? html.replace(/(<source[^>]*src=")(?:https?:)?(?:\/\/[^/"]+)?(\/cdn\/[^"]+\.mp4)/g, `$1${MEDIA_ORIGIN}$2`) : html);

(async () => {
  ({ browser, context, page } = await openPreview({ path: LISTS[0], browserName: engine, viewport: { width: +widthArg, height: 900 }, noPopup: true }));
  try {
    page.on('pageerror', (e) => errors.push(`${e.message} @ ${(e.stack || '').split('\n').slice(1, 3).join(' ').trim()}`));
    page.on('response', (r) => { if (r.status() >= 400) badResponses.push(`${r.status()} ${r.url().slice(0, 140)}`); });
    if (engine === 'chromium') {
      cdp = await context.newCDPSession(page);
      await cdp.send('Network.enable');
      cdp.on('Network.requestWillBeSent', (e) => { if (MP4.test(e.request.url)) net.mp4.add(e.requestId); });
      cdp.on('Network.dataReceived', (e) => { if (!net.mp4.has(e.requestId)) return; net.bytes += e.dataLength; net.byId[e.requestId] = (net.byId[e.requestId] || 0) + e.dataLength; });
    }
    if (MEDIA_ORIGIN) {
      await page.route((u) => u.searchParams.get('section_id') === 'quick-view', async (route) => {
        const res = await route.fetch();
        await route.fulfill({ response: res, body: mediaOrigin(await res.text()) }).catch(() => {});
      });
    }
    if (BREAK === 'nostop' || BREAK === 'pauseonly') {
      await page.route(/\/quick-view\.js/, async (route) => {
        const res = await route.fetch();
        const js = await res.text();
        const out = BREAK === 'nostop' ? js.replace('stopVideos(content);', '') : js.replace(/video\.querySelectorAll\('source'\)[^\n]+\n[^\n]+\n[^\n]+/, '');
        if (out === js) throw new Error('BREAK không áp được');
        console.log('BREAK áp:', BREAK);
        await route.fulfill({ response: res, body: out });
      });
    }
    for (const name of casesArg.split(',')) {
      try { await cases[name](); } catch (e) {
        if (/BLOCKED_429|\/password| 5\d\d/.test(e.message)) throw e;
        await shot('error-' + name);
        check(`${name}: chạy trọn ca`, false, e.message.split('\n').slice(0, 3).join(' '));
      }
    }
    const isTheme = (t) => !/youtube|ytimg|google|shopifycloud|web-pixel|wpm|hot-reload/i.test(t);
    check('0 pageerror của theme', errors.filter(isTheme).length === 0, { theme: errors.filter(isTheme).slice(0, 4), ngoài: errors.filter((e) => !isTheme(e)).length });
    console.log('INFO phản hồi ≥ 400:', JSON.stringify([...new Set(badResponses)].slice(0, 8)));
  } finally { await browser.close(); }
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error('LỖI MÔI TRƯỜNG', e.message); process.exit(2); });
