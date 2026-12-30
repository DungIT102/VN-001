/* blog-visibility.cjs - PRD-32 T03a-N1, N2, N3 and T01a-N2, N3: the blog page while some test posts are hidden.
 * Hides posts of the test blog (qa-blog.mjs), reads the server HTML, then ALWAYS shows them again and resets the dates.
 * From tools/, within 11 hours of "qa-blog.mjs dates":  node qa/blog-visibility.cjs      (QA_BASE, default http://127.0.0.1:9239)
 * Needs templates/blog.qa-n5, qa-n365, qa-nofeat. Exit 0 = all PASS, 1 = a FAIL, 2 = could not measure or not restored. */
const { spawnSync } = require('child_process');
const path = require('path');
const BASE = process.env.QA_BASE || 'http://127.0.0.1:9239';
const BLOG = '/blogs/qa-journal';
const ALL = ['seven', 'six', 'five', 'four', 'three', 'two', 'one']; // J1 (newest) ... J7
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let failed = 0;
const check = (name, ok, data) => {
  if (!ok) failed += 1;
  console.log(ok ? 'PASS' : 'FAIL', name, JSON.stringify(data));
};

const posts = (...args) => {
  const result = spawnSync(process.execPath, [path.join(__dirname, 'qa-blog.mjs'), ...args], { encoding: 'utf8', cwd: path.join(__dirname, '..') });
  if (result.status !== 0) throw new Error('qa-blog ' + args.join(' ') + ': ' + (result.stderr || result.stdout).slice(-400));
  return result.stdout.trim();
};

// the dev server drops a connection now and then: ask again, and print it so that it is never hidden
const getPage = async (url) => {
  for (let i = 1; ; i += 1) {
    try {
      const response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(60000) });
      return { status: response.status, page: await response.text() };
    } catch (error) {
      console.log('RETRY', i, url.replace(BASE, ''), error.cause?.code || error.message);
      if (i === 4) throw error;
      await wait(3000);
    }
  }
};

const count = (html, pattern) => (html.match(pattern) || []).length;
const read = async (query = '') => {
  const { status, page } = await getPage(BASE + BLOG + query);
  if (status !== 200) throw new Error('HTTP ' + status + ' ' + query);
  const main = page.slice(page.indexOf('<main'), page.indexOf('</main>'));
  const featured = main.match(/<div class="s-main-blog__featured">[\s\S]*?qa-article-(\w+)/);
  const items = [...main.matchAll(/<li\b[^>]*data-article-id[^>]*>[\s\S]*?<\/li>/g)].map(([item]) => ({
    slug: item.match(/qa-article-(\w+)/)?.[1],
    isHidden: /^<li\b[^>]*\shidden[\s>=]/.test(item),
  }));
  return {
    featured: featured ? featured[1] : null,
    shown: items.filter((item) => !item.isHidden).map((item) => item.slug),
    buttons: count(main, /data-blog-filter-button=/g),
    pressed: count(main, /aria-pressed="true"/g),
    element: count(main, /<blog-filter/g),
    script: count(main, /blog-filter\.js/g),
    pagination: count(main, /<nav\b/g),
    emptyText: count(main, /There are no posts here yet\./g),
  };
};

// the storefront may answer with the old list for a while after a change
const readWhen = async (query, isReady) => {
  let state;
  for (let i = 0; i < 20; i += 1) {
    state = await read(query);
    if (isReady(state)) return state;
    await wait(3000);
  }
  return state; // the check below reports it
};
const newestIs = (slug) => (state) => (state.featured || state.shown[0] || null) === slug;
const noFilter = (state) => !state.buttons && !state.element && !state.script;
const hasFilter = (state) => state.buttons === 2 && !state.pressed && state.element === 1 && state.script === 1;

(async () => {
  const full = await read();
  check('T03a-N1 7 posts, page 1', hasFilter(full) && full.featured === 'seven' && !full.shown.includes('seven'), full);
  const second = await read('?page=2');
  check('T03a-N1 7 posts, page 2; T01a-N3 no featured post', hasFilter(second) && !second.featured, second);
  const tagged = await read('/tagged/one');
  check('T03a-N3 /tagged/one', noFilter(tagged) && !tagged.featured, tagged);
  const year = await read('?view=qa-n365');
  check('T03a-N3 N = 365', hasFilter(year), year);
  const plain = await read('?view=qa-nofeat');
  check('T01a-N3 show_featured off: J1 in the grid', !plain.featured && plain.shown[0] === 'seven', plain);

  try {
    posts('hide', 'seven');
    const five = await readWhen('?view=qa-n5', newestIs('six'));
    check('T03a-N1 N = 5, J1 hidden', newestIs('six')(five) && noFilter(five), five);
    posts('hide', 'six,five');
    const inside = await readWhen('', newestIs('four'));
    check('T03a-N2 J1-J3 hidden, newest 29.5 days', newestIs('four')(inside) && hasFilter(inside), inside);
    posts('hide', 'four');
    const outside = await readWhen('', newestIs('three'));
    check('T03a-N2 J1-J4 hidden, newest 30.5 days', newestIs('three')(outside) && noFilter(outside), outside);
    posts('hide', 'three,two');
    const single = await readWhen('', newestIs('one'));
    check('T03a-N3, T01a-N2 one post', single.featured === 'one' && !single.shown.length && noFilter(single) && !single.emptyText && !single.pagination, single);
    posts('hide', 'one');
    const none = await readWhen('', newestIs(null));
    check('T01a-N2 no post', newestIs(null)(none) && noFilter(none) && none.emptyText === 1 && !none.pagination, none);
  } finally {
    console.log(posts('show', ALL.join(',')));
    console.log(posts('dates'));
    console.log(posts('plan'));
  }
  const back = await readWhen('', newestIs('seven'));
  check('restored', JSON.stringify(back) === JSON.stringify(full), back);
  process.exit(failed ? 1 : 0);
})().catch((error) => { console.error(error.message); process.exit(2); });
