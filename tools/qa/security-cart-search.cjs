/**
 * security-cart-search.cjs — thử an toàn SEC-01, SEC-02, thuộc tính giỏ và tìm kiếm (docs/security-audit.md).
 * CHỈ chạy trên store dev của dự án. Mẫu thử chỉ đặt window.__sec / [data-sec]; không gửi dữ liệu ra ngoài,
 * không bấm link trong giỏ, không đi vào checkout. Giỏ riêng, dọn khi xong.
 *
 * Chạy từ thư mục tools/:
 *   QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 timeout 110 node qa/security-cart-search.cjs [a b c d e]
 * Không tham số = chạy cả a–e. Env V=<variant id> (mặc định 68435383714088).
 * Mã thoát: 0 mọi phép PASS, 1 có FAIL, 2 lỗi chạy (CHƯA KIỂM).
 */
const { openPreview, safeGoto, settle, check429, STORE, QA_BASE } = require('./preview.cjs');

const V = Number(process.env.V || '68435383714088');
const ONLY = process.argv.slice(2);
const want = (k) => !ONLY.length || ONLY.includes(k);

const X_IMG = '"><img src=x onerror="window.__sec=1" data-sec>';
const X_FOCUS = "' onfocus='window.__sec=1";
const X_SCRIPT = '</script><script>window.__sec=1</script>';
const X_TITLE = '</title><script>window.__sec=1</script>';
const X_PLAIN = 'A&B <3 "quoted" Đặng';
const CDN_FOREIGN = 'https://cdn.shopify.com/s/files/1/0000/0000/uploads/x.pdf';

let page, context, failed = false;
const out = (...a) => console.log(...a);
const J = JSON.stringify;
function verdict(id, ok, note) {
  if (ok === false) failed = true;
  out(`${ok === null ? 'CHƯA KIỂM' : ok ? 'PASS' : 'FAIL'} ${id} ${note}`);
}
const norm = (s) => String(s).replace(/\s+/g, ' ').trim();

const go = (path) => safeGoto(page, STORE + path, { waitUntil: 'load' });

async function api(path, body) {
  const r = await page.evaluate(async ({ path, body }) => {
    const res = await fetch(path, body === undefined
      ? { headers: { Accept: 'application/json' } }
      : { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body) });
    return { status: res.status, text: await res.text() };
  }, { path, body });
  check429(r.status, STORE + path);
  return r;
}
const clearCart = () => api('/cart/clear.js', {});
const getCart = async () => JSON.parse((await api('/cart.js')).text);
async function addLines(list) {
  await clearCart();
  const r = await api('/cart/add.js', { items: list.map((properties) => ({ id: V, quantity: 1, properties })) });
  if (r.status !== 200) throw new Error('add.js ' + r.status + ' ' + r.text.slice(0, 200));
}

const flags = () => page.evaluate(() => ({
  sec: window.__sec === undefined ? null : window.__sec,
  dataSec: document.querySelectorAll('[data-sec]').length,
  handlers: document.querySelectorAll('[onerror*="__sec"],[onfocus*="__sec"]').length,
}));
const isClean = (f) => f.sec === null && f.dataSec === 0 && f.handlers === 0;

const readLines = (scope) => page.evaluate((scope) => [...document.querySelectorAll(scope + ' .cart-line-item')].map((li) => ({
  properties: [...li.querySelectorAll('.cart-line-item__property')].map((p) => {
    const a = p.querySelector('a');
    const url = a && new URL(a.getAttribute('href'), location.href);
    return {
      text: p.textContent.replace(/\s+/g, ' ').trim(),
      href: a ? a.getAttribute('href') : null,
      resolved: url ? url.href : null,
      pathname: url ? url.pathname : null,
      host: url ? url.host : null,
    };
  }),
})), scope);

/** HTML máy chủ trả (chưa qua DOM): các đoạn thuộc tính của trang /cart. */
async function serverProperties() {
  const text = await page.evaluate(async () => (await fetch('/cart', { headers: { Accept: 'text/html' } })).text());
  return (text.match(/<p class="cart-line-item__property">[\s\S]*?<\/p>/g) || []).map(norm);
}

const PAGE = 'main';
const DRAWER = '#CartDrawer-Content';

async function bumpQuantity(scope) {
  const done = page.waitForResponse((r) => r.url().includes('/cart/change'), { timeout: 15000 });
  await page.locator(scope + ' [data-quantity-action="increase"]').first().click();
  const res = await done;
  check429(res.status(), res.url());
  await page.waitForFunction((s) => !document.querySelector(s + ' [aria-busy="true"]') && !document.querySelector(s + '[aria-busy="true"]'), scope === DRAWER ? DRAWER : 'main', { timeout: 15000 });
  await page.waitForTimeout(600);
  return res.status();
}

/** Mở /cart và ngăn giỏ, mỗi nơi đọc trước và sau khi JS thay HTML (tăng số lượng -> Section Rendering). */
async function surfaces() {
  const result = {};
  await go('/cart');
  await page.waitForTimeout(600);
  result.page = { lines: await readLines(PAGE), flags: await flags() };
  const s1 = await bumpQuantity(PAGE);
  result.pageUpdated = { lines: await readLines(PAGE), flags: await flags(), status: s1 };
  await go('/search');
  await page.locator('[data-cart-drawer-trigger]').first().click();
  await page.locator('#CartDrawer-Dialog[open], #CartDrawer dialog[open]').first().waitFor({ timeout: 10000 });
  await page.waitForTimeout(800);
  result.drawer = { lines: await readLines(DRAWER), flags: await flags() };
  const s2 = await bumpQuantity(DRAWER);
  result.drawerUpdated = { lines: await readLines(DRAWER), flags: await flags(), status: s2 };
  return result;
}

const links = (s) => s.lines.flatMap((l) => l.properties).filter((p) => p.href !== null);

async function testA() {
  const values = ['/uploads/../cart/clear', '/uploads/x.pdf#/../y', '#/uploads/x', '/uploads/%2e%2e/cart/clear', '/uploads/ok.pdf'];
  await addLines(values.map((v, i) => ({ ['F' + (i + 1)]: v })));
  const cart = await getCart();
  out('  a gửi        ', J(values.map((v, i) => `F${i + 1}=${v}`)));
  out('  a /cart.js   ', J(cart.items.flatMap((i) => Object.entries(i.properties || {}).map(([k, v]) => `${k}=${v}`))));
  out('  a HTML máy chủ /cart:');
  for (const p of await serverProperties()) out('    ', p);
  const s = await surfaces();
  const bad = [];
  for (const [name, surface] of Object.entries(s)) {
    if (surface.lines.length !== values.length) bad.push(`${name}: ${surface.lines.length}/${values.length} dòng`);
    for (const l of links(surface)) {
      out(`  a ${name.padEnd(13)} text=${J(l.text)} href=${J(l.href)} -> ${l.resolved}`);
      bad.push(`${name}: <a href=${l.href}> -> ${l.pathname}`); // FIX-39: thuộc tính không bao giờ là link
    }
  }
  out('  a chữ ở /cart', J(s.page.lines.flatMap((l) => l.properties).map((p) => p.text)));
  out('  a chữ ở ngăn ', J(s.drawerUpdated.lines.flatMap((l) => l.properties).map((p) => p.text)));
  verdict('a SEC-01', bad.length === 0, bad.length ? J(bad) : 'không ra <a>');
}

async function testB() {
  await addLines([{ Invoice: CDN_FOREIGN }]);
  const cart = await getCart();
  out('  b /cart.js   ', J(cart.items.map((i) => i.properties)));
  const s = await surfaces();
  const bad = [];
  for (const [name, surface] of Object.entries(s)) {
    const texts = surface.lines.flatMap((l) => l.properties).map((p) => p.text);
    if (J(texts) !== J(['Invoice: x.pdf'])) bad.push(`${name}: chữ hiện ${J(texts)}`);
    for (const l of links(surface)) bad.push(`${name}: <a href=${l.href}>${l.text}`);
  }
  verdict('b SEC-02', bad.length === 0, bad.length ? J(bad) : 'không ra <a>');
}

/** Một trang "của người lạ" (route giả, không ra mạng) chứa link; nạn nhân bấm: điều hướng GET khác site.
 *  Lưu ý: server `shopify theme dev` tự trả 403 cho request khác site (mã CLI: "Forbidden cross-site request"),
 *  nên 403 ở đây KHÔNG cho biết storefront thật xử lý ra sao. */
async function clickFromForeignPage(href) {
  const foreign = 'https://stranger.example.invalid/';
  await context.route(foreign, (route) => route.fulfill({
    contentType: 'text/html',
    body: `<a id="l" href="${href.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}">link</a>`,
  }));
  await page.goto(foreign);
  const [res] = await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.click('#l')]);
  await context.unroute(foreign);
  return res;
}

const hasProperty = (cart, value) => cart.items.some((i) => Object.values(i.properties || {}).includes(value));

async function testC() {
  const paths = {
    'GET /cart/add': `/cart/add?id=${V}&quantity=1&properties%5BInvoice%5D=${encodeURIComponent(CDN_FOREIGN)}`,
    'permalink storefront=true': `/cart/${V}:1?properties=${Buffer.from(J({ Invoice: CDN_FOREIGN })).toString('base64url')}&storefront=true`,
  };
  const set = [];
  const linked = [];
  let forbidden = 0;
  for (const [name, path] of Object.entries(paths)) {
    await go('/search');
    await clearCart();
    // Cách 1: request không theo chuyển hướng (không phải điều hướng), để biết đích trước khi trình duyệt được đi tới.
    const probe = await context.request.get(STORE + path, { maxRedirects: 0 });
    check429(probe.status(), STORE + path);
    const location = probe.headers().location || '';
    const byRequest = hasProperty(await getCart(), CDN_FOREIGN);
    out(`  c ${name} [request]: HTTP ${probe.status()} Location=${location.split('&properties')[0] || '(không)'} đặt được=${byRequest}`);
    if (/checkout/i.test(location)) { out(`  c ${name}: dẫn tới checkout, không theo`); continue; }
    const ways = [
      ['mở link trực tiếp', () => page.goto(STORE + path, { waitUntil: 'load' })],
      ['bấm từ trang khác site', () => clickFromForeignPage(STORE + path)],
    ];
    for (const [way, open] of ways) {
      await go('/search');
      await clearCart();
      const res = await open();
      const info = await describe(res);
      const landed = new URL(page.url()).pathname;
      await go('/cart');
      const added = hasProperty(await getCart(), CDN_FOREIGN);
      const inCart = links({ lines: await readLines(PAGE) }).map((l) => l.href);
      out(`  c ${name} [${way}]: ${info} -> ${landed}; đặt được=${added}; link trong giỏ=${J(inCart)}`);
      if (added) set.push(`${name} (${way})`);
      if (inCart.length) linked.push(`${name} (${way})`);
      else if (res && res.status() === 403) forbidden += 1;
    }
  }
  // Nền tảng cho đặt thuộc tính bằng link, theme không chặn được. FAIL = thuộc tính đó thành thứ bấm được, hoặc không cách nào đặt được để mà kiểm.
  verdict('c thuộc tính người lạ đặt qua link không bấm được', set.length ? linked.length === 0 : null, linked.length ? `thành link qua: ${J(linked)}` : `đặt được qua ${J(set)}, 0 link; số cách bị 403: ${forbidden}`);
}

async function describe(res) {
  check429(res ? res.status() : 0, res ? res.url() : STORE);
  if (!res || res.status() < 400) return `HTTP ${res && res.status()}`;
  const headers = res.headers();
  const body = norm((await res.text().catch(() => '')).replace(/<(style|script)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ')).slice(0, 160);
  return `HTTP ${res.status()} server=${headers.server || '(không)'} cf-ray=${headers['cf-ray'] ? 'có' : 'không'} body=${J(body)}`;
}

async function testD() {
  const samples = [X_IMG, X_FOCUS, X_SCRIPT, 'javascript:window.__sec=1', '//example.invalid/uploads/x', '/\\example.invalid', 'https://cdn.shopify.com.example.invalid/x', X_PLAIN];
  await addLines(samples.map((v) => ({ [v]: v })));
  const note = `</textarea>${X_IMG} ${X_SCRIPT} ${X_PLAIN}`;
  const saved = await api('/cart/update.js', { note });
  if (saved.status !== 200) throw new Error('update.js note ' + saved.status);
  const cart = await getCart();
  const stored = cart.items.flatMap((i) => Object.entries(i.properties || {}));
  out('  d /cart.js properties', J(stored));
  out('  d /cart.js note giống bản gửi:', cart.note === note);
  const served = await serverProperties();
  const s = await surfaces();
  const bad = [];
  const rewritten = new Set();
  const plain = norm(`${X_PLAIN}: ${X_PLAIN}`);
  for (const [name, surface] of Object.entries(s)) {
    if (!isClean(surface.flags)) bad.push(`${name}: ${J(surface.flags)}`);
    const texts = surface.lines.flatMap((l) => l.properties).map((p) => p.text);
    if (texts.length !== samples.length) bad.push(`${name}: ${texts.length}/${samples.length} thuộc tính`);
    if (!texts.includes(plain)) bad.push(`${name}: chuỗi thường không hiện đúng`);
    for (const [k, v] of stored) if (!texts.includes(norm(`${k}: ${v}`))) rewritten.add(k);
    for (const l of links(surface)) bad.push(`${name}: thành link ${l.href} -> ${l.host}`);
  }
  if (stored.length !== samples.length) bad.push(`/cart.js có ${stored.length}/${samples.length} thuộc tính`);
  out('  d HTML máy chủ  ', J(served.slice(0, samples.length)));
  out('  d chữ ở /cart   ', J(s.page.lines.flatMap((l) => l.properties).map((p) => p.text)));
  out('  d khác /cart.js (thông tin, không tính FAIL: tên bị bỏ thẻ hoặc thêm http://):', J([...rewritten]));
  const noteAt = async (label, selector) => {
    const n = await page.locator(selector).count();
    if (!n) { out(`  d note ${label}: không có ô ghi chú`); return; }
    const value = await page.locator(selector).first().inputValue();
    if (value !== note) bad.push(`note ${label}: ${J(value)}`);
    else out(`  d note ${label}: đúng từng ký tự`);
  };
  await noteAt('ngăn giỏ sau cập nhật', '#CartDrawer-Note');
  await go('/cart');
  await noteAt('trang /cart', 'textarea.cart-note__field');
  const f = await flags();
  if (!isClean(f)) bad.push(`/cart tải lại: ${J(f)}`);
  verdict('d mẫu chữ trong properties và note', bad.length === 0, bad.length ? J(bad) : `__sec, [data-sec] rỗng ở 4 bề mặt + tải lại; 0 link; chuỗi thường và note đúng từng ký tự`);
}

const readSearch = () => page.evaluate(() => ({
  title: document.title,
  input: (document.querySelector('.main-search__input') || {}).value,
  count: ((document.querySelector('.main-search__count') || {}).textContent || '').replace(/\s+/g, ' ').trim(),
  cards: [...document.querySelectorAll('.main-search__results a[href]')].map((a) => a.getAttribute('href')),
  pages: [...document.querySelectorAll('.main-search__page-link')].map((a) => a.getAttribute('href')),
}));

async function testE() {
  const bad = [];
  const samples = [X_IMG, X_TITLE, X_PLAIN];
  for (const q of samples) {
    await go('/search?q=' + encodeURIComponent(q));
    await page.waitForTimeout(500);
    const r = await readSearch();
    const f = await flags();
    out(`  e trang q=${J(q)}: title=${J(r.title)} input=${J(r.input)} count=${J(r.count)} ${J(f)}`);
    if (!isClean(f)) bad.push(`trang ${q}: ${J(f)}`);
    if (r.input !== q) bad.push(`ô nhập sai với ${q}: ${r.input}`);
    // Nền tảng tự bỏ thẻ HTML khỏi page_title nên chỉ chuỗi thường mới phải hiện nguyên trong <title>.
    if (q === X_PLAIN && !r.title.includes(q)) bad.push(`<title> không chứa đúng ${q}: ${r.title}`);
    if (!r.count.includes(norm(q))) bad.push(`dòng thông báo không chứa đúng ${q}: ${r.count}`);
    const html = await page.evaluate(async () => (await fetch(location.href, { headers: { Accept: 'text/html' } })).text());
    out(`  e HTML máy chủ <title>: ${J(norm((html.match(/<title>[\s\S]*?<\/title>/) || [''])[0]))}`);
    if (q !== X_PLAIN && html.includes(q)) bad.push(`HTML máy chủ chứa nguyên mẫu ${q}`);
  }
  await go('/search');
  await page.locator('[data-search-drawer-trigger]:visible').first().click();
  const input = page.locator('#SearchDrawer-Input');
  await input.waitFor({ timeout: 10000 });
  for (const q of samples) {
    await input.fill('');
    await page.waitForTimeout(400);
    const done = page.waitForResponse((r) => r.url().includes('/search/suggest') && new URL(r.url()).searchParams.get('q') === q, { timeout: 15000 });
    await input.fill(q);
    const res = await done;
    check429(res.status(), res.url());
    await page.waitForTimeout(800);
    const r = await page.evaluate(() => ({
      message: ((document.querySelector('.predictive-search__message') || {}).textContent || '').trim(),
      live: (document.querySelector('#SearchDrawer-Status') || {}).textContent,
      results: (document.querySelector('.predictive-search') || { dataset: {} }).dataset.resultsCount,
      error: !document.querySelector('#SearchDrawer-Message').hidden,
    }));
    const f = await flags();
    out(`  e ngăn q=${J(q)}: HTTP ${res.status()} results=${r.results} message=${J(r.message)} live=${J(r.live)} ${J(f)}`);
    if (!isClean(f)) bad.push(`ngăn ${q}: ${J(f)}`);
    if (r.error || r.results === undefined) bad.push(`ngăn ${q}: không có kết quả render (HTTP ${res.status()})`);
    else if (r.results === '0' && (!r.message.includes(q) || !r.live.includes(q))) bad.push(`ngăn ${q}: chữ sai ${r.message} | ${r.live}`);
  }
  verdict('e1 tìm kiếm: mẫu chạy script và chữ thường', bad.length === 0, bad.length ? J(bad) : `${samples.length} mẫu x (trang + ngăn): __sec, [data-sec] rỗng; chữ đúng`);

  // href phân trang và _psq cần q CÓ kết quả và có ký tự đặc biệt.
  const hrefBad = [];
  let cardsChecked = 0;
  let pagesChecked = 0;
  for (const q of ['dress "x', '"dress"', 'dress <">\'']) {
    await go('/search?q=' + encodeURIComponent(q) + '&options%5Bprefix%5D=last');
    await page.waitForTimeout(500);
    const r = await readSearch();
    const f = await flags();
    out(`  e href q=${J(q)}: count=${J(r.count)} card=${r.cards.length} (đầu: ${J(r.cards[0])}) phân trang=${J(r.pages)} ${J(f)}`);
    if (!isClean(f)) hrefBad.push(`${q}: ${J(f)}`);
    for (const href of [...r.cards, ...r.pages]) {
      if (/["<>\s]/.test(href)) hrefBad.push(`${q}: href chưa mã hóa ${href}`);
      if (new URL(href, STORE).origin !== new URL(STORE).origin) hrefBad.push(`${q}: href khác origin ${href}`);
    }
    for (const href of r.pages) {
      const back = new URL(href, STORE).searchParams.get('q');
      if (back !== q) hrefBad.push(`${q}: q trong link phân trang là ${back}`);
    }
    cardsChecked += r.cards.filter((h) => h.includes('_psq=')).length;
    pagesChecked += r.pages.length;
    if (pagesChecked) break;
  }
  // _psq chỉ có ở kết quả gợi ý (ngăn tìm kiếm), không có ở trang /search.
  await go('/search');
  await page.locator('[data-search-drawer-trigger]:visible').first().click();
  await page.locator('#SearchDrawer-Input').waitFor({ timeout: 10000 });
  for (const q of ['dress "x', 'dress <">\'', 'dress']) {
    const done = page.waitForResponse((r) => r.url().includes('/search/suggest') && new URL(r.url()).searchParams.get('q') === q, { timeout: 15000 });
    await page.locator('#SearchDrawer-Input').fill(q);
    check429((await done).status(), STORE + '/search/suggest');
    await page.waitForTimeout(800);
    const hrefs = await page.evaluate(() => [...document.querySelectorAll('#SearchDrawer-Results a[href]')].map((a) => a.getAttribute('href')));
    const withPsq = hrefs.filter((h) => h.includes('_psq='));
    const f = await flags();
    out(`  e gợi ý q=${J(q)}: ${hrefs.length} link, ${withPsq.length} có _psq (đầu: ${J(withPsq[0])}) ${J(f)}`);
    if (!isClean(f)) hrefBad.push(`gợi ý ${q}: ${J(f)}`);
    for (const href of withPsq) {
      if (/["<>\s]/.test(href)) hrefBad.push(`gợi ý ${q}: href chưa mã hóa ${href}`);
      if (new URL(href, STORE).searchParams.get('_psq') !== q) hrefBad.push(`gợi ý ${q}: _psq là ${new URL(href, STORE).searchParams.get('_psq')}`);
    }
    cardsChecked += q === 'dress' ? 0 : withPsq.length;
    if (cardsChecked) break;
  }
  verdict('e2 href _psq', hrefBad.length ? false : cardsChecked ? true : null, hrefBad.length ? J(hrefBad) : `${cardsChecked} link gợi ý có _psq của q chứa ký tự đặc biệt, đã mã hóa`);
  verdict('e3 href phân trang', hrefBad.length ? false : pagesChecked ? true : null, pagesChecked ? `${pagesChecked} link phân trang` : 'không q nào cho > 12 kết quả');
}

(async () => {
  if (!QA_BASE || new URL(STORE).hostname !== '127.0.0.1') throw new Error('Chỉ chạy qua proxy theme dev: đặt QA_BASE=http://127.0.0.1:9239');
  const session = await openPreview({ path: '/search', viewport: { width: 1280, height: 900 }, noPopup: true });
  ({ page, context } = session);
  // không dùng chung giỏ với phiên đã lưu; không bao giờ đi vào checkout
  await context.clearCookies({ name: 'cart' });
  await context.route((url) => /^\/checkouts?(\/|$)/.test(url.pathname), (route) => route.abort());
  try {
    await go('/search');
    for (const [key, test] of [['a', testA], ['b', testB], ['c', testC], ['d', testD], ['e', testE]]) {
      if (!want(key)) continue;
      try {
        await test();
      } catch (error) {
        if (/BLOCKED_429/.test(error.message)) throw error;
        process.exitCode = 2;
        verdict(key, null, 'lỗi chạy: ' + error.message.split('\n')[0]);
      }
    }
  } finally {
    try {
      await go('/search');
      await clearCart();
      out('dọn giỏ: item_count=' + (await getCart()).item_count);
    } catch (error) {
      out('dọn giỏ THẤT BẠI: ' + error.message.split('\n')[0]);
    }
    await session.browser.close();
  }
  if (failed && !process.exitCode) process.exitCode = 1;
})().catch((error) => { console.error(error.message); process.exit(2); });
