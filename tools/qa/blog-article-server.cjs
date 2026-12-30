// blog-article-server.cjs: PRD-32, what the server prints on the blog and article pages (qa-journal, 7 posts of qa-blog.mjs).
// Run from tools/: QA_BASE=http://127.0.0.1:9239 STORE_PASSWORD=... QA_NO_POPUP=1 node qa/blog-article-server.cjs <article|blog|images|nojs>
//   A run opens the dev theme only and changes nothing on the store.
//   article: T01b-N2, N3 · blog: T01a-N1..N3, T03a-N1, N3, N4, SRA past the last page · images: T01a-P1 · nojs: T03a-N5
// Expected publish times: node qa/qa-blog.mjs plan, printed ISO times joined with "," in QA_DATES, J1 first (optional).
// blog mode also needs templates blog.qa-n365, qa-n5, qa-two and the temporary blog.qa-nofeat, qa-nodate, qa-j4.
const { openPreview, settle, safeGoto, safeRequest, STORE } = require('./preview.cjs');

const BLOG = '/blogs/qa-journal';
const POSTS = [
  ['seven', 'QA J1: The newest article'],
  ['six', 'QA J2: An article without an image'],
  ['five', 'QA J3: An article without a summary'],
  ['four', 'QA J4: A very long title that keeps going so the card and the article page can be checked with many lines of text, 120'],
  ['three', 'QA J5: Table, video and a large image'],
  ['two', 'QA J6: Dressing <simply> & "well"'],
  ['one', 'QA J7: The oldest article'],
].map(([slug, title], index) => ({ name: 'J' + (index + 1), path: `${BLOG}/qa-article-${slug}`, title }));
const nameOf = (href) => POSTS.find((post) => post.path === (href || '').split('?')[0])?.name || href;
const dates = (process.env.QA_DATES || '').split(',').filter(Boolean).map((date) => Date.parse(date) / 1000);

let failed = 0;
const check = (id, ok, detail) => { if (!ok) failed += 1; console.log(`${ok ? 'PASS' : 'FAIL'} ${id} ${typeof detail === 'string' ? detail : JSON.stringify(detail ?? '')}`); };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

async function rawPage(session, path) {
  const response = await safeRequest(session.context.request, 'get', STORE + path, { maxRedirects: 0 });
  const html = await response.text();
  if (response.status() !== 200) throw new Error(`STOP ${path} returned ${response.status()}`);
  check('text', !/Liquid (syntax )?error|translation missing/i.test(html), path);
  return html;
}

const readBlog = (session, html) => session.page.evaluate((source) => {
  const doc = new DOMParser().parseFromString(source, 'text/html');
  const root = doc.querySelector('main') || doc;
  const card = (node) => {
    const link = node.querySelector('.sn-article-card__link');
    const image = node.querySelector('img');
    return {
      hidden: node.hidden === true, at: node.dataset.publishedAt, href: link?.getAttribute('href'), title: link?.textContent,
      links: node.querySelectorAll('a').length, excerpt: node.querySelector('.sn-article-card__excerpt')?.textContent ?? null,
      time: node.querySelectorAll('time').length, pictureBoxes: node.querySelectorAll('img, picture, [class*="media"]').length,
      image: image && { loading: image.getAttribute('loading'), priority: image.getAttribute('fetchpriority'), width: image.getAttribute('width'), height: image.getAttribute('height') },
    };
  };
  const ids = [...doc.querySelectorAll('[id]')].map((node) => node.id);
  return {
    main: Boolean(doc.querySelector('main')), h1: [...root.querySelectorAll('h1')].map((node) => node.textContent),
    featured: [...root.querySelectorAll('.s-main-blog__featured')].map(card), items: [...root.querySelectorAll('.s-main-blog__item')].map(card),
    buttons: [...root.querySelectorAll('[data-blog-filter-button]')].map((node) => node.dataset.blogFilterButton + ':' + node.getAttribute('aria-pressed')),
    filters: root.querySelectorAll('blog-filter').length, filterScripts: doc.querySelectorAll('script[src*="blog-filter.js"]').length,
    pages: root.querySelector('blog-filter')?.dataset.pages, pageLinks: [...root.querySelectorAll('a[href*="page="]')].map((node) => node.getAttribute('href')),
    high: [...root.querySelectorAll('[fetchpriority="high"]')].map((node) => node.className + ' ' + node.getAttribute('loading')),
    duplicates: [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))],
    section: root.querySelector('.s-main-blog')?.closest('.shopify-section')?.id.replace('shopify-section-', ''),
  };
}, html);

async function article(session) {
  const order = { J1: [null, 'J2'], J2: ['J1', 'J3'], J4: ['J3', 'J5'], J5: ['J4', 'J6'], J6: ['J5', 'J7'], J7: ['J6', null] };
  for (const post of POSTS.filter((entry) => order[entry.name])) {
    const response = await safeGoto(session.page, STORE + post.path, { waitUntil: 'load' });
    if (response.status() !== 200) throw new Error(`STOP ${post.path} returned ${response.status()}`);
    const seen = await session.page.evaluate(() => {
      const href = (selector) => [...document.querySelectorAll(selector)].map((node) => node.getAttribute('href'));
      return {
        previous: href('main .s-main-article__nav-link--previous'), next: href('main .s-main-article__nav-link--next'), grid: href('main .s-main-article__nav-link--blog'),
        ld: [...document.querySelectorAll('main script[type="application/ld+json"]')].map((node) => node.textContent),
        time: document.querySelector('main .s-main-article__date time')?.getAttribute('datetime'), h1: document.querySelector('main h1')?.textContent,
        canonical: document.querySelector('link[rel="canonical"]')?.href, text: /Liquid error|translation missing/i.test(document.documentElement.outerHTML),
      };
    });
    check('text', !seen.text, post.name);
    const want = order[post.name];
    check('T01b-N2', same([seen.previous.map(nameOf), seen.next.map(nameOf)], want.map((name) => (name ? [name] : []))) && same(seen.grid, [BLOG]),
      `${post.name} prev=${seen.previous.map(nameOf)} next=${seen.next.map(nameOf)} grid=${seen.grid}`);
    if (post.name === 'J7') continue;
    let data = null;
    try { data = JSON.parse(seen.ld[0]); } catch (error) { check('T01b-N3', false, `${post.name} parse: ${error.message}`); continue; }
    const zone = /(Z|[+-]\d\d:?\d\d)$/;
    const urls = [data.image, data.publisher?.logo?.url].filter(Boolean);
    const opened = [];
    for (const url of urls) {
      const picture = /^https:\/\/[^/]/.test(url) ? await session.context.request.get(url) : null;
      opened.push([(url.match(/https:\/\//g) || []).length, picture?.status(), picture?.headers()['content-type']]);
    }
    const facts = {
      count: seen.ld.length === 1, type: data['@type'] === 'Article', headline: data.headline === post.title && seen.h1 === post.title,
      published: Date.parse(data.datePublished) === Date.parse(seen.time) && zone.test(data.datePublished),
      modified: Date.parse(data.dateModified) >= Date.parse(data.datePublished) && zone.test(data.dateModified),
      image: post.name === 'J2' ? !('image' in data) : Boolean(data.image), opened: opened.every(([count, status]) => count === 1 && status === 200),
      page: data.mainEntityOfPage?.['@id'] === seen.canonical, noDescription: !('description' in data), author: Boolean(data.author?.name), publisher: Boolean(data.publisher?.name),
    };
    check('T01b-N3', Object.values(facts).every(Boolean), { post: post.name, bad: Object.keys(facts).filter((key) => !facts[key]), datePublished: data.datePublished, time: seen.time, dateModified: data.dateModified, id: data.mainEntityOfPage?.['@id'], canonical: seen.canonical, logo: Boolean(data.publisher?.logo), opened });
  }
}

async function blog(session) {
  const read = async (path) => readBlog(session, await rawPage(session, path));
  const one = await read(BLOG);
  const two = await read(`${BLOG}?page=2`);
  const all = [...one.items, ...two.items];
  check('T01a-N1', same(one.h1, ['QA Journal']) && same(two.h1, ['QA Journal']), { h1: one.h1, main: one.main });
  for (const post of POSTS) {
    const found = all.filter((item) => nameOf(item.href) === post.name);
    const [item] = found;
    check('T01a-N1', found.length === 1 && item.title === post.title && item.links === 1 && Boolean(item.excerpt) && Boolean(item.image) === (post.name !== 'J2'),
      `${post.name} count=${found.length} title=${item?.title === post.title} image=${Boolean(item?.image)} excerpt="${item?.excerpt?.slice(0, 60)}"`);
  }
  const item = (name) => all.find((entry) => nameOf(entry.href) === name);
  check('T01a-N2 pages', one.pages === '2' && one.items.length === 6 && two.items.length === 1, { pages: one.pages, li: [one.items.length, two.items.length], links: one.pageLinks });
  check('T01a-N2 J2', item('J2').pictureBoxes === 0, 'picture boxes=' + item('J2').pictureBoxes);
  const words = item('J3').excerpt.trim().split(/\s+/).length;
  check('T01a-N2 J3', words <= 30, `words=${words} "${item('J3').excerpt}"`);
  check('T01a-N3 page 1', same(one.featured.map((entry) => nameOf(entry.href)), ['J1']) && item('J1').hidden && one.items.filter((entry) => entry.hidden).length === 1, { featured: one.featured.map((entry) => nameOf(entry.href)), hidden: one.items.filter((entry) => entry.hidden).map((entry) => nameOf(entry.href)) });
  check('T01a-N3 page 2', two.featured.length === 0 && two.items.every((entry) => !entry.hidden), { featured: two.featured.length });
  check('T01a-P1 html p1', one.high.length === 1 && one.featured[0].image.priority === 'high' && one.featured[0].image.loading === 'eager', { high: one.high, featured: one.featured[0].image, grid: one.items.map((entry) => [nameOf(entry.href), entry.hidden ? 'hidden' : 'shown', entry.image]) });
  check('T01a-P1 html p2', two.high.length === 1 && two.items[0].image.priority === 'high' && two.items[0].image.loading === 'eager', { high: two.high, first: two.items[0].image });
  const newest = ['newest:false', 'oldest:false'];
  check('T03a-N1', same(one.buttons, newest) && same(two.buttons, newest), { p1: one.buttons, p2: two.buttons, filters: [one.filters, two.filters], scripts: [one.filterScripts, two.filterScripts] });
  const listed = (views) => views.flatMap((view) => view.items.map((entry) => nameOf(entry.href)));
  const names = POSTS.map((post) => post.name);
  const dated = (items) => items.every((entry) => /^\d+$/.test(entry.at) && (!dates.length || Number(entry.at) === dates[names.indexOf(nameOf(entry.href))]));
  check('T03a-N4', same(listed([one, two]), names) && dated(all), { order: listed([one, two]), at: all.map((entry) => entry.at), comparedWithAdmin: dates.length });

  const tagged = await read(`${BLOG}/tagged/one`);
  check('T01a-N3 tagged', tagged.featured.length === 0, { featured: tagged.featured.length, items: listed([tagged]), high: tagged.high });
  check('T03a-N3 tagged', !tagged.buttons.length && !tagged.filters && !tagged.filterScripts, { buttons: tagged.buttons.length, filters: tagged.filters, scripts: tagged.filterScripts });
  const taggedAll = await read(`${BLOG}/tagged/qa-test`);
  console.log('INFO tagged/qa-test', JSON.stringify({ featured: taggedAll.featured.length, buttons: taggedAll.buttons, items: listed([taggedAll]) }));
  const n365 = await read(`${BLOG}?view=qa-n365`);
  check('T03a-N3 n365', same(n365.buttons, newest), n365.buttons);
  const n5 = await read(`${BLOG}?view=qa-n5`);
  console.log('INFO qa-n5 (J1 is 2 days old, so buttons are expected)', JSON.stringify(n5.buttons));
  const double = await read(`${BLOG}?view=qa-two`);
  check('T01a-N2 qa-two', double.duplicates.length === 0 && double.filters === 2, { duplicates: double.duplicates, sections: double.filters, high: double.high });
  const plain = await read(`${BLOG}?view=qa-nofeat`);
  check('T01a-N3 no featured', plain.featured.length === 0 && plain.items[0].hidden === false && nameOf(plain.items[0].href) === 'J1', { featured: plain.featured.length, items: plain.items.map((entry) => nameOf(entry.href) + (entry.hidden ? ' hidden' : '')) });
  check('T01a-P1 html no featured', plain.high.length === 1 && plain.items[0].image.priority === 'high' && plain.items[0].image.loading === 'eager' && plain.items.slice(3).every((entry) => entry.image.loading === 'lazy'), plain.items.map((entry) => [nameOf(entry.href), entry.image?.loading, entry.image?.priority]));
  const chosen = await read(`${BLOG}?view=qa-j4`);
  check('T01a-N3 J4 chosen', same(chosen.featured.map((entry) => nameOf(entry.href)), ['J4']) && same(chosen.items.filter((entry) => entry.hidden).map((entry) => nameOf(entry.href)), ['J4']) && nameOf(chosen.items[0].href) === 'J1', { featured: chosen.featured.map((entry) => nameOf(entry.href)), items: chosen.items.map((entry) => nameOf(entry.href) + (entry.hidden ? ' hidden' : '')), high: chosen.high });
  const undated = [await read(`${BLOG}?view=qa-nodate`), await read(`${BLOG}?view=qa-nodate&page=2`)];
  const undatedItems = undated.flatMap((view) => view.items);
  check('T03a-N4 no date', undatedItems.every((entry) => entry.time === 0) && same(listed(undated), names) && dated(undatedItems) && same(undatedItems.map((entry) => entry.at), all.map((entry) => entry.at)), { time: undatedItems.map((entry) => entry.time), li: undatedItems.length });

  for (const page of [2, 3]) {
    const html = await rawPage(session, `${BLOG}?page=${page}&section_id=${one.section}`);
    const facts = await session.page.evaluate((source) => {
      const doc = new DOMParser().parseFromString(source, 'text/html');
      const filter = doc.querySelector('blog-filter');
      return { server: doc.querySelectorAll('[data-blog-filter-server]').length, li: doc.querySelectorAll('.s-main-blog__item').length, filter: filter && { ...filter.dataset }, empty: doc.querySelector('.s-main-blog__empty:not([hidden])')?.textContent ?? null, grids: doc.querySelectorAll('.s-main-blog__grid').length };
    }, html);
    console.log(`INFO SRA page=${page} section_id=${one.section}`, JSON.stringify(facts), 'bytes', html.length);
    if (page === 3) console.log(html.replace(/<style[\s\S]*?<\/style>/g, '').slice(0, 3000));
  }
}

async function images() {
  for (const [width, density] of [[375, 2], [375, 3], [1440, 1]]) {
    const session = await openPreview({ path: BLOG, viewport: { width, height: 900 }, contextOptions: { deviceScaleFactor: density } });
    for (const path of [null, `${BLOG}?page=2`]) {
      if (path) await safeGoto(session.page, STORE + path, { waitUntil: 'load' });
      const rows = await session.page.evaluate(async () => {
        const rows = [];
        for (const image of document.querySelectorAll('main img')) {
          if (!image.checkVisibility()) { rows.push({ where: 'not shown', loading: image.loading, complete: image.complete && image.naturalWidth > 0, sized: image.hasAttribute('width') && image.hasAttribute('height') }); continue; }
          image.scrollIntoView({ block: 'center' });
          image.loading = 'eager';
          await image.decode();
          const file = new Image();
          file.src = image.currentSrc;
          await file.decode();
          const box = image.getBoundingClientRect();
          const need = Math.max(box.width, (box.height * file.naturalWidth) / file.naturalHeight) * devicePixelRatio;
          rows.push({ where: image.closest('.s-main-blog__featured') ? 'featured' : 'grid', box: `${Math.round(box.width)}x${Math.round(box.height)}`, asked: new URL(image.currentSrc).searchParams.get('width'), file: `${file.naturalWidth}x${file.naturalHeight}`, ratio: Number((file.naturalWidth / need).toFixed(2)), sized: image.hasAttribute('width') && image.hasAttribute('height') });
        }
        return rows;
      });
      check(`T01a-P1 pixels ${width}@${density} ${path ? 'p2' : 'p1'}`, rows.length > 0 && rows.every((row) => row.sized && (row.where === 'not shown' || (row.ratio >= 1 && row.ratio <= 1.5))), rows);
    }
    await session.browser.close();
  }
}

async function noScript() {
  for (const browserName of ['chromium', 'firefox']) {
    // Firefox with scripts off hangs in Playwright before any page opens (2026-12-27): only the blocked file is checked there.
    if (browserName === 'chromium') {
    const off = await openPreview({ path: BLOG, browserName, viewport: { width: 1440, height: 900 }, contextOptions: { javaScriptEnabled: false }, noPopup: false });
    const shown = off.page.locator('[data-blog-filter-button]:visible');
    const buttons = await off.page.locator('[data-blog-filter-button]').count();
    const more = await off.page.locator('.s-main-blog__filter-more:visible').count();
    const link = off.page.locator('main a[href*="page=2"]:visible').first();
    const visible = await shown.count();
    await Promise.all([off.page.waitForURL(/page=2/), link.click()]);
    const second = await off.page.locator('.s-main-blog__item:visible').count();
    check(`T03a-N5 no script ${browserName}`, buttons === 2 && visible === 0 && more === 0 && second === 1, { printed: buttons, visible, more, page2: second, url: off.page.url() });
    await off.browser.close();
    }

    const blocked = await openPreview({ path: '/blogs/qa-journal/qa-article-one', browserName, viewport: { width: 1440, height: 900 } });
    let aborted = 0;
    await blocked.context.route(/blog-filter\.js/, (route) => { aborted += 1; return route.abort(); });
    await safeGoto(blocked.page, STORE + BLOG, { waitUntil: 'load' });
    await settle(blocked.page, 'main');
    const facts = await blocked.page.evaluate(() => [...document.querySelectorAll('[data-blog-filter-button]')].map((button) => { button.focus(); return { visibility: getComputedStyle(button).visibility, focused: document.activeElement === button }; }));
    const tabbed = [];
    for (let step = 0; step < 60; step += 1) { await blocked.page.keyboard.press('Tab'); tabbed.push(await blocked.page.evaluate(() => document.activeElement?.hasAttribute('data-blog-filter-button') || false)); }
    check(`T03a-N5 blocked ${browserName}`, aborted > 0 && facts.length === 2 && facts.every((fact) => fact.visibility === 'hidden' && !fact.focused) && !tabbed.includes(true), { aborted, facts, tabStops: tabbed.length, onButton: tabbed.filter(Boolean).length });
    await blocked.browser.close();
  }
}

(async () => {
  const mode = process.argv[2];
  if (mode === 'images') await images();
  else if (mode === 'nojs') await noScript();
  else if (mode === 'article' || mode === 'blog') {
    const session = await openPreview({ path: '/blogs/qa-journal/qa-article-one', viewport: { width: 1440, height: 900 } });
    const messages = [];
    session.page.on('console', (message) => { if (['error', 'warning'].includes(message.type())) messages.push(`${message.type()} ${message.text().slice(0, 250)} @ ${message.location().url}`); });
    session.page.on('pageerror', (error) => messages.push('pageerror ' + error.message));
    session.page.on('response', (response) => { if (response.status() >= 400) messages.push(`${response.status()} ${response.url().slice(0, 200)}`); });
    if (mode === 'article') await article(session);
    else {
      await blog(session);
      for (const path of [BLOG, `${BLOG}?page=2`, `${BLOG}/tagged/one`]) { await safeGoto(session.page, STORE + path, { waitUntil: 'load' }); await settle(session.page, 'main'); }
    }
    console.log('CONSOLE', messages.length, JSON.stringify([...new Set(messages)], null, 1));
    await session.browser.close();
  } else { console.error('Usage: node qa/blog-article-server.cjs article|blog|images|nojs'); process.exit(2); }
  console.log(failed ? `FAIL=${failed}` : 'FAIL=0');
  process.exitCode = failed ? 1 : 0;
})().catch((error) => { console.error('ERROR', error.message); process.exit(2); });
