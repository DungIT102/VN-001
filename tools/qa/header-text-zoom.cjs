// header-text-zoom.cjs — FIX-75: header ở chữ 200 % trên trang thật (tràn ngang, ô bấm 44x44 và không đè nhau, nút tài khoản trước/sau khi bấm, focus, axe).
// Chạy (từ gốc repo): QA_BASE=http://127.0.0.1:9239 QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 node tools/qa/header-text-zoom.cjs boxes <320|375|768|1440> | focus <rộng> <cao> | axe <rộng>
// env CART_VARIANT_IDS=<id> (boxes: đo thêm giỏ có hàng, xong thì /cart/clear.js), SHOTS=<thư mục ngoài repo> (ảnh header).
const path = require('path');
const { openPreview, settle, safeRequest, STORE } = require('./preview.cjs');

const [, , mode = 'boxes', W = '375', H = '700'] = process.argv;
const width = +W;
const height = +H;
const shots = process.env.SHOTS;
const engine = process.env.ENGINE || 'chromium'; // chromium | firefox | webkit (WebKit: QA_BASE=https://127.0.0.1:9242)

const open = (extra = {}) => openPreview({ path: '/', viewport: { width, height }, browserName: engine, contextOptions: width < 768 ? { hasTouch: true, ...(engine === 'firefox' ? {} : { isMobile: true }) } : {}, ...extra });

async function zoom(page, pct) {
  await page.evaluate((p) => {
    let style = document.getElementById('qa-zoom');
    if (!style) document.head.append((style = Object.assign(document.createElement('style'), { id: 'qa-zoom' })));
    style.textContent = p === 100 ? '' : `html{font-size:${p}%!important}`;
  }, pct);
  await page.waitForTimeout(400);
  await settle(page);
}

function probe() {
  const de = document.documentElement;
  const cw = de.clientWidth;
  const root = document.querySelector('site-header');
  const name = (e) => e.tagName.toLowerCase() + (e.classList[0] ? '.' + e.classList[0] : '') + (e.getAttribute('aria-label') ? `[${e.getAttribute('aria-label')}]` : '') + (e.getAttribute('part') ? `::part(${e.getAttribute('part')})` : '');
  const shown = (e) => e.checkVisibility({ visibilityProperty: true }) && e.getBoundingClientRect().width > 0 && !e.closest('dialog, [role="dialog"], .visually-hidden');
  const targets = [...root.querySelectorAll('a[href], button, input, select, summary')].filter(shown);
  for (const host of root.querySelectorAll('shopify-account')) {
    const button = host.shadowRoot?.querySelector('button, a[href]');
    if (button && shown(host) && button.getBoundingClientRect().width > 0) targets.push(button);
  }
  const rect = (e) => e.getBoundingClientRect();
  const hit = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;
  const fmt = (e) => { const r = rect(e); return `${name(e)} ${r.width.toFixed(1)}x${r.height.toFixed(1)}@${r.x.toFixed(1)},${r.y.toFixed(1)}`; };
  const small = targets.filter((t) => rect(t).width < 43.99 || rect(t).height < 43.99).map(fmt);
  const overlap = [];
  targets.forEach((a, i) => targets.slice(i + 1).forEach((b) => { if (hit(rect(a), rect(b))) overlap.push(`${name(a)} & ${name(b)}`); }));
  const marks = [...root.querySelectorAll('.site-header__logo-image, .site-header__logo-text')].filter(shown);
  for (const mark of marks) for (const t of targets) if (!t.classList.contains('site-header__logo') && hit(rect(mark), rect(t))) overlap.push(`logo-mark & ${name(t)}`);
  const logo = marks.map((m) => `${fmt(m)} text=${m.scrollWidth}/${m.clientWidth}`);
  const outside = [root, ...root.querySelectorAll('*')].filter((e) => shown(e) && !e.closest('svg') && (rect(e).right > cw + 0.5 || rect(e).left < -0.5)).map((e) => `${name(e)} ${Math.round(rect(e).left)}..${Math.round(rect(e).right)}`);
  const pageOut = [...document.querySelectorAll('body *')].filter((e) => e.checkVisibility() && rect(e).right > cw + 0.5 && !root.contains(e)).filter((e) => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (getComputedStyle(p).overflowX !== 'visible') return false; return true; }).slice(0, 8).map((e) => `${e.tagName.toLowerCase()}.${e.classList[0]} r=${Math.round(rect(e).right)} in ${e.closest('.shopify-section')?.id}`);
  const accountHost = root.querySelector('shopify-account');
  return {
    doc: `${de.scrollWidth}/${cw} inner=${innerWidth}`,
    hdr: `${root.scrollWidth}/${root.clientWidth} h=${rect(root).height.toFixed(1)}`,
    overflow: de.scrollWidth > cw,
    hdrOverflow: root.scrollWidth > root.clientWidth || outside.length > 0,
    targets: targets.map(fmt),
    logo, small, overlap, outside, pageOut,
    account: accountHost ? `host hidden=${accountHost.hidden} ${fmt(accountHost)}` : 'link',
    count: root.querySelector('[data-cart-count]')?.hidden === false ? root.querySelector('[data-cart-count] [aria-hidden]').textContent.trim() : '0',
  };
}

async function report(page, id) {
  const g = await page.evaluate(probe);
  const bad = g.overflow || g.hdrOverflow || g.small.length || g.overlap.length || !g.logo.length;
  console.log(`${bad ? 'FAIL' : 'PASS'} ${id} doc=${g.doc} hdr=${g.hdr} giỏ=${g.count} account=${g.account}\n  targets: ${g.targets.join(' | ')}\n  logo: ${g.logo.join(' | ')}`);
  for (const key of ['small', 'overlap', 'outside', 'pageOut']) if (g[key].length) console.log(`  ${key}: ${g[key].join(' ; ')}`);
  if (shots) await page.screenshot({ path: path.join(shots, id.replace(/[^\w-]+/g, '_') + '.png'), clip: { x: 0, y: 0, width, height: Math.min(height, 360) } });
}

async function boxes() {
  const { browser, context, page } = await open();
  const css = await page.evaluate(async () => { const link = document.querySelector('link[href*="styles.css"]'); return link ? (await (await fetch(link.href)).text()) : ''; });
  console.log(`url=${new URL(page.url()).host} CSS FIX-75 có trên theme: ${css.includes('--stf-local-s-site-header-box-width')}`);
  const clear = () => safeRequest(context.request, 'post', `${STORE}/cart/clear.js`);
  const variant = process.env.CART_VARIANT_IDS?.split(',')[0];
  try {
    await clear();
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(800);
    for (const pct of [100, 200]) { await zoom(page, pct); await report(page, `w${width} ${pct}% empty link`); }
    if (variant) {
      let res = await safeRequest(context.request, 'post', `${STORE}/cart/add.js`, { data: { items: [{ id: +variant, quantity: 99 }] } });
      console.log(`add.js qty99 -> ${res.status()}`);
      if (!res.ok()) console.log(`add.js qty1 -> ${(res = await safeRequest(context.request, 'post', `${STORE}/cart/add.js`, { data: { items: [{ id: +variant, quantity: 1 }] } })).status()}`);
      await page.reload({ waitUntil: 'load' });
      await page.waitForTimeout(800);
      for (const pct of [100, 200]) { await zoom(page, pct); await report(page, `w${width} ${pct}% cart link`); }
    }
    // Account: press the real link, wait for the component, close its panel, measure again
    await zoom(page, 200);
    const link = page.locator('account-loader > a[href]');
    if (await link.count()) {
      if (width < 768) await link.tap();
      else await link.click();
      await page.waitForFunction(() => document.querySelector('shopify-account')?.hidden === false && !document.querySelector('account-loader > a'), null, { timeout: 10000 }).catch(() => console.log('  account không đổi sang component trong 10 s'));
      await page.waitForTimeout(1200);
      console.log(`  sau bấm url=${new URL(page.url()).pathname} dialogs=${await page.evaluate(() => document.querySelector('shopify-account')?.shadowRoot?.querySelectorAll('dialog[open]').length)}`);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(800);
      for (const pct of [200, 100]) { await zoom(page, pct); await report(page, `w${width} ${pct}% cart component`); }
    } else console.log('  không có account-loader > a');
  } finally {
    await clear();
    console.log('giỏ đã dọn');
    await browser.close();
  }
}

function focusProbe() {
  let el = document.activeElement;
  const chain = [el];
  while (el?.shadowRoot?.activeElement) chain.push((el = el.shadowRoot.activeElement));
  const header = document.querySelector('site-header');
  const inHeader = header.contains(chain[0]);
  const s = getComputedStyle(el);
  const r = el.getBoundingClientRect();
  const ring = s.outlineStyle === 'none' ? 0 : parseFloat(s.outlineWidth) + parseFloat(s.outlineOffset);
  const box = { left: r.left - ring, top: r.top - ring, right: r.right + ring, bottom: r.bottom + ring };
  const de = document.documentElement;
  const clipped = [];
  if (box.left < -0.5 || box.top < -0.5 || box.right > de.clientWidth + 0.5 || box.bottom > innerHeight + 0.5) clipped.push('viewport');
  for (let p = el.parentElement || el.getRootNode().host; p && p !== document.body; p = p.parentElement || p.getRootNode().host) {
    const ps = getComputedStyle(p);
    if (ps.overflowX === 'visible' && ps.overflowY === 'visible' && ps.clipPath === 'none') continue;
    const b = p.getBoundingClientRect();
    if (box.left < b.left - 0.5 || box.right > b.right + 0.5 || box.top < b.top - 0.5 || box.bottom > b.bottom + 0.5) clipped.push(p.tagName.toLowerCase() + '.' + p.classList[0]);
  }
  const covered = [];
  for (const [x, y] of [[r.left + 2, r.top + 2], [r.right - 2, r.top + 2], [r.left + 2, r.bottom - 2], [r.right - 2, r.bottom - 2], [r.left + r.width / 2, r.top + r.height / 2]]) {
    let top = document.elementFromPoint(x, y);
    while (top?.shadowRoot) { const inner = top.shadowRoot.elementFromPoint(x, y); if (!inner || inner === top) break; top = inner; }
    let own = false;
    for (let n = top; n; n = n.parentNode || n.host) if (n === el) { own = true; break; }
    if (!own) covered.push(top ? top.tagName.toLowerCase() + '.' + top.classList[0] : 'none');
  }
  return {
    inHeader,
    name: el.tagName.toLowerCase() + '.' + el.classList[0] + ' ' + (el.getAttribute('aria-label') || el.textContent.trim().replace(/\s+/g, ' ').slice(0, 30)),
    outline: `${s.outlineStyle} ${s.outlineWidth} offset ${s.outlineOffset} ${s.outlineColor}`,
    box: `${Math.round(box.left)},${Math.round(box.top)}..${Math.round(box.right)},${Math.round(box.bottom)}`,
    ring, clipped, covered,
  };
}

async function focusStep(page, label, i) {
  await page.waitForTimeout(150);
  await settle(page, 'site-header');
  const f = await page.evaluate(focusProbe);
  if (!f.inHeader) return f;
  const bad = !f.ring || f.clipped.length || f.covered.length || f.outline.startsWith('none');
  console.log(`${bad ? 'FAIL' : 'PASS'} ${label} ${f.name} | ${f.outline} | ${f.box}${f.clipped.length ? ' CLIPPED ' + f.clipped : ''}${f.covered.length ? ' COVERED ' + f.covered : ''}`);
  if (shots) await page.screenshot({ path: path.join(shots, `focus_${width}x${height}_${label}_${i}.png`), clip: { x: 0, y: 0, width, height: 300 } });
  return f;
}

async function focus() {
  const { browser, page } = await open();
  await page.waitForTimeout(800);
  await zoom(page, 200);
  let seen = 0;
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press('Tab');
    const f = await focusStep(page, 'tab', i);
    if (f.inHeader) seen++;
    else if (seen) break;
  }
  console.log(`điều khiển trong header qua Tab: ${seen}`);
  // Back into the header from further down the page (hide on scroll + sticky)
  for (let i = 0; i < 4; i++) await page.keyboard.press('Tab');
  await page.evaluate(() => window.scrollBy({ top: 900, behavior: 'instant' }));
  await page.waitForTimeout(600);
  let back = 0;
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Shift+Tab');
    const f = await focusStep(page, 'shifttab', i);
    if (f.inHeader) back++;
    else if (back) break;
  }
  console.log(`điều khiển trong header qua Shift+Tab: ${back}`);
  await browser.close();
}

async function axe() {
  const AxeBuilder = require('../node_modules/@axe-core/playwright').default;
  const { browser, page } = await open();
  await page.waitForTimeout(1000);
  for (const pct of [100, 200]) {
    await zoom(page, pct);
    const r = await new AxeBuilder({ page }).include('.site-header').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
    console.log(`axe w${width} ${pct}%: violations=${r.violations.length} passes=${r.passes.length} incomplete=${r.incomplete.map((v) => v.id + ':' + v.nodes.length).join(',')}`);
    for (const v of r.violations) console.log(`  ${v.id} ${v.impact} ${v.nodes.map((n) => n.target.join(' ')).join(' ; ')}`);
  }
  await browser.close();
}

({ boxes, focus, axe })[mode]().catch((e) => { console.error(e.message); process.exit(1); });
