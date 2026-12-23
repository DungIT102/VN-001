/* cart-page: tiny loader of the /cart page; the update logic lives in cart-drawer-update.js (shared with the drawer).
   The module is import()ed once, on the first intent inside [data-cart-items], on opening a [data-cart-tool] or on a
   cart:updated from another source. The last click / change / Enter / tool form submit made before it is ready is held and replayed after attach() (api === undefined while loading).
   If import() fails (api === null) the loader stops blocking: submits and the remove link run natively, a held Enter is lost (pressing it again posts the form).
   The import gets a full URL: the theme editor serves assets from another origin, where a classic script has no base URL.
   cart:updated from this page -> cart:refresh (drawer and header bubble); from elsewhere -> refresh() of this page.
   Quick add forms of product cards (form[data-product-card-form]) are left to product-card.js. A card inside this element
   stays silent, so when the page stayed (detail.outcome 'stay') and detail.opener is a card control pressed inside this
   element, the add is announced here, even if the refresh or the import failed. Its sentence is read at press time.
   When the refresh replaced that card, focus goes to [data-cart-items] once no dialog is open, and again if a later
   refresh replaces that list; a cart change made on this page ends this. */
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
      this.addedTexts = new WeakMap(); // card control -> its "added" sentence
      this.addEventListener('click', (event) => this.noteCardControl(event.target), options);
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
        if (event.detail?.source !== this.id) return this.redraw(this.ownAddText(event.detail));
        // the shopper changed the cart here: a later drawer close must not pull focus back to the list
        this.opener = null;
        document.dispatchEvent(new Event('cart:refresh'));
      }, options);
      // close does not bubble; the next task, because WebKit settles focus after the event
      document.addEventListener('close', (event) => {
        if (event.target.closest?.('cart-drawer')) setTimeout(() => this.recoverFocus());
      }, { ...options, capture: true });
    }

    // read at press time: the redraw of an earlier add may remove this card before its own add is answered
    noteCardControl(target) {
      const control = target.closest('[data-product-card] button');
      const text = control?.closest('[data-product-card]').querySelector('[data-added]')?.dataset.added;
      if (text) this.addedTexts.set(control, text);
    }

    // set only for an add that kept the page, made by a card inside this element (that card stays silent)
    ownAddText(detail) {
      return (detail?.outcome === 'stay' && this.addedTexts.get(detail.opener)) || '';
    }

    async redraw(addText) {
      let isRedrawn = false; // cart-tools:swap: the module applied new HTML, so its live strings are current
      const markRedrawn = () => { isRedrawn = true; };
      this.addEventListener('cart-tools:swap', markRedrawn, { signal: this.abort.signal });
      const api = await this.load();
      await api?.refresh();
      this.removeEventListener('cart-tools:swap', markRedrawn);
      if (addText) {
        if (isRedrawn) api.announce('added'); // the server string, with the new cart count
        else this.say(api, addText);
      }
      this.recoverFocus();
    }

    // for an add the refresh could not show: api is null when the import failed
    say(api, text) {
      if (api) return api.say(text);
      const live = this.querySelector(SCOPE.live);
      if (!live) return;
      live.textContent = ''; // cleared first, so the same sentence is announced again
      setTimeout(() => { live.textContent = text; }, 50);
    }

    // the drawer cannot give focus back to a suggestion card that the refresh replaced
    recoverFocus() {
      if (!this.opener || this.opener.isConnected || document.querySelector('dialog[open]')) return;
      const active = document.activeElement;
      // lost = body or an ancestor such as <main> (WebKit: a clicked button never had focus), or a closed dialog
      const isFocusLost = !active || active.contains(this) || active.closest('dialog');
      const list = isFocusLost ? this.querySelector(ITEMS) : null;
      list?.focus();
      // the list is kept because another redraw in flight can replace it; focus elsewhere is forgotten,
      // so that a later close cannot pull it back
      this.opener = list;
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
      this.pending ??= import(new URL(this.dataset.updateSrc, location.href))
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
