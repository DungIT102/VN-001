/**
 * localization-dropdown-pos.cjs — vị trí/hình thức dropdown quốc gia (PRD-06b T01-02: N1, N2, F2 + P2).
 * Chạy từ tools/:
 *   QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... MSYS_NO_PATHCONV=1 node qa/localization-dropdown-pos.cjs <thư-mục-ảnh>
 * Trang ?view=qa-localization, Chromium. Ghi JSON ra stdout, ảnh vào thư mục tham số.
 */
const { openPreview, settle } = require('./preview.cjs');
const OUT = process.argv[2];
const PATH = '/?view=qa-localization';
const HDR = '.localization-form__trigger--header .localization-form__toggle';
const FTR = '.localization-form__trigger--footer .localization-form__toggle';
const r1 = (n) => +n.toFixed(1);

async function openAndMeasure(page, sel, shot) {
  const b = await page.locator(sel).first().boundingBox();
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  await page.waitForSelector('dialog[id^=Localization-][open]');
  await settle(page, 'dialog[open]');
  const m = await page.evaluate(() => {
    const d = document.querySelector('dialog[id^=Localization-][open]');
    const r = d.getBoundingClientRect(), cs = getComputedStyle(d), bd = getComputedStyle(d, '::backdrop');
    const p = document.createElement('i'); p.style.cssText = 'border:1px solid var(--stf-scheme-border)'; d.append(p);
    const tok = getComputedStyle(p).borderTopColor; p.remove();
    return { r: { x: r.x, y: r.y, w: r.width, h: r.height, r: r.right, b: r.bottom }, vw: innerWidth, vh: innerHeight,
      bdBg: bd.backgroundColor, bdFilter: bd.backdropFilter, bw: cs.borderTopWidth, bs: cs.borderTopStyle, bc: cs.borderTopColor, tok,
      scheme: d.className.match(/color-scheme-\d+/)?.[0],
      body: (() => { const x = d.querySelector('.overlay-dialog__body'); return x && { sh: x.scrollHeight, ch: x.clientHeight }; })(),
      firstRow: (() => { const t = d.querySelector('.overlay-dialog__body'); const o = d.querySelector('.localization-form__option'); return t && o && { gapTop: Math.round(o.getBoundingClientRect().top - t.getBoundingClientRect().top) }; })(),
      longest: [...d.querySelectorAll('.localization-form__option')].filter((e) => e.scrollWidth > e.clientWidth + 1).length };
  });
  m.btn = { x: r1(b.x), y: r1(b.y), r: r1(b.x + b.width), b: r1(b.y + b.height), w: r1(b.width), h: r1(b.height) };
  if (shot) await page.screenshot({ path: `${OUT}/${shot}.png` });
  return m;
}
const verdict = (m, mode) => {
  const d = m.r, bt = m.btn;
  const gap = mode === 'down' ? d.y - bt.b : bt.y - d.b;
  const inVp = d.x >= 0 && d.y >= 0 && d.r <= m.vw && d.b <= m.vh;
  return { gap: r1(gap), gapOk: gap >= 0 && gap <= 12, rightDelta: r1(Math.abs(d.r - bt.r)), w: r1(d.w), h: r1(d.h), inVp, backdropOk: /^rgba\(0, 0, 0, 0\)|transparent/.test(m.bdBg) && m.bdFilter === 'none', bdBg: m.bdBg, bdFilter: m.bdFilter };
};
const close = async (page) => { await page.keyboard.press('Escape'); await page.waitForTimeout(400); };
const unhide = (page) => page.evaluate(() => document.querySelectorAll('[data-localization-search-field]').forEach((e) => e.removeAttribute('hidden')));
async function revealHeader(page) {
  await page.evaluate(() => scrollTo(0, 600)); await page.waitForTimeout(500);
  await page.mouse.wheel(0, -60); await page.waitForTimeout(400);
  for (let i = 0; i < 12 && await page.evaluate(() => !!document.querySelector('[data-hidden]')); i++) { await page.mouse.wheel(0, -60); await page.waitForTimeout(300); }
}
(async () => {
  const out = {};
  const mk = async (w, h) => { const o = await openPreview({ path: PATH, viewport: { width: w, height: h }, noPopup: true }); await o.page.waitForTimeout(1200); return o; };
  let { browser, page } = await mk(1440, 900);
  const full = async (key, sel, mode, shot) => { const m = await openAndMeasure(page, sel, shot); out[key] = { ...verdict(m, mode), tok: m.tok, border: `${m.bw} ${m.bs} ${m.bc}`, scheme: m.scheme, body: m.body, firstRowGap: m.firstRow, clippedRows: m.longest, scrollY: await page.evaluate(() => scrollY) }; await close(page); };
  await full('hdr0_hidden', HDR, 'down', 'hdr-1440-y0');
  await unhide(page);
  await full('hdr0_unhidden', HDR, 'down', 'hdr-1440-y0-search');
  await revealHeader(page);
  await full('hdrSticky', HDR, 'down', 'hdr-1440-sticky');
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight)); await page.waitForTimeout(500);
  await full('ftrEnd', FTR, 'up', 'ftr-1440-end');
  await page.evaluate(() => { const s = document.createElement('div'); s.style.height = '900px'; document.body.append(s); });
  await page.evaluate((sel) => { const t = document.querySelector(sel); scrollTo(0, t.getBoundingClientRect().top + scrollY - 100); }, FTR);
  await page.waitForTimeout(500);
  await full('ftrRoom', FTR, 'down', 'ftr-1440-room');
  await browser.close();
  ({ browser, page } = await mk(768, 1024));
  await full('hdr768', HDR, 'down', 'hdr-768');
  await browser.close();
  ({ browser, page } = await mk(1440, 600));
  await full('hdr1440x600', HDR, 'down', 'hdr-1440x600');
  await browser.close();
  console.log(JSON.stringify(out, null, 1));
})().catch((e) => { console.error(e.message); process.exit(1); });
