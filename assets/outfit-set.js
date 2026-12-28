/* outfit-set: upgrades the thumbnail links of one outfit (snippets/outfit-set.liquid) to vertical ARIA tabs over its
   product cards (tab behaviour: product-tabs.js). Adding and prices are product-set.js.
   Markup: <outfit-set data-tabs-src> with [data-outfit-tabs] holding <a id data-panel href="product">, and the cards as
   [data-set-item] with those ids. A set of one product has no row, so it gets no tabs, only the quick view shell below. Until a row upgrades, and
   when product-tabs.js cannot load, its links lead to the product pages.
   The quick view shell of the zoom links comes in a <template> of the section (several sections may print one): the
   first set of the page puts one copy at the end of body, sets of one product included.
   State: data-upgraded on the root, aria-selected on the tabs, inert (never hidden) on the cards not chosen, so every card
   keeps its size in the shared cell and the form still sends it. */
const VERTICAL_STEPS = { ArrowUp: -1, ArrowDown: 1 };

const tabOf = (event) => event.target.closest('[data-outfit-tabs] a');
const hasModifier = (event) => event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;

// Also run for a section the theme editor adds later, which does not run this module again.
const addQuickViewShell = () => {
  if (document.querySelector('[data-quick-view-root]')) return;
  const shell = document.querySelector('template[data-quick-view-template]');
  if (shell) document.body.append(shell.content.cloneNode(true));
};

class OutfitSet extends HTMLElement {
  connectedCallback() {
    addQuickViewShell();
    this.list = this.querySelector('[data-outfit-tabs]');
    if (!this.list) return;
    this.controller = new AbortController();
    this.upgrade(this.controller.signal);
  }

  disconnectedCallback() {
    this.controller?.abort();
  }

  async upgrade(signal) {
    // Safe to ignore: without product-tabs.js nothing is changed, every tab stays a link to its product.
    const tabsModule = await import(new URL(this.dataset.tabsSrc, location.href)).catch(() => null);
    if (!tabsModule || signal.aborted) return;
    this.tabs = [...this.list.querySelectorAll('a[data-panel]')];
    this.panels = this.tabs.map((tab) => this.querySelector(`#${CSS.escape(tab.dataset.panel)}`));
    if (!this.tabs.length || !this.panels.every(Boolean)) return;
    this.prepare();
    tabsModule.connectTabs(this.list, { signal });
    this.listen(signal);
  }

  // aria-selected is there when the element was moved in the page: its tab is kept.
  prepare() {
    const selected = this.tabs.find((tab) => tab.getAttribute('aria-selected') === 'true') ?? this.tabs[0];
    this.list.setAttribute('role', 'tablist');
    this.list.setAttribute('aria-orientation', 'vertical');
    this.tabs.forEach((tab) => {
      const isSelected = tab === selected;
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', tab.dataset.panel);
      tab.setAttribute('aria-selected', String(isSelected));
      tab.tabIndex = isSelected ? 0 : -1;
    });
    this.showSelected();
    this.toggleAttribute('data-upgraded', true);
  }

  // product-tabs.js hides the other cards, which would take their height away: inert keeps it.
  showSelected() {
    this.panels.forEach((panel, index) => {
      panel.hidden = false;
      panel.inert = this.tabs[index].getAttribute('aria-selected') !== 'true';
    });
  }

  listen(signal) {
    // Capture: a modified click must reach the browser only (new tab or window), never the tab behaviour.
    this.addEventListener('click', (event) => {
      if (!tabOf(event)) return;
      if (hasModifier(event)) event.stopPropagation();
      else event.preventDefault();
    }, { capture: true, signal });
    // Sent in the same task as the hiding, before anything is painted.
    this.list.addEventListener('product-tabs:select', () => this.showSelected(), { signal });
    this.list.addEventListener('keydown', (event) => this.pressKey(event), { signal });
    this.list.addEventListener('focusin', (event) => this.revealFocused(event), { signal });
  }

  // Arrows focus with preventScroll, here and in product-tabs.js, so the tab can be off screen (WCAG 2.4.11).
  // Keyboard only: after a mouse press the page must not move under the pointer.
  revealFocused(event) {
    const tab = tabOf(event);
    if (tab?.matches(':focus-visible')) tab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  // What product-tabs.js leaves out: up and down of a vertical row, and Space, which a link does not answer.
  pressKey(event) {
    const tab = tabOf(event);
    const isHandled = event.key === ' ' || event.key in VERTICAL_STEPS;
    if (!tab || !isHandled || hasModifier(event)) return;
    event.preventDefault();
    if (event.key === ' ') {
      if (!event.repeat) tab.click();
      return;
    }
    const next = this.tabs.at((this.tabs.indexOf(tab) + VERTICAL_STEPS[event.key]) % this.tabs.length);
    next.focus({ preventScroll: true });
    next.click();
  }
}

if (!customElements.get('outfit-set')) customElements.define('outfit-set', OutfitSet);
