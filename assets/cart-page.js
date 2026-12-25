/* cart-page: tiny loader of the /cart page; the update logic lives in cart-drawer-update.js (shared with the drawer).
   The module is import()ed once, on the first intent inside [data-cart-items], on opening a [data-cart-tool] or on a
   cart:updated from another source. The last click / change / Enter / tool form submit made before it is ready is held and replayed after attach() (api === undefined while loading).
   If import() fails (api === null) the loader stops blocking: submits and the remove link run natively, a held Enter is lost (pressing it again posts the form).
   The import gets a full URL: the theme editor serves assets from another origin, where a classic script has no base URL.
   A press on [data-line-edit] writes the line's key and URL on the dialog it opens (data-edit-key, data-edit-url).
   cart:updated from this page -> cart:refresh (drawer and header bubble); from elsewhere -> refresh() of this page.
   Quick add forms of product cards (form[data-product-card-form]) are left to product-card.js. After an add that kept the
   page (detail.outcome 'stay'): if the cart could not be redrawn (import or section request failed) the page is reloaded;
   else, a card inside this element staying silent, the add is announced here when detail.opener is one of its buttons.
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
      this.isReloading = false;
      this.cardControls = new WeakSet(); // card buttons pressed inside this element
      this.addEventListener('click', (event) => {
        this.noteCardControl(event.target);
        this.noteEditedLine(event);
      }, options);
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
      this.addEventListener('overlay:open', (event) => this.checkTool(event.target), options);
      for (const sheet of this.querySelectorAll(TOOL + '[open]')) this.adoptTool(sheet);
      for (const type in WATCHED) this.addEventListener(type, (event) => this.onIntent(event), options);
      document.addEventListener('cart:updated', (event) => {
        if (event.detail?.source !== this.id) return this.redraw(event.detail);
        // the shopper changed the cart here: a later drawer close must not pull focus back to the list
        this.opener = null;
        document.dispatchEvent(new Event('cart:refresh'));
      }, options);
      // close does not bubble; the next task, because WebKit settles focus after the event
      document.addEventListener('close', (event) => {
        if (event.target.closest?.('cart-drawer')) setTimeout(() => this.recoverFocus());
      }, { ...options, capture: true });
    }

    // noted at press time: the redraw of an earlier add may remove this card before its own add is answered
    noteCardControl(target) {
      const control = target.closest('[data-product-card] button');
      if (control) this.cardControls.add(control);
    }

    // the dialog learns which line it edits before it opens, also while the module (which reads this) is on its way
    noteEditedLine(event) {
      const pencil = event.target.closest('[data-line-edit]');
      const sheet = pencil && document.getElementById(pencil.getAttribute('commandfor'));
      if (!sheet) return;
      sheet.dataset.editKey = pencil.closest('[data-key]').dataset.key;
      sheet.dataset.editUrl = pencil.dataset.editUrl;
    }

    // opened before this script ran. A line dialog without a URL cannot know its line: closed, so that focus is back on
    // the pencil and the next press works
    adoptTool(sheet) {
      if (sheet.matches('[data-cart-tool="line-edit"]') && !sheet.dataset.editUrl) sheet.close();
      else this.checkTool(sheet);
    }

    // "loading" until the tool module takes over; without it nothing fills the dialog: say so each time one is opened
    async checkTool(sheet) {
      const root = sheet.querySelector('[data-cart-tool-src]');
      if (!root) return;
      const error = root.querySelector('[data-cart-tool-error]');
      root.dataset.state = 'loading';
      error.textContent = ''; // left by the opening before
      if ((await this.load()) || !this.abort || this.abort.signal.aborted) return;
      root.dataset.state = 'error';
      error.textContent = root.dataset.textNetwork;
    }

    async redraw(detail) {
      const { signal } = this.abort;
      let isRedrawn = false; // cart-tools:swap: the module applied new HTML, so its live strings are current
      const markRedrawn = () => { isRedrawn = true; };
      this.addEventListener('cart-tools:swap', markRedrawn, { signal });
      const api = await this.load();
      await api?.refresh();
      this.removeEventListener('cart-tools:swap', markRedrawn);
      if (signal.aborted) return; // removed meanwhile (theme editor): nothing to reload for
      if (detail?.outcome === 'stay') {
        // the line is in the cart but cannot be drawn: showing the old cart would invite a second add
        if (!isRedrawn) return this.reloadOnce();
        if (this.cardControls.has(detail.opener)) api.announce('added'); // the server string, with the new cart count
      }
      this.recoverFocus();
    }

    // two adds can fail to draw one after the other; a second reload() would restart the first
    reloadOnce() {
      if (!this.isReloading) location.reload();
      this.isReloading = true;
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
