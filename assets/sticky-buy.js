/* sticky-buy: state of the sticky buy bar of the product page; CSS owns its look and motion.
   data-visible on the host once the buy region of its [data-main-product] has scrolled wholly above the bottom edge of the
   sticky header. With several bars, only the one whose region was passed last (lowest in the page) carries it.
   The options button and "Notify me" lead back to the picker and to the request form. */
const ROOT = '[data-main-product]';
const BUY_REGION = '[data-product-region="buy"]';
const PICKER_INPUT = '[data-product-region="picker"] input[data-option-input]';
const STICKY_HEADER = 'site-header[data-sticky]';
// A region still below the screen counts as intersecting, so a jump straight past it (End key) is still reported
const BELOW_SCREEN_MARGIN = '1000000px';

// Focus first, then scroll with no behaviour argument (CSS decides the motion); centred keeps clear of header and bar
const focusInView = (control, shown = control) => {
  control.focus({ preventScroll: true });
  shown.scrollIntoView({ block: 'center' });
};

class StickyBuy extends HTMLElement {
  static showLastPassed() {
    const bars = [...document.querySelectorAll('sticky-buy')];
    const current = bars.filter((bar) => bar.isPast).pop();
    bars.forEach((bar) => bar.toggleAttribute('data-visible', bar === current));
  }

  connectedCallback() {
    this.root = this.closest(ROOT);
    if (!this.root) return;
    this.controller = new AbortController();
    const { signal } = this.controller;
    this.addEventListener('click', (event) => this.onClick(event), { signal });
    // A variant change replaces the buy region: watch the new one
    this.root.addEventListener('product-form:variant-change', () => this.watchBuyRegion(), { signal });
    // The theme editor can re-render the header
    document.addEventListener('shopify:section:load', () => this.watchHeader(), { signal });
    this.watchHeader();
  }

  disconnectedCallback() {
    this.controller?.abort();
    this.headerObserver?.disconnect();
    this.buyObserver?.disconnect();
    this.isPast = false;
    StickyBuy.showLastPassed();
  }

  // The observer reports the header height once on observe, then on every change: no layout read at load
  watchHeader() {
    this.headerObserver?.disconnect();
    this.headerHeight = 0;
    const header = document.querySelector(STICKY_HEADER);
    if (!header) return this.watchBuyRegion();
    this.headerObserver = new ResizeObserver(() => {
      this.headerHeight = header.offsetHeight;
      this.watchBuyRegion();
    });
    this.headerObserver.observe(header);
  }

  watchBuyRegion() {
    this.buyObserver?.disconnect();
    const region = this.root.querySelector(BUY_REGION);
    if (!region) return;
    this.buyObserver = new IntersectionObserver((entries) => {
      this.isPast = !entries[entries.length - 1].isIntersecting;
      StickyBuy.showLastPassed();
      // Explicit root: with the implicit one, a cross-origin iframe (theme editor) ignores rootMargin
    }, { root: document, rootMargin: `-${this.headerHeight}px 0px ${BELOW_SCREEN_MARGIN} 0px` });
    this.buyObserver.observe(region);
  }

  onClick(event) {
    const notify = event.target.closest('[data-notify-target]');
    if (notify) this.showNotifyForm(notify.dataset.notifyTarget);
    else if (event.target.closest('[data-sticky-options]')) this.showPicker();
  }

  showPicker() {
    // The checked value of a combination that does not exist is disabled and cannot take focus
    const radio = this.root.querySelector(`${PICKER_INPUT}:checked:enabled`)
      || this.root.querySelector(`${PICKER_INPUT}:enabled`);
    if (radio) focusInView(radio, radio.labels[0]);
  }

  // The id is the form inside a disclosure or, right after a request, the result notice that replaced it
  showNotifyForm(id) {
    const target = document.getElementById(id);
    if (!target) return;
    const disclosure = target.closest('details');
    if (!disclosure) return focusInView(target);
    disclosure.open = true;
    const field = disclosure.querySelector('input[type="email"]');
    if (field) focusInView(field);
  }
}

if (!customElements.get('sticky-buy')) customElements.define('sticky-buy', StickyBuy);
