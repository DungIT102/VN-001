/* blog-filter (ES module): Newest and Oldest show only the posts published after, or before, data-cutoff.
   Shopify lists a blog newest first, so new posts are read from page 1 on and old ones from the last page back, until the
   first post of the other kind. Pages come from the Section Rendering API and are kept; cards are copies of server markup.
   The filter in use is kept in history.state, so that Back shows it again; the URL never changes. */

const PAGE_SIZE = 6; // same as the paginate tag of the section
const MAX_REQUESTS = 2; // pages with posts per click; pages past the end are not counted
const FETCH_TIMEOUT_MS = 10000; // covers every request of one click
const ANNOUNCE_DELAY_MS = 100; // between emptying the live region and filling it, so the same sentence is read again
const REQUIRED = ['error', 'status', 'results', 'server', 'list', 'empty', 'pagination', 'more'];
const STATE_KEY = 'blogFilter';
const HOLD = '--stf-local-s-main-blog-results-hold'; // min-height of the results, read by the CSS of main-blog

const pageKey = (url) => url.split('#')[0];

// true for a click or submit the browser answers by loading another document in this window
const leavesPage = (event) => {
  if (event.defaultPrevented) return false;
  if (event.type === 'submit') return event.target.getAttribute('method') !== 'dialog' && !event.target.getAttribute('target');
  const link = event.target.closest?.('a[href]'); // the target of a scripted event may be the document
  const opensElsewhere = event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;
  if (!link || opensElsewhere || link.hasAttribute('download') || !['', '_self'].includes(link.target)) return false;
  const isJump = link.href.includes('#') && pageKey(link.href) === pageKey(location.href);
  return /^https?:$/.test(link.protocol) && !isJump;
};

const readPosts = (root) =>
  [...root.querySelectorAll('li[data-article-id]')].map((item) => ({
    id: item.dataset.articleId,
    publishedAt: Number(item.dataset.publishedAt),
    item,
  }));

// the server hides the copy of the featured post in its own list; in a filtered list that post is shown
const createCard = ({ item }) => {
  const card = document.importNode(item, true);
  card.hidden = false;
  return card;
};

const linkOf = (card) => card?.querySelector('a[href]');

class BlogFilter extends HTMLElement {
  connectedCallback() {
    this.parts = Object.fromEntries(REQUIRED.map((name) => [name, this.querySelector(`[data-blog-filter-${name}]`)]));
    if (REQUIRED.some((name) => !this.parts[name])) return;
    this.listeners = new AbortController();
    this.isLeaving = false;
    this.listen(this.listeners.signal);
    if (!this.view) this.start();
    // moved while an answer was awaited (theme editor): that request was cancelled, so it is sent again
    else if (this.job) this.run(this.job);
  }

  disconnectedCallback() {
    this.listeners?.abort();
    this.stop();
  }

  start() {
    this.view = { filter: null, shown: 0 }; // what is on screen
    this.job = null; // { filter, count, kind } being loaded; kind: 'filter', 'more' or 'restore'
    const page = Number(this.dataset.page);
    this.pages = new Map([[page, readPosts(this.parts.server)]]);
    if (performance.getEntriesByType('navigation')[0]?.type === 'back_forward') this.restore();
    else this.save();
  }

  listen(signal) {
    this.addEventListener('click', (event) => this.onClick(event), { signal });
    // Safari and Firefox reject requests as soon as a navigation starts, before "pagehide": the click or submit is the
    // only early sign. On window: whoever handles the event instead has called preventDefault() by then
    for (const type of ['click', 'submit']) {
      window.addEventListener(type, (event) => (this.isLeaving ||= leavesPage(event)), { signal });
    }
    window.addEventListener('pagehide', () => this.abandon(), { signal });
    window.addEventListener('pageshow', (event) => {
      // left before the filter of the previous visit was back
      if (event.persisted && !this.view.filter) this.restore();
    }, { signal });
    window.addEventListener('resize', () => this.onResize(), { signal });
  }

  onClick(event) {
    const button = event.target.closest('[data-blog-filter-button]');
    if (button) return this.toggle(button.dataset.blogFilterButton);
    if (event.target.closest('[data-blog-filter-more]')) this.showMore();
  }

  toggle(name) {
    const pressed = this.job ? this.job.filter : this.view.filter;
    if (pressed === name) this.showAll();
    else this.run({ filter: name, count: PAGE_SIZE, kind: 'filter' });
  }

  showMore() {
    if (this.job?.kind === 'more') return;
    // Safari does not focus a clicked button; with focus here, draw() can tell whether the customer has moved on
    this.parts.more.focus({ preventScroll: true });
    this.run({ filter: this.view.filter, count: this.view.shown + PAGE_SIZE, kind: 'more' });
  }

  restore() {
    const { filter, shown } = history.state?.[STATE_KEY]?.[this.dataset.sectionId] ?? {};
    // Any script can write history.state: an unknown filter, or a count the blog cannot have, is read as no filter
    const isCount = Number.isInteger(shown) && shown >= 0 && shown <= this.dataset.pages * PAGE_SIZE;
    if (!['newest', 'oldest'].includes(filter) || !isCount) return;
    this.run({ filter, count: Math.max(shown, PAGE_SIZE), kind: 'restore' });
  }

  async run(job) {
    this.begin(job);
    const request = (this.request = new AbortController());
    const deadline = setTimeout(() => request.abort(), FETCH_TIMEOUT_MS);
    try {
      const result = await this.collect(job, request.signal);
      if (this.request !== request) return;
      this.draw(job, result);
      this.finish(); // last: until then an error in draw() belongs to this action
    } catch {
      // Nothing to say when a newer action owns the page or this one was abandoned. Any other failure, of a request or of
      // making the cards, leaves the posts on screen as they were, and fail() tells the customer
      if (this.request === request) this.fail(job);
    } finally {
      clearTimeout(deadline);
    }
  }

  begin(job) {
    this.stop();
    this.isLeaving = false;
    this.holdHeight(); // first: it reads the layout
    this.job = job;
    this.parts.error.textContent = '';
    this.parts.status.textContent = '';
    this.press(job.filter);
    this.setBusy(true);
  }

  // cancels the running request and a sentence not yet read
  stop() {
    this.request?.abort();
    this.request = null;
    clearTimeout(this.announceTimer);
  }

  finish() {
    this.request = this.job = null;
    this.setBusy(false);
  }

  // the page is being left: Back must not find it still waiting, nor a sentence of the previous visit
  abandon() {
    this.stop();
    this.finish();
    this.parts.error.textContent = '';
    this.parts.status.textContent = '';
    this.press(this.view.filter);
  }

  fail(job) {
    this.finish();
    this.press(this.view.filter);
    // Leaving: the browser cancelled the request, nothing went wrong. Restore: every post is on screen, as without a filter
    if (this.isLeaving) return;
    if (job.kind === 'restore') return this.save();
    this.parts.error.textContent = this.label('error');
    this.announce(this.label('error'));
  }

  // the first "count" posts of a filter, and whether more follow
  async collect({ filter, count, kind }, signal) {
    const isNewest = filter === 'newest';
    const cutoff = Number(this.dataset.cutoff);
    const total = Number(this.dataset.pages);
    let requestsLeft = kind === 'restore' ? Math.ceil(count / PAGE_SIZE) + 1 : MAX_REQUESTS;
    const found = new Map(); // by id: a post published meanwhile moves the others to the next page
    for (let step = 0; step < total; step += 1) {
      const page = isNewest ? step + 1 : total - step;
      if (!this.pages.has(page)) {
        // only when posts moved between pages; View more asks for the rest
        if (!requestsLeft) return { posts: [...found.values()], hasMore: true };
        const fetched = await this.fetchPage(page, signal);
        // A page past the end (the blog has lost posts since it was opened) is free: counting it could end a click with
        // nothing found, and "no post matches" would be untrue. The page count and the timeout still bound the loop
        if (fetched.length) requestsLeft -= 1;
        this.pages.set(page, fetched);
      }
      const posts = this.pages.get(page);
      for (const post of isNewest ? posts : [...posts].reverse()) {
        if (post.publishedAt >= cutoff !== isNewest) return { posts: [...found.values()], hasMore: false };
        if (found.size === count && !found.has(post.id)) return { posts: [...found.values()], hasMore: true };
        found.set(post.id, post);
      }
    }
    return { posts: [...found.values()], hasMore: false };
  }

  async fetchPage(page, signal) {
    const url = new URL(location.href);
    url.searchParams.set('page', page);
    url.searchParams.set('section_id', this.dataset.sectionId);
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const section = new DOMParser().parseFromString(await response.text(), 'text/html');
    const posts = readPosts(section);
    // no post but the list is there: an empty page. Without the list this is not the answer that was asked for
    if (!posts.length && !section.querySelector('[data-blog-filter-server]')) throw new Error('no post list in the section');
    return posts;
  }

  draw({ filter, kind }, { posts, hasMore }) {
    if (kind === 'more') this.appendCards(posts);
    else this.replaceCards(filter, posts);
    this.parts.more.hidden = !hasMore;
    this.view = { filter, shown: posts.length };
    this.save();
    if (kind === 'filter') this.announce(posts.length ? this.label(filter) : this.parts.empty.textContent);
  }

  appendCards(posts) {
    const { list, more } = this.parts;
    const known = new Set([...list.children].map((card) => card.dataset.articleId));
    const cards = posts.filter(({ id }) => !known.has(id)).map(createCard);
    list.append(...cards);
    // before the button can be hidden, and not when the customer has moved on
    if (document.activeElement === more) linkOf(cards[0] ?? list.lastElementChild)?.focus();
  }

  replaceCards(filter, posts) {
    const { server, list, empty, pagination } = this.parts;
    const active = this.parts.results.contains(document.activeElement) ? document.activeElement : null;
    const activeId = active?.closest('[data-article-id]')?.dataset.articleId;
    list.replaceChildren(...posts.map(createCard));
    server.hidden = pagination.hidden = Boolean(filter);
    list.hidden = !posts.length;
    empty.hidden = !filter || posts.length > 0;
    if (!active) return;
    // what had focus is gone or hidden: the same post if it is listed, else the filter button
    const shownList = filter ? list : server;
    const same = activeId && linkOf(shownList.querySelector(`[data-article-id="${CSS.escape(activeId)}"]:not([hidden])`));
    (same || this.querySelector(`[data-blog-filter-button="${filter ?? 'newest'}"]`)).focus();
  }

  showAll() {
    this.stop();
    this.isLeaving = false;
    this.holdHeight();
    this.finish();
    this.parts.error.textContent = '';
    this.press(null);
    this.replaceCards(null, []);
    this.parts.more.hidden = true;
    this.view = { filter: null, shown: 0 };
    this.save();
    this.announce(this.label('all'));
  }

  press(filter) {
    this.querySelectorAll('[data-blog-filter-button]').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.blogFilterButton === filter));
    });
  }

  setBusy(isBusy) {
    const { results, more } = this.parts;
    if (isBusy) results.setAttribute('aria-busy', 'true');
    else results.removeAttribute('aria-busy');
    // not "disabled": the button would lose focus
    if (isBusy && this.job.kind === 'more') more.setAttribute('aria-disabled', 'true');
    else more.removeAttribute('aria-disabled');
  }

  // A shorter list must not pull the page up. Until the next action the results keep the height of the content shown now,
  // or more when the space an earlier hold left is what keeps the scroll position. A measured value, so CSS cannot know it
  holdHeight() {
    const { results } = this.parts;
    const page = document.scrollingElement;
    const box = results.getBoundingClientRect();
    const bottoms = [...results.children].filter((child) => !child.hidden).map((child) => child.getBoundingClientRect().bottom);
    const content = Math.max(box.top, ...bottoms) - box.top;
    const spare = page.scrollHeight - page.scrollTop - page.clientHeight;
    results.style.setProperty(HOLD, `${Math.ceil(Math.max(content, box.height - spare + 1))}px`);
    this.heldWidth = window.innerWidth;
  }

  // The height held for one width is wrong for another. A change of height alone (address bar of a phone) keeps it
  onResize() {
    if (window.innerWidth === this.heldWidth) return;
    this.parts.results.style.removeProperty(HOLD);
    if (this.job) this.holdHeight(); // the answer still to come may be shorter
  }

  label(name) {
    return this.parts.status.getAttribute(`data-label-${name}`);
  }

  announce(message) {
    const { status } = this.parts;
    clearTimeout(this.announceTimer);
    status.textContent = '';
    this.announceTimer = setTimeout(() => (status.textContent = message), ANNOUNCE_DELAY_MS);
  }

  // other keys of history.state, and other sections, are left alone
  save() {
    const { [STATE_KEY]: saved, ...state } = history.state ?? {};
    const { [this.dataset.sectionId]: own, ...filters } = saved ?? {};
    if (!own && !this.view.filter) return;
    if (this.view.filter) filters[this.dataset.sectionId] = this.view;
    if (Object.keys(filters).length) state[STATE_KEY] = filters;
    try {
      history.replaceState(state, '');
    } catch {
      // Safe to ignore: browsers refuse too many calls in a short time. The posts on screen are right; Back shows the
      // filter saved last, or every post
    }
  }
}

if (!customElements.get('blog-filter')) customElements.define('blog-filter', BlogFilter);
