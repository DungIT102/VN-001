// header-layouts-fixture.cjs — PRD-04c: helper mở trang với khối site-header của header group được thay bằng một khối F0–F4
// lấy từ fixture `/?view=qa-header-layouts` (templates/index.qa-header-layouts.json, gitignored). KHÔNG sửa header-group.json.
//   F0 drawer / logo_left · F1 logo_left_inline / logo_left_menu_right / hover · F2 logo_left_center / logo_center / click
//   F3 logo_center_inline / logo_left / hover · F4 như F1 nhưng menu rỗng, drawer_menu main-menu (bố cục hiệu lực = drawer)
// Dùng (từ tools/): const { openLayout } = require('./qa/header-layouts-fixture.cjs');
//   const { browser, page } = await openLayout({ key: 'f1', path: '/', viewport: { width: 1440, height: 900 }, browserName: 'chromium' });
// Tùy chọn: items (nhân <li> cấp 1 tới N), noParentLink (gỡ link đầu dropdown, giả lập url "#"),
//   drawerStyle ('below'|'sidebar'), synth (thay danh sách cấp 1 bằng menu 3 cấp mô phỏng đúng cấu trúc header-nav.liquid, dùng khi store chưa có menu 3 cấp),
//   contextOptions, noPopup (mặc định true). Chạy với QA_BASE, STORE_PASSWORD (xem preview.cjs).
const fs = require('fs');
const path = require('path');
const { openPreview, safeRequest, STORE } = require('./preview.cjs');

const FIXTURE_PATH = '/?view=qa-header-layouts';

function balancedDiv(html, startIdx) {
  const re = /<div\b|<\/div>/g;
  re.lastIndex = startIdx;
  let depth = 0;
  let m;
  while ((m = re.exec(html))) {
    depth += m[0] === '</div>' ? -1 : 1;
    if (depth === 0) return m.index + m[0].length;
  }
  throw new Error('div không cân bằng');
}

function sectionBounds(html, idPattern) {
  const m = html.match(idPattern);
  if (!m) throw new Error('Không thấy section ' + idPattern);
  const start = m.index;
  return { start, end: balancedDiv(html, start) };
}

const openTag = (html) => html.match(/^<div[^>]*>/)[0];

function synthMenu(groupName) {
  const chevronSvg = fs.readFileSync(path.join(__dirname, '../../assets/chevron-down-small.svg'), 'utf8');
  const chevron = `<span class="icon header-nav__chevron" aria-hidden="true">${chevronSvg}</span>`;
  const sub = (cls, href, text) => `<li class="header-nav__subitem">${href ? `<a class="header-nav__sublink${cls}" href="${href}"${cls ? ' data-header-nav-parent-link' : ''}>${text}</a>` : `<span class="header-nav__sublabel">${text}</span>`}</li>`;
  const parent = (title, url, children) => `<li class="header-nav__item"><details class="header-nav__details" name="${groupName}"><summary class="header-nav__summary">${title}${chevron}</summary><div class="header-nav__panel"><ul class="header-nav__sublist" role="list">${url ? sub(' header-nav__sublink--parent', url, 'View all ' + title) : ''}${children}</ul></div></details></li>`;
  const nested = (title, url, kids) => `<li class="header-nav__subitem">${url ? `<a class="header-nav__sublink" href="${url}">${title}</a>` : `<span class="header-nav__sublabel">${title}</span>`}<ul class="header-nav__sublist header-nav__sublist--nested" role="list">${kids.map((k) => `<li class="header-nav__subitem"><a class="header-nav__sublink" href="/collections/all?q=${k}">${k}</a></li>`).join('')}</ul></li>`;
  return [
    parent('Dresses', '/collections/all', nested('Casual', '/collections/all', ['Maxi', 'Mini']) + nested('Evening', '', ['Gowns', 'Cocktail']) + sub('', '/collections/all', 'Sale')),
    parent('Shoes', '', sub('', '/collections/all', 'Boots') + sub('', '/collections/all', 'Sandals')),
    '<li class="header-nav__item"><a class="header-nav__link" href="/pages/about">About</a></li>',
    '<li class="header-nav__item"><a class="header-nav__link" href="/pages/contact">Contact</a></li>',
  ].join('');
}

function applyOptions(inner, sectionId, { items, noParentLink, drawerStyle, synth }) {
  let html = inner;
  if (synth) {
    const name = 'header-nav-' + sectionId;
    html = html.replace(/(<ul class="header-nav__list"[^>]*>)[\s\S]*?(<\/ul>\s*<\/nav>)/, (_, a, b) => a + synthMenu(name) + b);
  }
  if (items) {
    html = html.replace(/(<ul class="header-nav__list"[^>]*>)([\s\S]*?)(<\/ul>\s*<\/nav>)/, (_, a, list, b) => {
      const lis = list.match(/<li class="header-nav__item">[\s\S]*?<\/li>\s*(?=<li class="header-nav__item">|$)/g) || [list];
      const out = [];
      for (let i = 0; i < items; i++) out.push(lis[i % lis.length].replace(/name="([^"]+)"/, 'name="$1"'));
      return a + out.join('') + b;
    });
  }
  if (noParentLink) html = html.replace(/<li class="header-nav__subitem">\s*<a[^>]*data-header-nav-parent-link[\s\S]*?<\/li>/g, '');
  if (drawerStyle) {
    const other = drawerStyle === 'below' ? 'sidebar' : 'below';
    html = html.replaceAll('menu-drawer--' + other, 'menu-drawer--' + drawerStyle).replaceAll(`data-style="${other}"`, `data-style="${drawerStyle}"`);
  }
  return html;
}

async function openLayout({ key = 'f0', path = '/', browserName = 'chromium', viewport, contextOptions = {}, noPopup = true, ...options } = {}) {
  const opened = await openPreview({ path, browserName, viewport, contextOptions, noPopup });
  const { context, page } = opened;
  const targetPath = new URL(STORE + path).pathname;
  const targetSearch = new URL(STORE + path).search;
  await page.route((url) => url.pathname === targetPath && url.search === targetSearch, async (route) => {
    if (route.request().resourceType() !== 'document') return route.continue();
    const response = await route.fetch();
    const target = await response.text();
    const fixtureRes = await safeRequest(context.request, 'get', STORE + FIXTURE_PATH);
    const fixture = await fixtureRes.text();
    const fx = sectionBounds(fixture, new RegExp(`<div id="shopify-section-[^"]*__${key}"`));
    const fixtureHtml = fixture.slice(fx.start, fx.end);
    const inner = fixtureHtml.slice(openTag(fixtureHtml).length, fixtureHtml.length - '</div>'.length);
    const siteHeaderAt = target.indexOf('<site-header');
    const wrapStart = target.lastIndexOf('<div id="shopify-section-', siteHeaderAt);
    const wrapEnd = balancedDiv(target, wrapStart);
    const wrapper = target.slice(wrapStart, wrapEnd);
    const fixtureId = openTag(fixtureHtml).match(/id="([^"]+)"/)[1];
    const targetClass = openTag(wrapper).match(/class="([^"]*)"/)[1];
    const replaced = `<div id="${fixtureId}" class="${targetClass}">${applyOptions(inner, fixtureId.replace('shopify-section-', ''), options)}</div>`;
    await route.fulfill({ response, body: target.slice(0, wrapStart) + replaced + target.slice(wrapEnd) });
  });
  await page.reload({ waitUntil: 'load' });
  return opened;
}

module.exports = { openLayout, FIXTURE_PATH };
