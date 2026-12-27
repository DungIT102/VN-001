/* cart-page: tiny loader of the /cart page; the update logic lives in cart-drawer-update.js (shared with the drawer).
   The module is import()ed once, on the first intent inside [data-cart-items], on opening a [data-cart-tool] or on a
   cart:updated from another source. Until it is attached (api === undefined) this loader changes the number of a line itself
   (+, -, 0 for Remove) and holds the last action of each line and tool form: +, - and Enter go to commit(), which puts focus
   back; typed numbers, Remove and submits are replayed. While Checkout is posting the numbers nothing is sent on top of it; if
   another script blocked it, or the shopper goes on using the page, the held actions are sent after all.
   If import() fails (api === null) the loader stops blocking: submits and the remove link run natively, + and - still change
   the number, which Checkout posts, and data-error-network is written on the line (role="alert"): the totals are old.
   Firefox and Safari cancel the import as soon as the shopper leaves (a link, Checkout, another form). That is not a broken
   module: it is imported once more, a moment later (the page may stay: mailto:, a download, "Stay on page"), and if that
   fails too the loader does not navigate or reload by itself.
   The import gets a full URL: the theme editor serves assets from another origin, where a classic script has no base URL.
   A press on [data-line-edit] writes the line's key and URL on the dialog it opens (data-edit-key, data-edit-url).
   A note typed while the module is not attached is saved by this loader (cart/update.js, keepalive) on change; nothing
   is said if that fails (Checkout posts the field). On pagehide the edited note that still has focus gets a change event,
   for this loader or the attached module. The module attaches
   once that write has answered, so it does not send the note again, or after 5 s without an answer.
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
  const NOTE = '[name="note"]';
  const RETRY_DELAY = 1000; // ms; Safari refuses a request made while a navigation is starting
  const NOTE_WAIT_MS = 5000; // longest the module waits for a note being saved
  const opensElsewhere = (click) => click.ctrlKey || click.metaKey || click.shiftKey || click.altKey; // new tab, window, file
  // events that act on a line until the module listens (selector) or only signal intent (0)
  const WATCHED = { pointerover: 0, focusin: 0, click: '.cart-line-item__remove,[data-quantity-action]', change: FIELD, keydown: FIELD };
  const SCOPE = {
    content: '[data-cart-content]',
    live: '[data-cart-live]',
    items: ITEMS,
    empty: '.main-cart__empty-message',
    note: NOTE,
    errorPrefix: 'CartPage-Error-'
  };

  customElements.define('cart-page', class CartPage extends HTMLElement {
    connectedCallback() {
      this.abort = new AbortController();
      const options = { signal: this.abort.signal };
      this.api = undefined;
      this.pending = null;
      this.held = new Map(); // line or tool form -> its last action: { control, kind } (commit) or { control, event } (replayed)
      this.checkout = null; // the last Checkout submit; whether another script blocks it is known only after its dispatch
      this.isLeaving = false; // the shopper went for another page during the import (this one may still stay)
      this.opener = null;
      this.isReloading = false;
      this.cardControls = new WeakSet(); // card buttons pressed inside this element
      this.sentNote = null; // the newest note this loader sent; null: none, or it failed
      this.noteSave = null; // settles when the writes of the note have answered
      this.addEventListener('change', (event) => this.keepNote(event.target), options);
      // left while still typing: Chrome and Safari send no change event then, so it is sent here, to this loader or the
      // attached module, whichever saves the note. Only the focused field: any other text there may be one the browser
      // restored, older than the cart's
      window.addEventListener('pagehide', () => {
        const field = document.activeElement;
        if (!field?.matches(NOTE) || !this.contains(field) || (this.api && field.value === field.defaultValue)) return;
        field.dispatchEvent(new Event('change', { bubbles: true }));
      }, options);
      this.addEventListener('click', (event) => {
        this.noteCardControl(event.target);
        this.noteEditedLine(event);
      }, options);
      this.addEventListener('submit', (event) => this.onSubmit(event), options);
      for (const type of ['pointerdown', 'keydown'])
        document.addEventListener(type, (event) => this.resumeAfterCheckout(event), { ...options, capture: true });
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

    // Enter in a field must never reach the Checkout button
    onSubmit(event) {
      if (event.target.matches(CARD_FORM)) this.opener = event.submitter;
      else if (event.submitter?.name === 'checkout') this.checkout = event; // it posts every number
      else if (this.api !== null) event.preventDefault();
      if (this.api === undefined && event.target.matches(TOOL_FORM)) {
        this.hold(event.target, { control: event.target, event });
        this.load();
      }
    }

    // still used after Checkout was pressed: the page stayed, so what was held is due (pressing Checkout again posts it)
    resumeAfterCheckout({ target }) {
      if (!this.checkout || target.closest?.('[name="checkout"]')) return;
      this.checkout = null;
      if (this.api !== undefined) this.replay();
    }

    // Without the module nothing else saves the note. Sent at once with keepalive, so that it outlives the page.
    keepNote(field) {
      if (this.api || !field?.matches(NOTE)) return;
      const note = field.value;
      if (note === (this.sentNote ?? field.defaultValue)) return;
      this.sentNote = note;
      const url = (window.Shopify?.routes?.root || '/') + 'cart/update.js';
      const post = () => fetch(url, { method: 'POST', keepalive: true, body: new URLSearchParams({ note }) })
        // safe to ignore a failure: defaultValue stays, so the text counts as unsaved (Checkout posts it, the module retries)
        .catch(() => null)
        .then((res) => {
          if (res?.ok) field.defaultValue = note;
          else if (this.sentNote === note) this.sentNote = null;
        });
      // writes in flight together can be applied in either order: the newest one is sent once more after them
      const save = this.noteSave
        ? Promise.all([this.noteSave, post()]).then(() => this.sentNote === note && post())
        : post();
      this.noteSave = save;
      save.then(() => {
        if (this.noteSave === save) this.noteSave = null;
      });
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
        if (!api && this.isLeaving) return; // reload() would replace the page the shopper is leaving for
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
      if (control && !this.api && (event.type !== 'keydown' || event.key === 'Enter')) this.actOnLine(event, control);
      this.load();
    }

    // the field always shows the number wanted, so Checkout posts it even if the module never comes
    actOnLine(event, control) {
      const isRemove = control.matches('a');
      if (isRemove && opensElsewhere(event)) return; // the cart stays as it is: the browser's job
      const line = control.closest('[data-key]');
      const field = line.querySelector(FIELD);
      const step = control.dataset.quantityAction;
      if (step === 'increase') field.stepUp();
      else if (step) field.stepDown();
      if (this.api === null) {
        // Enter and the remove link run natively. A typed number is not reported: its change event comes between the press
        // and the release of a click on Checkout, and the message would move that button away
        if (step) this.reportFailure(line);
        return;
      }
      if (isRemove) field.value = 0;
      // the native Enter would submit the form through its default (Checkout) button
      if (isRemove || event.type === 'keydown') event.preventDefault();
      // a typed number is replayed, not committed: commit() would pull focus back to a field the shopper has left
      this.hold(line, isRemove || event.type === 'change' ? { control, event } : { control: field, kind: step || 'field' });
    }

    // one entry per owner, the latest action last: commit() puts focus back for it
    hold(owner, { control, kind, event }) {
      this.held.delete(owner);
      this.held.set(owner, { control, kind, event: event && new event.constructor(event.type, event) });
    }

    // from here the module listens (or, api null, never will)
    handOver(api) {
      this.api = api;
      const isPosting = this.checkout && !this.checkout.defaultPrevented;
      if (!isPosting) this.replay(); // else resumeAfterCheckout() does, if the page stays
    }

    replay() {
      const isDue = ({ control }) =>
        control.isConnected && !(control.matches(FIELD) && control.value === control.defaultValue); // + then -: not sent
      const held = Array.from(this.held.values()).filter(isDue);
      this.held.clear();
      if (!this.api) return this.settleWithoutModule(held);
      for (const { control, kind, event } of held) {
        if (event) control.dispatchEvent(event);
        else this.api.commit(control, kind);
      }
    }

    // navigating here while the shopper is leaving would replace the page they asked for
    settleWithoutModule(held) {
      const removal = held.find(({ control }) => control.matches('a'));
      if (removal && !this.isLeaving) return this.removeNatively(removal, held);
      const line = held.map(({ control }) => control.closest('[data-key]')).filter(Boolean).pop();
      if (line) this.reportFailure(line);
    }

    // the number shown is not in the cart yet, so the totals are old; said once per line
    reportFailure(line) {
      const error = this.querySelector('#' + CSS.escape(SCOPE.errorPrefix + line.dataset.key));
      if (error && !error.textContent) error.textContent = this.dataset.errorNetwork;
    }

    // the link reloads the page and would drop whatever else is held: then the form posts all the numbers instead
    removeNatively(removal, held) {
      if (held.length > 1) removal.control.closest('form').submit();
      else removal.control.dispatchEvent(removal.event);
    }

    // one module per element; failure resolves to null (shown by settleWithoutModule and checkTool)
    load() {
      const { signal } = this.abort;
      this.pending ??= this.importModule(signal)
        .then(async (mod) => {
          // wait for the writes of the note, one started meanwhile too, NOTE_WAIT_MS in all: a request that never
          // answers must not keep the module away (it is left running)
          await Promise.race([
            new Promise((resolve) => setTimeout(resolve, NOTE_WAIT_MS)),
            (async () => { while (this.noteSave) await this.noteSave; })(),
          ]);
          return signal.aborted ? null : mod.attach(this, signal, SCOPE);
        })
        .catch(() => null)
        .then((api) => {
          if (signal.aborted) return null;
          this.handOver(api);
          return api;
        });
      return this.pending;
    }

    // Listens for leaving only meanwhile: a beforeunload listener can keep a page out of the back/forward cache.
    // iOS Safari has no beforeunload, hence the click on a link and the submit of a form nothing blocked (window hears it last).
    async importModule(signal) {
      const url = new URL(this.dataset.updateSrc, location.href);
      const listening = new AbortController();
      const options = { signal: listening.signal };
      signal.addEventListener('abort', () => listening.abort(), options);
      window.addEventListener('beforeunload', () => { this.isLeaving = true; }, options);
      window.addEventListener('click', (event) => {
        if (!event.defaultPrevented && !opensElsewhere(event) && event.target.closest?.('a[href]')) this.isLeaving = true;
      }, options);
      window.addEventListener('submit', (event) => {
        if (!event.defaultPrevented) this.isLeaving = true;
      }, options);
      try {
        return await import(url).catch(async (error) => {
          if (this.isLeaving) await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY));
          if (!this.isLeaving || signal.aborted) throw error;
          return import(url);
        });
      } finally {
        listening.abort();
      }
    }
  });
}
