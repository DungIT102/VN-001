/* collection-tabs: upgrades the collection links of the collection tabs section into ARIA tabs (tab behaviour: product-tabs.js)
   and fills each panel on demand with the collection-tab-cards section of its collection. Until it upgrades, and when
   product-tabs.js cannot load, the tabs stay plain links. Once the section is near (whenNear), and again after every
   change of tab, the cards of one tab not yet loaded are fetched ahead: the one after the selected one (nothing when
   those are already asked for), else, with no such one, the first tab neither loaded nor asked for.
   State: data-upgraded on the root, data-busy on the loading tab, aria-busy on the panel box, data-state on a panel
   ('ready' | 'empty' | 'error'; none = not loaded). */
const CARDS_SECTION = 'collection-tab-cards';
const ID_PLACEHOLDER = 'tab-cards-scope';
const NAME_PLACEHOLDER = 'tab-row-name';
const HOLD_PROPERTY = '--stf-local-s-collection-tabs-hold';
const SLOW_MS = 500; // a faster answer is not announced
const INTENT_MS = 100; // a mouse only passing over a tab requests nothing

// Shared by every instance on purpose: the storefront limits the visitor, not one section.
let isThrottled = false;

/* Resolves with the card <li> elements of the tab's collection, or null when the answer is an HTTP error or not the section. */
async function fetchCards(tab, { limit, sizes, signal }) {
  const url = new URL(tab.href);
  url.searchParams.set('section_id', CARDS_SECTION);
  const response = await fetch(url, { signal });
  if (response.status === 429) isThrottled = true;
  // Read whatever the status: a body left unread holds its connection open, and the page never goes idle.
  const body = await response.text();
  if (!response.ok) return null;
  // Replaced before parsing: ids, names and label targets of the cards must be unique per tab on the page.
  const html = body.replaceAll(ID_PLACEHOLDER, () => tab.id);
  const list = new DOMParser().parseFromString(html, 'text/html').querySelector('[data-collection-tab-cards]');
  if (!list) return null;
  const cards = [...list.children].slice(0, limit);
  cards.forEach((card) => setSizes(card, sizes));
  return cards;
}

// The card section cannot know the columns of this section: set the sizes before the images load, hover ones included.
function setSizes(root, sizes) {
  root.querySelectorAll('img').forEach((image) => (image.sizes = sizes));
  root.querySelectorAll('template').forEach((template) => setSizes(template.content, sizes));
}

/* A carousel row or a grid from the server's template, with the cards already in it: <scroll-row> gives up on an empty list. */
function buildRow(template, tab, cards) {
  const content = template.content.cloneNode(true);
  content.querySelectorAll('script').forEach((script) => script.remove());
  const row = content.querySelector('scroll-row');
  if (row) row.id = `${tab.id}-row`;
  const name = tab.textContent.trim();
  content.querySelectorAll('[aria-label]').forEach((element) => {
    element.setAttribute('aria-label', element.getAttribute('aria-label').replace(NAME_PLACEHOLDER, () => name));
  });
  content.querySelector('[data-row-list]').replaceChildren(...cards);
  return content;
}

function buildMessage(template, tab, text) {
  const content = template.content.cloneNode(true);
  content.querySelector('[data-collection-tabs-message-text]').textContent = text;
  const link = content.querySelector('[data-collection-tabs-message-link]');
  link.href = tab.getAttribute('href');
  link.textContent = tab.dataset.viewAll;
  return content;
}

// Scrolls the tab row only (scrollIntoView would move the page too), for a tab that gets focus without being selected anew.
function revealTab(list, tab) {
  const row = list.getBoundingClientRect();
  const own = tab.getBoundingClientRect();
  const inset = parseFloat(getComputedStyle(list).paddingLeft);
  if (own.left < row.left + inset) list.scrollBy({ left: own.left - row.left - inset });
  else if (own.right > row.right - inset) list.scrollBy({ left: own.right - row.right + inset });
}

/* Calls run() once: after "load" and the first scroll, when the element is one screen away or nearer. Never with
   data saver. The signal takes every listener and the observer away. The same gate is in video-player.js and
   shoppable-gallery.js; only shoppable-gallery.js leaves data saver to run(). */
function whenNear(element, signal, run) {
  if (navigator.connection?.saveData) return;
  const gate = new AbortController();
  const options = { passive: true, signal: gate.signal };
  let observer = null;
  let margin = 0;
  let hasScrolled = false;
  const stop = () => {
    observer?.disconnect();
    gate.abort();
  };
  // In px of the screen height ("%" would follow the width), so a new height needs a new observer.
  const watch = () => {
    if (margin === innerHeight) return;
    margin = innerHeight;
    observer?.disconnect();
    observer = new IntersectionObserver((entries) => {
      if (!entries.at(-1).isIntersecting) return;
      stop();
      run();
    }, { rootMargin: `${margin}px 0px` });
    observer.observe(element);
  };
  const arm = () => {
    if (document.readyState === 'complete' && (hasScrolled || scrollY > 0)) watch();
  };
  window.addEventListener('load', arm, options);
  window.addEventListener('scroll', () => {
    hasScrolled = true;
    arm();
  }, options);
  window.addEventListener('resize', () => observer && watch(), options);
  signal.addEventListener('abort', stop, { signal: gate.signal });
  arm();
}

const tabOf = (event) => event.target.closest?.('[data-collection-tab]');
const hasModifier = (event) => event.button > 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;

class CollectionTabs extends HTMLElement {
  fetched = new Map(); // tab -> request made ahead of its press

  connectedCallback() {
    this.list = this.querySelector('[data-collection-tabs-list]');
    this.panels = this.querySelector('[data-collection-tabs-panels]');
    this.status = this.querySelector('[data-collection-tabs-status]');
    this.controller = new AbortController();
    const { signal } = this.controller;
    // Before the upgrade: the theme editor may select a tab block while product-tabs.js is still loading.
    this.addEventListener('shopify:block:select', (event) => this.selectBlock(tabOf(event)), { signal });
    this.upgrade(signal);
  }

  disconnectedCallback() {
    this.controller.abort();
    this.observer?.disconnect();
    this.cancelAll();
  }

  async upgrade(signal) {
    // Safe to ignore: without product-tabs.js nothing is changed, every tab stays a link to its collection.
    const tabsModule = await import(new URL(this.dataset.tabsSrc, location.href)).catch(() => null);
    const tabs = [...this.querySelectorAll('[data-collection-tab]')];
    if (!tabsModule || signal.aborted || !tabs.length) return;
    this.prepareTabs(tabs);
    tabsModule.connectTabs(this.list, { signal });
    this.listen(signal); // after connectTabs: if a step above throws, no click is cancelled and the tabs still work as links
    this.holdUntilResize();
    this.toggleAttribute('data-upgraded', true);
    this.recover(); // moved while loading: the selected tab still has no cards
    this.requestedTab?.click();
    this.requestedTab = null;
    if (this.isNear) this.prefetchNext();
    else whenNear(this, signal, () => {
      this.isNear = true;
      this.prefetchNext();
    });
  }

  // One tab ahead. A request already on its way is waited for, not dropped; one that was dropped ends this attempt,
  // and so does one started meanwhile (by a change of tab made during the same wait, or by the mouse).
  async prefetchNext() {
    const { ahead } = this;
    await ahead?.result;
    if (ahead?.controller.signal.aborted || this.controller.signal.aborted || this.pending || this.ahead) return;
    const tabs = [...this.querySelectorAll('[data-collection-tab]')];
    const selected = this.selectedTab();
    const isUnloaded = (tab) => tab && tab !== selected && !this.panelOf(tab).dataset.state;
    const after = tabs[tabs.indexOf(selected) + 1];
    const next = isUnloaded(after) ? after : tabs.find((tab) => isUnloaded(tab) && !this.fetched.has(tab));
    if (next) this.prefetch(next);
  }

  // Runs again when the element is moved: panels made earlier are kept, with their cards.
  prepareTabs(tabs) {
    const first = this.querySelector('[data-collection-tabs-panel]');
    const selected = tabs.find((tab) => tab.getAttribute('aria-selected') === 'true') ?? tabs[0];
    this.list.setAttribute('role', 'tablist');
    this.list.tabIndex = -1; // Firefox would give the scrolling box its own Tab stop
    tabs.forEach((tab, index) => {
      if (!tab.hasAttribute('aria-controls')) this.addPanel(tab, index ? first.cloneNode(false) : first);
      tab.setAttribute('role', 'tab');
      tab.removeAttribute('aria-current');
      tab.setAttribute('aria-selected', String(tab === selected));
      tab.tabIndex = tab === selected ? 0 : -1;
    });
    this.shownPanel = this.panels.querySelector('[data-collection-tabs-panel]:not([hidden])');
  }

  // The first tab takes the panel printed by the server; the others get an empty one after it.
  addPanel(tab, panel) {
    panel.id = `${tab.id}-panel`;
    tab.setAttribute('aria-controls', panel.id);
    if (panel.parentElement) {
      panel.dataset.state = panel.querySelector('[data-row-list]') ? 'ready' : 'empty';
      return;
    }
    panel.hidden = true;
    panel.removeAttribute('data-state');
    this.panels.append(panel);
  }

  listen(signal) {
    // Capture: a modified click must reach the browser only (new tab or window), never the tab behaviour.
    this.addEventListener('click', (event) => {
      if (!tabOf(event)) return;
      if (hasModifier(event)) event.stopPropagation();
      else event.preventDefault();
    }, { capture: true, signal });
    this.list.addEventListener('keydown', (event) => this.pressSpace(event), { signal });
    this.list.addEventListener('product-tabs:select', () => this.onSelect(), { signal });
    this.list.addEventListener('focusin', (event) => {
      const tab = tabOf(event);
      // Next frame: after the browser's own focus scroll. Not for a mouse press, which would move the target.
      if (tab?.matches(':focus-visible')) requestAnimationFrame(() => revealTab(this.list, tab));
    }, { signal });
    this.list.addEventListener('pointerover', (event) => this.intend(event), { signal });
    this.list.addEventListener('pointerout', () => clearTimeout(this.intentTimer), { signal });
    // A page kept by the browser (back/forward cache) comes back with its DOM but without the running request.
    window.addEventListener('pagehide', () => this.cancelAll(), { signal });
    window.addEventListener('pageshow', (event) => {
      if (event.persisted) this.recover();
    }, { signal });
  }

  // Links answer Enter but not Space; a tab answers both.
  pressSpace(event) {
    const tab = tabOf(event);
    if (event.key !== ' ' || !tab || hasModifier(event)) return;
    event.preventDefault();
    if (!event.repeat) tab.click();
  }

  selectBlock(tab) {
    if (!tab) return;
    if (this.hasAttribute('data-upgraded')) tab.click();
    else this.requestedTab = tab;
  }

  selectedTab() {
    return this.list.querySelector('[aria-selected="true"]');
  }

  panelOf(tab) {
    return document.getElementById(tab.getAttribute('aria-controls'));
  }

  onSelect() {
    const tab = this.selectedTab();
    const panel = this.panelOf(tab);
    this.updateViewAll(tab);
    // product-tabs has shown the panel of the new tab: keep the old one on screen until there is something to show.
    if (panel !== this.shownPanel) {
      panel.hidden = true;
      this.shownPanel.hidden = false;
    }
    if (this.pending?.tab === tab) return;
    this.cancelPending();
    const { state } = panel.dataset;
    if (state === 'ready' || state === 'empty') this.show(tab);
    else this.load(tab);
  }

  updateViewAll(tab) {
    const link = this.querySelector('[data-collection-tabs-view-all]');
    if (!link) return;
    link.href = tab.getAttribute('href');
    link.textContent = tab.dataset.viewAll;
  }

  request(tab) {
    const controller = new AbortController();
    const options = { limit: Number(this.dataset.limit), sizes: this.dataset.cardSizes, signal: controller.signal };
    // null is a failure: shown as the error message of the panel, and silent for a request made on hover.
    return { tab, controller, result: fetchCards(tab, options).catch(() => null) };
  }

  // Request on hover intent, with a mouse only: keyboard focus selects the tab at once, so it needs none.
  intend(event) {
    const tab = tabOf(event);
    clearTimeout(this.intentTimer);
    if (event.pointerType !== 'mouse' || !tab) return;
    this.intentTimer = setTimeout(() => this.prefetch(tab), INTENT_MS);
  }

  // this.fetched keeps what was asked for ahead until its tab is shown; this.ahead is the one still on its way.
  prefetch(tab) {
    const isKnown = this.panelOf(tab).dataset.state || this.pending?.tab === tab || this.fetched.has(tab);
    if (isThrottled || isKnown) return;
    this.dropAhead();
    const job = this.request(tab);
    this.ahead = job;
    this.fetched.set(tab, job);
    // A failed one is forgotten, so that pressing the tab asks again.
    job.result.then((cards) => {
      if (this.ahead === job) this.ahead = null;
      if (!cards && this.fetched.get(tab) === job) this.fetched.delete(tab);
    });
  }

  dropAhead() {
    if (!this.ahead) return;
    this.ahead.controller.abort();
    this.fetched.delete(this.ahead.tab);
    this.ahead = null;
  }

  async load(tab) {
    const job = this.fetched.get(tab) ?? this.request(tab);
    this.fetched.delete(tab);
    if (this.ahead === job) this.ahead = null;
    this.pending = job;
    tab.toggleAttribute('data-busy', true);
    this.panels.setAttribute('aria-busy', 'true');
    this.say('');
    job.timer = setTimeout(() => {
      job.isSlow = true;
      this.say(this.dataset.textLoading);
    }, SLOW_MS);
    const cards = await job.result;
    if (this.pending !== job) return; // another tab was picked, or the page is going away
    this.endPending();
    if (cards?.length) this.showCards(job, cards);
    else this.showMessage(tab, cards ? 'empty' : 'error');
  }

  showCards({ tab, isSlow }, cards) {
    this.panelOf(tab).dataset.state = 'ready';
    this.show(tab, buildRow(this.querySelector('template[data-collection-tabs-row]'), tab, cards));
    this.say(isSlow ? this.dataset.textLoaded : '');
    // Inserted card and row markup brings no script; each file runs once, however often it is imported. On a failure
    // the cards stay usable: links and forms work, and the row scrolls without its arrows.
    const sources = [this.dataset.productCardSrc];
    if (this.dataset.layout === 'carousel') sources.push(this.dataset.scrollRowSrc);
    sources.forEach((src) => import(new URL(src, location.href)).catch(() => {}));
  }

  showMessage(tab, state) {
    const text = state === 'error' ? this.dataset.textError : this.dataset.textEmpty;
    this.panelOf(tab).dataset.state = state;
    this.show(tab, buildMessage(this.querySelector('template[data-collection-tabs-message]'), tab, text));
    this.say(text);
  }

  // The only place that changes what is on screen: reads the height first, then writes.
  show(tab, content) {
    const panel = this.panelOf(tab);
    // Back on the tab still on screen: nothing to change, but the tab left while it was loading has been dropped
    if (!content && panel === this.shownPanel) {
      if (this.isNear) this.prefetchNext();
      return;
    }
    const focused = document.activeElement;
    const isInside = this.contains(focused);
    // A carousel keeps the tallest height seen, so that the page below does not jump between tabs.
    const height = this.dataset.layout === 'carousel' ? this.panels.offsetHeight : 0;
    if (height) this.panels.style.setProperty(HOLD_PROPERTY, `${height}px`);
    if (content) panel.replaceChildren(content);
    this.shownPanel.hidden = this.shownPanel !== panel;
    panel.hidden = false;
    this.shownPanel = panel;
    this.keepFocus(isInside ? focused : null, tab);
    if (this.isNear) this.prefetchNext();
  }

  // Focus that was on something now gone or hidden goes to the selected tab, not to the top of the page.
  keepFocus(focused, tab) {
    const dialog = document.querySelector('dialog:modal');
    if (dialog) {
      // Quick view opened from a card that is hidden now: closing it has nowhere to give focus back to.
      dialog.addEventListener('close', () => requestAnimationFrame(() => {
        // Still inside the closed dialog counts as nowhere: the browser moves focus to the body only at the next render.
        const active = document.activeElement;
        if (active === document.body || dialog.contains(active)) tab.focus({ preventScroll: true });
      }), { once: true, signal: this.controller.signal });
    } else if (focused && (!focused.getClientRects().length || getComputedStyle(focused).visibility === 'hidden')) {
      tab.focus();
    }
  }

  holdUntilResize() {
    let width = 0;
    this.observer = new ResizeObserver(([entry]) => {
      if (width && entry.contentRect.width !== width) this.panels.style.removeProperty(HOLD_PROPERTY);
      width = entry.contentRect.width;
    });
    this.observer.observe(this.panels);
  }

  say(text) {
    this.status.textContent = text;
  }

  endPending() {
    clearTimeout(this.pending.timer);
    this.pending.tab.removeAttribute('data-busy');
    this.panels.removeAttribute('aria-busy');
    this.pending = null;
  }

  cancelPending() {
    this.say('');
    if (!this.pending) return;
    this.pending.controller.abort();
    this.endPending();
  }

  cancelAll() {
    clearTimeout(this.intentTimer);
    this.dropAhead();
    this.cancelPending();
  }

  // Back from the page cache, or moved in the DOM: the selected tab may still wait for its cards, or show the failure
  // of the request that the browser stopped when the page was left (Safari and Firefox do that before pagehide).
  // What the panel shows stays until the answer: emptying it would drop the focus on its link to the body.
  recover() {
    const tab = this.selectedTab();
    const { state } = this.panelOf(tab).dataset;
    if (state !== 'ready' && state !== 'empty') this.load(tab);
  }
}

if (!customElements.get('collection-tabs')) customElements.define('collection-tabs', CollectionTabs);
