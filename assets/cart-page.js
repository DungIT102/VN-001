/* cart-page: tiny loader of the /cart page; the update logic lives in cart-drawer-update.js (shared with the drawer).
   The module is import()ed once, on the first intent inside [data-cart-items], on opening a [data-cart-tool] or on a
   cart:updated from another source. The last click / change / Enter / tool form submit made before it is ready is held and replayed after attach() (api === undefined while loading).
   If import() fails (api === null) the loader stops blocking: submits and the remove link run natively, a held Enter is lost (pressing it again posts the form).
   cart:updated from this page -> cart:refresh (drawer and header bubble); from elsewhere -> refresh() of this page.
   Quick add forms of product cards (form[data-product-card-form]) are left to product-card.js. When that refresh replaced
   the card that opened the drawer, focus goes to [data-cart-items] once no dialog is open. */
if (!customElements.get('cart-page')) {
  const ITEMS = '[data-cart-items]';
  const FIELD = '[data-quantity-field]';
  const CARD_FORM = '[data-product-card-form]';
  const TOOL = '[data-cart-tool]';
  const TOOL_FORM = '[data-cart-tool-form]';
  // events that are held while loading (selector) or only signal intent (0)
  const WATCHED = { pointerover: 0, focusin: 0, click: '.cart-line-item__remove,[data-quantity-action]', change: FIELD, keydown: FIELD };
  const SCOPE = {
    content: '[data-cart-content]',
    live: '[data-cart-live]',
    items: ITEMS,
    empty: '.main-cart__empty-message',
    note: '[name="note"]',
    errorPrefix: 'CartPage-Error-'
  };

  customElements.define('cart-page', class CartPage extends HTMLElement {
    connectedCallback() {
      this.abort = new AbortController();
      const options = { signal: this.abort.signal };
      this.api = undefined;
      this.pending = null;
      this.held = null;
      this.opener = null;
      // Enter in a field must never reach the Checkout button
      this.addEventListener('submit', (event) => {
        if (event.target.matches(CARD_FORM)) this.opener = event.submitter;
        else if (this.api !== null && (!event.submitter || event.submitter.name !== 'checkout')) event.preventDefault();
        if (this.api === undefined && event.target.matches(TOOL_FORM)) {
          this.hold(event, event.target);
          this.load();
        }
      }, options);
      // toggle does not bubble
      this.addEventListener('toggle', (event) => {
        if (event.target.matches(TOOL) && event.target.open) this.load();
      }, { ...options, capture: true });
      if (this.querySelector(TOOL + '[open]')) this.load();
      for (const type in WATCHED) this.addEventListener(type, (event) => this.onIntent(event), options);
      document.addEventListener('cart:updated', (event) => {
        if (event.detail?.source === this.id) document.dispatchEvent(new Event('cart:refresh'));
        else this.load().then((api) => api && api.refresh()).then(() => this.recoverFocus());
      }, options);
      // close does not bubble; the next task, because WebKit settles focus after the event
      document.addEventListener('close', (event) => {
        if (event.target.closest?.('cart-drawer')) setTimeout(() => this.recoverFocus());
      }, { ...options, capture: true });
    }

    // the drawer cannot give focus back to a suggestion card that the refresh replaced
    recoverFocus() {
      if (!this.opener || this.opener.isConnected || document.querySelector('dialog[open]')) return;
      // forgotten even when focus is elsewhere, so that a later close cannot pull it back to the list
      this.opener = null;
      const active = document.activeElement;
      // lost = body or an ancestor such as <main> (WebKit: a clicked button never had focus), or a closed dialog
      const isFocusLost = !active || active.contains(this) || active.closest('dialog');
      if (isFocusLost) this.querySelector(ITEMS)?.focus();
    }

    disconnectedCallback() {
      this.abort.abort();
      this.pending = null; // a new element imports again (the module is cached by the browser)
    }

    onIntent(event) {
      if (!event.target.closest(ITEMS)) return;
      const control = WATCHED[event.type] && event.target.closest(WATCHED[event.type]);
      if (control && this.api === undefined && (event.type !== 'keydown' || event.key === 'Enter')) {
        // the native Enter would submit the form through its default (Checkout) button
        if (event.type === 'keydown' || (event.type === 'click' && control.matches('a'))) event.preventDefault();
        this.hold(event, control);
      }
      this.load();
    }

    // replayed on `control` once the module is attached; only the latest one is kept
    hold(event, control) {
      this.held = [new event.constructor(event.type, event), control];
    }

    // one import per element; failure resolves to null and is not retried
    load() {
      const { signal } = this.abort;
      this.pending ??= import(this.dataset.updateSrc)
        .then((mod) => mod.attach(this, signal, SCOPE))
        .catch(() => null)
        .then((api) => {
          if (signal.aborted) return null;
          this.api = api;
          const [event, control] = this.held || [];
          this.held = null;
          // after a failed import only the link click is replayed (it follows the href); Enter works again natively
          if (control && control.isConnected && (api || event.type === 'click')) control.dispatchEvent(event);
          return api;
        });
      return this.pending;
    }
  });
}
