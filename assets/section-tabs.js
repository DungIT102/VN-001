/* section-tabs: upgrades a row of links to panels of the same section into ARIA tabs (tab behaviour: product-tabs.js).
   Markup: <section-tabs data-tabs-src> with [data-section-tabs] holding <a id href="#panel-id">, and the panels as
   [data-section-tab-panel]. Without a row (a single panel) it does nothing. Until it upgrades, and when product-tabs.js
   cannot load, the links and :target show the panels.
   Links elsewhere on the page to a panel (href="#panel-id") open its tab, also when the URL already ends with that id.
   State: data-upgraded on the root, aria-selected on the tabs, hidden on the panels. Changing tab never changes the URL.
   Image ahead: once the images of the open panel are in (a scroll row says so with "scroll-row:preloaded"), the first
   image of the next panel is asked for. Only panels with a scroll row or an <outfit-set>; never with data saver. */
const tabOf = (event) => event.target.closest('[data-section-tabs] a');
const panelOf = (tab) => document.getElementById(tab.hash.slice(1));
const hasModifier = (event) => event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;
const withoutHash = (url) => url.split('#')[0];
const opensHere = (link) => withoutHash(link.href) === withoutHash(location.href)
  && (!link.target || link.target === '_self') && !link.hasAttribute('download');

const AHEAD_PANEL = '[data-row-list], outfit-set';
const IMAGE_WAIT = 5000; // ms: an image that never answers is not waited for longer than this

// Resolves when the image has loaded or failed
function settled(image, signal) {
  return new Promise((resolve) => {
    if (image.complete && image.currentSrc) return resolve();
    const done = () => {
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(done, IMAGE_WAIT);
    image.addEventListener('load', done, { once: true, signal });
    image.addEventListener('error', done, { once: true, signal });
  });
}

class SectionTabs extends HTMLElement {
  connectedCallback() {
    this.list = this.querySelector('[data-section-tabs]');
    if (!this.list) return;
    this.controller = new AbortController();
    const { signal } = this.controller;
    // Before the upgrade: the theme editor may select a block while product-tabs.js is still loading.
    this.addEventListener('shopify:block:select', (event) => this.selectBlock(event), { signal });
    this.upgrade(signal);
  }

  disconnectedCallback() {
    this.controller?.abort();
  }

  async upgrade(signal) {
    // Safe to ignore: without product-tabs.js nothing is changed, every tab stays a link to its panel.
    const tabsModule = await import(new URL(this.dataset.tabsSrc, location.href)).catch(() => null);
    this.tabs = [...this.list.querySelectorAll('a')];
    if (!tabsModule || signal.aborted || !this.tabs.length || !this.tabs.every(panelOf)) return;
    this.prepare();
    tabsModule.connectTabs(this.list, { signal });
    this.listen(signal);
    this.toggleAttribute('data-upgraded', true);
    this.preloadAhead(signal);
  }

  preloadAhead(signal) {
    const panels = this.tabs.map(panelOf).filter((panel) => panel.querySelector(AHEAD_PANEL));
    if (!panels.length) return;
    this.addEventListener('scroll-row:preloaded', () => this.preloadNext(signal), { signal });
    this.list.addEventListener('product-tabs:select', () => this.preloadNext(signal), { signal });
    // A panel without a row has nobody else to say when it is near
    if (panels.some((panel) => !panel.querySelector('scroll-row'))) this.watchNear(signal);
    this.preloadNext(signal);
  }

  // Once "load" and a scroll have happened, and the section is one screen away or nearer
  watchNear(signal) {
    if (navigator.connection?.saveData) return;
    let hasScrolled = false;
    const observer = new IntersectionObserver((entries) => {
      if (!entries.at(-1).isIntersecting) return;
      observer.disconnect();
      this.isNear = true;
      this.preloadNext(signal);
    }, { rootMargin: `${innerHeight}px 0px` });
    const arm = () => {
      // scrollY last: reading it while the page is still loading forces a layout
      if (!this.isNear && document.readyState === 'complete' && (hasScrolled || scrollY > 0)) observer.observe(this);
    };
    window.addEventListener('load', arm, { signal });
    window.addEventListener('scroll', () => {
      hasScrolled = true;
      arm();
    }, { passive: true, signal });
    signal.addEventListener('abort', () => observer.disconnect());
    arm();
  }

  // One image: the browser loads nothing of a hidden panel by itself, so the next tab would open on a blank picture
  async preloadNext(signal) {
    const tab = this.selectedTab();
    const next = this.tabs[this.tabs.indexOf(tab) + 1];
    // the first image of that panel and no other: once it has been asked for, or printed eager, there is nothing to do
    const image = next && panelOf(next).querySelector('img');
    if (image?.loading !== 'lazy' || !(await this.isLoaded(panelOf(tab), signal))) return;
    // another tab may have been picked while the open one was loading
    if (!signal.aborted && this.selectedTab() === tab) image.loading = 'eager';
  }

  selectedTab() {
    return this.tabs.find((tab) => tab.getAttribute('aria-selected') === 'true');
  }

  // A row decides for itself (near, data saver) and says when it is done
  async isLoaded(panel, signal) {
    const row = panel.querySelector('scroll-row');
    if (row) return row.hasAttribute('data-preloaded');
    if (!this.isNear) return false;
    const images = [...panel.querySelectorAll('img')]
      .filter((image) => image.getClientRects().length && getComputedStyle(image).visibility !== 'hidden');
    await Promise.all(images.map((image) => {
      image.loading = 'eager';
      return settled(image, signal);
    }));
    return true;
  }

  // Read as late as possible: a link pressed while product-tabs.js was loading has changed the URL fragment.
  // aria-selected is there when the element was moved in the page: its tab is kept.
  firstTab() {
    return this.requestedTab
      ?? this.tabs.find((tab) => tab.getAttribute('aria-selected') === 'true')
      ?? this.tabOfHash()
      ?? this.tabs[0];
  }

  tabOfHash() {
    return this.tabs.find((tab) => tab.hash === location.hash);
  }

  prepare() {
    const selected = this.firstTab();
    this.requestedTab = null;
    this.list.setAttribute('role', 'tablist');
    this.tabs.forEach((tab) => {
      const isSelected = tab === selected;
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', panelOf(tab).id);
      tab.setAttribute('aria-selected', String(isSelected));
      tab.removeAttribute('aria-current');
      tab.tabIndex = isSelected ? 0 : -1;
      panelOf(tab).hidden = !isSelected;
    });
  }

  listen(signal) {
    // Capture: a modified click must reach the browser only (new tab or window), never the tab behaviour.
    this.addEventListener('click', (event) => {
      if (!tabOf(event)) return;
      if (hasModifier(event)) event.stopPropagation();
      else event.preventDefault();
    }, { capture: true, signal });
    this.list.addEventListener('keydown', (event) => this.pressSpace(event), { signal });
    document.addEventListener('click', (event) => this.openLinkedTab(event), { signal });
    // Back, Forward or an edited URL: the browser cannot scroll to a panel while it is hidden.
    window.addEventListener('hashchange', () => {
      const tab = this.tabOfHash();
      if (!tab) return;
      tab.click();
      panelOf(tab).scrollIntoView();
    }, { signal });
  }

  // A link elsewhere on the page to a panel. hashchange is not enough: pressing the same link twice changes no URL.
  // The panel is shown before the browser follows the link, so the browser itself scrolls to it.
  // Presses on the row never get past the checks: listen() has prevented or stopped them.
  openLinkedTab(event) {
    if (event.defaultPrevented || hasModifier(event)) return;
    const link = event.target.closest?.('a[href]');
    const tab = link && this.tabs.find(({ hash }) => hash === link.hash);
    if (tab && opensHere(link)) tab.click();
  }

  // Links answer Enter but not Space; a tab answers both.
  pressSpace(event) {
    const tab = tabOf(event);
    if (event.key !== ' ' || !tab || hasModifier(event)) return;
    event.preventDefault();
    if (!event.repeat) tab.click();
  }

  selectBlock(event) {
    const panel = event.target.closest('[data-section-tab-panel]');
    const tab = panel && [...this.list.querySelectorAll('a')].find((link) => panelOf(link) === panel);
    if (!tab) return;
    if (this.hasAttribute('data-upgraded')) tab.click();
    else this.requestedTab = tab;
  }
}

if (!customElements.get('section-tabs')) customElements.define('section-tabs', SectionTabs);
