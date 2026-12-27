// announcement-text-zoom.cjs — FIX-77 (và phần còn lại của FIX-75) trên trang chủ thật: thanh thông báo ở chữ 100/200 % (từ bị bẻ, cuộn ngang, ô bấm, đè, icon tràn), focus bằng Tab thật, axe, CLS khi tải 375.
// Chạy (từ gốc repo): STORE_PASSWORD=... QA_BASE=http://127.0.0.1:9239 QA_NO_POPUP=1 MSYS_NO_PATHCONV=1 node tools/qa/announcement-text-zoom.cjs boxes <rộng> | focus <rộng> <cao> | cls <rộng> <cao>
// env SHOTS=<thư mục ngoài repo> (ảnh thanh). focus còn Tab tới nút tài khoản THẬT (<shopify-account>) sau khi bấm.
const path = require('path');
const { openPreview, settle } = require('./preview.cjs');

const [, , mode = 'boxes', W = '375', H = '700'] = process.argv;
const width = +W;
const height = +H;
const shots = process.env.SHOTS;
const engine = process.env.ENGINE || 'chromium'; // chromium | firefox | webkit (WebKit: QA_BASE=https://127.0.0.1:9242)
const open = () => openPreview({ path: '/', viewport: { width, height }, browserName: engine, contextOptions: width < 768 ? { hasTouch: true, ...(engine === 'firefox' ? {} : { isMobile: true }) } : {} });

async function zoom(page, pct) {
  await page.evaluate((p) => {
    let style = document.getElementById('qa-zoom');
    if (!style) document.head.append((style = Object.assign(document.createElement('style'), { id: 'qa-zoom' })));
    style.textContent = p === 100 ? '' : `html{font-size:${p}%!important}`;
  }, pct);
  await page.waitForTimeout(400);
  await settle(page);
}

function probe(index) {
  const de = document.documentElement;
  const bar = document.querySelector('.announcement-bar');
  const track = bar.querySelector('.carousel__track');
  const slides = [...bar.querySelectorAll('.announcement-bar__slide')];
  const slide = slides[index] || bar;
  if (track && slides[index]) track.scrollTo({ left: slide.offsetLeft - slides[0].offsetLeft, behavior: 'instant' });
  const rect = (e) => e.getBoundingClientRect();
  const shown = (e) => e.checkVisibility({ visibilityProperty: true }) && rect(e).width > 0;
  const name = (e) => e.tagName.toLowerCase() + '.' + e.classList[0];
  const hit = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;
  const broken = [];
  const lines = new Set();
  const textRects = [];
  const walker = document.createTreeWalker(slide, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.parentElement.checkVisibility() || node.parentElement.closest('.visually-hidden, dialog')) continue;
    for (const m of node.data.matchAll(/[^\s-]+-?/g)) {
      const range = document.createRange();
      range.setStart(node, m.index);
      range.setEnd(node, m.index + m[0].length);
      const rs = [...range.getClientRects()].filter((r) => r.width > 0);
      const tops = new Set(rs.map((r) => Math.round(r.top)));
      rs.forEach((r) => { lines.add(Math.round(r.top)); textRects.push(r); });
      if (tops.size > 1) broken.push(`${m[0]}(${m[0].length})`);
    }
  }
  const controls = [...bar.querySelectorAll('button, a[href]')].filter((e) => shown(e) && !e.closest('dialog'))
    .filter((e) => { const r = rect(e); const b = rect(bar); return r.left < b.right && r.right > b.left && (!e.closest('.announcement-bar__slide') || slide.contains(e)); });
  const small = controls.filter((c) => c.tagName === 'BUTTON' && (rect(c).width < 23.99 || rect(c).height < 23.99)).map(name);
  const overlap = [];
  controls.forEach((a, i) => controls.slice(i + 1).forEach((b) => { if (hit(rect(a), rect(b))) overlap.push(`${name(a)} & ${name(b)}`); }));
  for (const c of controls) if (c.tagName === 'BUTTON' && textRects.some((r) => hit(r, rect(c)))) overlap.push(`text & ${name(c)}`);
  const iconOut = [];
  for (const c of controls) for (const svg of c.querySelectorAll('svg')) {
    if (!shown(svg)) continue;
    const s = rect(svg); const r = rect(c);
    if (s.left < r.left - 0.5 || s.right > r.right + 0.5 || s.top < r.top - 0.5 || s.bottom > r.bottom + 0.5) iconOut.push(`${name(c)} icon ${s.width.toFixed(1)}x${s.height.toFixed(1)}`);
  }
  return {
    n: slides.length,
    doc: `${de.scrollWidth}/${de.clientWidth}`,
    bar: rect(bar).height.toFixed(1),
    lines: lines.size,
    text: slide.innerText.trim().replace(/\s+/g, ' ').slice(0, 60),
    textOut: textRects.some((r) => r.left < -0.5 || r.right > de.clientWidth + 0.5),
    hscroll: de.scrollWidth > de.clientWidth,
    boxes: controls.map((c) => `${name(c)} ${rect(c).width.toFixed(1)}x${rect(c).height.toFixed(1)}@${rect(c).x.toFixed(1)}`),
    broken, small, overlap, iconOut,
  };
}

async function boxes() {
  const { browser, page } = await open();
  await page.waitForTimeout(800);
  const pause = page.locator('.announcement-bar .carousel__pause');
  if (await pause.isVisible()) await pause.click();
  await page.mouse.move(0, height - 1);
  for (const pct of [100, 200]) {
    await zoom(page, pct);
    for (let i = 0, n = 1; i < n; i++) {
      await page.evaluate(probe, i);
      await page.waitForTimeout(700);
      const g = await page.evaluate(probe, i);
      n = g.n || 1;
      const bad = g.broken.length || g.small.length || g.overlap.length || g.iconOut.length || g.hscroll || g.textOut;
      console.log(`${bad ? 'FAIL' : 'PASS'} w${width} ${pct}% slide ${i + 1}/${n} doc=${g.doc} bar=${g.bar} dòng=${g.lines} "${g.text}"\n  ${g.boxes.join(' | ')}`);
      for (const k of ['broken', 'small', 'overlap', 'iconOut']) if (g[k].length) console.log(`  ${k}: ${g[k].join(' ; ')}`);
      if (g.textOut) console.log('  chữ ra ngoài khung');
      if (shots) await page.screenshot({ path: path.join(shots, `bar_${width}_${pct}_${i + 1}.png`), clip: { x: 0, y: 0, width, height: Math.max(60, Math.ceil(+g.bar) + 4) } });
    }
  }
  const AxeBuilder = require('../node_modules/@axe-core/playwright').default;
  for (const pct of [200, 100]) {
    await zoom(page, pct);
    const r = await new AxeBuilder({ page }).include('.announcement-bar').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
    console.log(`axe w${width} ${pct}%: violations=${r.violations.length} passes=${r.passes.length} incomplete=${r.incomplete.map((v) => v.id + ':' + v.nodes.length).join(',')}`);
    for (const v of r.violations) console.log(`  ${v.id} ${v.impact} ${v.nodes.map((n) => n.target.join(' ')).join(' ; ')}`);
  }
  await browser.close();
}

function focusProbe() {
  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  const root = document.activeElement.closest('.announcement-bar, shopify-account');
  const s = getComputedStyle(el);
  const r = el.getBoundingClientRect();
  const ring = s.outlineStyle === 'none' ? 0 : parseFloat(s.outlineWidth) + parseFloat(s.outlineOffset);
  const out = Math.max(0, ring); // offset âm: vòng vẽ bên trong phần tử
  const box = { left: r.left - out, top: r.top - out, right: r.right + out, bottom: r.bottom + out };
  const clipped = [];
  if (box.left < -0.5 || box.top < -0.5 || box.right > document.documentElement.clientWidth + 0.5 || box.bottom > innerHeight + 0.5) clipped.push('viewport');
  for (let p = el.parentElement || el.getRootNode().host; p && p !== document.body; p = p.parentElement || p.getRootNode().host) {
    const ps = getComputedStyle(p);
    if (ps.overflowX === 'visible' && ps.overflowY === 'visible') continue;
    const b = p.getBoundingClientRect();
    if (box.left < b.left - 0.5 || box.right > b.right + 0.5 || box.top < b.top - 0.5 || box.bottom > b.bottom + 0.5) clipped.push(p.tagName.toLowerCase() + '.' + p.classList[0]);
  }
  return {
    in: root ? root.tagName.toLowerCase() : '',
    name: el.tagName.toLowerCase() + '.' + el.classList[0] + ' ' + (el.getAttribute('aria-label') || el.textContent.trim().replace(/\s+/g, ' ').slice(0, 30)),
    outline: `${s.outlineStyle} ${s.outlineWidth} offset ${s.outlineOffset} ${s.outlineColor}`,
    ring, clipped,
    box: `${Math.round(box.left)},${Math.round(box.top)}..${Math.round(box.right)},${Math.round(box.bottom)}`,
    r: { x: r.x, y: r.y, w: r.width, h: r.height },
  };
}

async function step(page, i, label) {
  await page.waitForTimeout(500);
  await settle(page);
  const f = await page.evaluate(focusProbe);
  if (!f.in) return f;
  const bad = f.outline.startsWith('none') || f.clipped.length;
  console.log(`${bad ? 'FAIL' : 'PASS'} ${label} ${f.name} | ${f.outline} | ${f.box} size=${f.r.w.toFixed(1)}x${f.r.h.toFixed(1)}${f.clipped.length ? ' CLIPPED ' + f.clipped : ''}`);
  if (shots) await page.screenshot({ path: path.join(shots, `barfocus_${width}x${height}_${i}.png`), clip: { x: 0, y: 0, width, height: 240 } });
  return f;
}

async function focus() {
  const { browser, page } = await open();
  await page.waitForTimeout(800);
  await zoom(page, 200);
  let seen = 0;
  for (let i = 0; i < 15; i++) {
    await page.keyboard.press('Tab');
    const f = await step(page, i, 'tab');
    if (f.in) seen++;
    else if (seen) break;
  }
  console.log(`điều khiển trong thanh qua Tab: ${seen}`);
  // Real account component: activate the link, close its panel, then reach it with Tab / Shift+Tab
  const link = page.locator('account-loader > a[href]');
  if (await link.count()) {
    await link.focus();
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.querySelector('shopify-account')?.hidden === false && !document.querySelector('account-loader > a'), null, { timeout: 10000 }).catch(() => console.log('  account không đổi sang component'));
    await page.waitForTimeout(1200);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(800);
    await page.keyboard.press('Tab');
    await page.keyboard.press('Shift+Tab');
    const f = await step(page, 'account', 'account sau khi bấm');
    if (f.in !== 'shopify-account') console.log('  focus không ở shopify-account:', f.name);
  }
  await browser.close();
}

async function cls() {
  const { browser, page } = await open();
  await page.addInitScript(() => {
    window.__ls = [];
    const sel = (n) => (n?.nodeType === 1 ? n.tagName.toLowerCase() + '.' + n.classList[0] : '#text');
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) window.__ls.push({ t: Math.round(e.startTime), v: e.value, input: e.hadRecentInput, src: (e.sources || []).map((s) => sel(s.node) + (s.node && (s.node.nodeType === 1 ? s.node : s.node.parentElement)?.closest('site-header, .announcement-bar') ? '[header-group]' : '')) });
    }).observe({ type: 'layout-shift', buffered: true });
  });
  for (let run = 1; run <= 3; run++) {
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(6500);
    const list = await page.evaluate(() => window.__ls);
    const total = list.filter((e) => !e.input).reduce((a, e) => a + e.v, 0);
    const group = list.filter((e) => !e.input && e.src.some((s) => s.includes('[header-group]'))).reduce((a, e) => a + e.v, 0);
    console.log(`CLS w${width} lượt ${run}: trang=${total.toFixed(4)} header-group=${group.toFixed(4)} ${JSON.stringify(list.slice(0, 6))}`);
  }
  await browser.close();
}

({ boxes, focus, cls })[mode]().catch((e) => { console.error(e.message); process.exit(1); });
