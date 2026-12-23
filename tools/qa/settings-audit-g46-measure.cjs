/**
 * settings-audit-g46-measure.cjs — FIX-32 nhóm G4+G6: badge thẻ (sale/sold-out), social links footer, countdown timezone,
 * cart note, cart rỗng (message/nút/link, trang + drawer), màu bubble giỏ.
 * Chạy từ tools/:
 *   PREVIEW_THEME_ID=<id> STORE_PASSWORD=<env> CART_VARIANT_IDS=<id> MSYS_NO_PATHCONV=1 node qa/settings-audit-g46-measure.cjs <outDir> <tag> [axe=0|1]
 * Ghi <outDir>/<tag>.json: badges[page], social[w], countdown[tz], cartEmpty[w], cartFull[w], bubble, axe.
 * Countdown cần section countdown-timer bật (disabled:false) trong header-group của cây audit.
 */
const fs = require('fs'); const path = require('path');
const AxeBuilder = require('@axe-core/playwright').default || require('@axe-core/playwright');
const { openPreview, settle } = require('./preview.cjs');
const { seedCart } = require('./cart-drawer-seed.cjs');

const outDir = process.argv[2]; const tag = process.argv[3] || 's0'; const doAxe = process.argv[4] === '1';
fs.mkdirSync(outDir, { recursive: true });
const open = (p, w, extra = {}) => openPreview({ path: p, viewport: { width: w, height: w === 375 ? 812 : 900 }, noPopup: true, contextOptions: { ...(w === 375 ? { isMobile: true, hasTouch: true } : {}), ...extra } });
const axe = async (page) => {
  await page.evaluate(() => window.scrollTo(0, 0)); await settle(page, 'body');
  const a = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).exclude('#PBarNextFrame').analyze();
  return { count: a.violations.length, items: a.violations.map((v) => v.id + ':' + v.nodes.length) };
};

const BADGES = () => {
  const cards = [...document.querySelectorAll('.product-card')];
  const texts = [...document.querySelectorAll('.product-card__badge')].map((b) => (b.classList.contains('product-card__badge--sold-out') ? 'SOLD:' : 'SALE:') + b.textContent.trim());
  return { cards: cards.length, saleBadges: document.querySelectorAll('.product-card__badge--sale').length, soldBadges: document.querySelectorAll('.product-card__badge--sold-out').length,
    compareCards: document.querySelectorAll('.product-card__price-compare').length, texts: [...new Set(texts)].slice(0, 8), sample: texts.slice(0, 6) };
};
const SOCIAL = () => [...document.querySelectorAll('.social-icons__link')].map((a) => { const r = a.getBoundingClientRect(); return { href: a.getAttribute('href'), name: a.getAttribute('aria-label'), w: Math.round(r.width), h: Math.round(r.height), svg: a.querySelectorAll('svg').length }; });
const CART = () => {
  const q = (s) => document.querySelector(s);
  const btn = q('.main-cart__empty a');
  const dr = q('#CartDrawer');
  return {
    pageMsg: q('.main-cart__empty-message') && q('.main-cart__empty-message').textContent.trim(),
    pageBtnText: btn && btn.textContent.trim(), pageBtnHref: btn && btn.getAttribute('href'),
    pageNote: document.querySelectorAll('.main-cart .cart-note textarea, .main-cart textarea[name="note"]').length,
    pageNoteHiddenWrap: document.querySelectorAll('.cart-note[hidden]').length,
    drawerText: dr ? dr.querySelector('#CartDrawer-Content').textContent.replace(/\s+/g, ' ').trim().slice(0, 160) : null,
    drawerLinks: dr ? [...dr.querySelectorAll('#CartDrawer-Content a')].map((a) => a.textContent.trim() + ' -> ' + a.getAttribute('href')) : null,
    drawerNote: document.querySelectorAll('#CartDrawer-Note').length, drawerNoteWrap: document.querySelectorAll('[data-cart-tool="note"]').length,
    lines: document.querySelectorAll('.main-cart__items > li').length,
  };
};
const COUNTDOWN = () => {
  const el = document.querySelector('countdown-timer');
  if (!el) return { present: false };
  const v = (u) => { const c = el.querySelector(`[data-unit="${u}"]`); return c ? Number(c.textContent) : null; };
  return { present: true, tz: el.dataset.tz, end: el.dataset.end || null, local: el.dataset.local || null, d: v('days'), h: v('hours'), m: v('minutes'), s: v('seconds'), remainSec: v('days') * 86400 + v('hours') * 3600 + v('minutes') * 60 + v('seconds'), nowMs: Date.now() };
};

(async () => {
  const R = { tag, date: new Date().toISOString(), root: {}, badges: {}, social: {}, countdown: {}, cartEmpty: {}, cartFull: {}, bubble: {}, axe: {} };
  // Badge (1440)
  for (const p of ['/collections/all', '/collections/qa-test']) {
    const { page, browser } = await open(p, 1440);
    try { await page.waitForLoadState('load'); await settle(page, 'body'); R.badges[p] = await page.evaluate(BADGES); } finally { await browser.close(); }
  }
  // Home: social 1440/375 + countdown theo múi giờ trình duyệt
  for (const w of [1440, 375]) {
    const { page, browser } = await open('/', w);
    try {
      await page.waitForLoadState('load'); await settle(page, 'body');
      R.social[w] = await page.evaluate(SOCIAL);
      if (w === 1440) { R.root.bubbleVar = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--stf-cart-bubble-text').trim()); if (doAxe) R.axe.home = await axe(page); }
    } finally { await browser.close(); }
  }
  for (const tz of ['Asia/Tokyo', 'America/Los_Angeles']) {
    const { page, browser } = await open('/', 1440, { timezoneId: tz });
    try { await page.waitForLoadState('load'); await settle(page, 'body'); await page.waitForTimeout(1200); R.countdown[tz] = await page.evaluate(COUNTDOWN); } finally { await browser.close(); }
  }
  // Giỏ rỗng
  for (const w of [1440, 375]) {
    const { page, browser } = await open('/cart', w);
    try { await page.waitForLoadState('load'); await settle(page, 'body'); R.cartEmpty[w] = await page.evaluate(CART); if (w === 1440 && doAxe) R.axe.cartEmpty = await axe(page); } finally { await browser.close(); }
  }
  // Giỏ có hàng + bubble
  for (const w of [1440, 375]) {
    const { page, browser } = await open('/', w);
    try {
      await page.waitForLoadState('load');
      await seedCart(page, { lines: 1 });
      await page.goto(new URL('/', page.url()).href); await page.waitForLoadState('load'); await settle(page, 'body');
      R.bubble[w] = await page.evaluate(() => { const b = document.querySelector('.site-header__cart-count'); if (!b) return null; const c = getComputedStyle(b); return { color: c.color, bg: c.backgroundColor, text: b.textContent.trim(), display: c.display }; });
      await page.goto(new URL('/cart', page.url()).href); await page.waitForLoadState('load'); await settle(page, 'body');
      R.cartFull[w] = await page.evaluate(CART);
      if (w === 1440 && doAxe) R.axe.cartFull = await axe(page);
    } finally { await browser.close(); }
  }
  const f = path.join(outDir, tag + '.json');
  fs.writeFileSync(f, JSON.stringify(R, null, 2)); console.log('written', f);
})().catch((e) => { console.error(e.message); process.exit(1); });
