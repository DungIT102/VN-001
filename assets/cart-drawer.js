/* cart-drawer: opens the overlay-dialog from the header cart link and restores focus on close (Esc, backdrop: overlay-dialog.js).
   The cart-update logic lives in cart-drawer-update.js (ES module), imported once on first open or first cart:refresh
   from data-update-src; attach(el, signal) returns { refresh, commit, … }. A failed import is swallowed (no retry): the drawer still opens/closes.
   Until the module is attached (or after a failed import), this loader does the +/- buttons itself (only the number in
   the field changes), stops Enter in a quantity field and notes a number typed there; each touched field is handed to
   commit() once attached. A note typed meanwhile is saved by this loader (cart/update.js, keepalive) on change, on
   closing its dialog; on pagehide the edited note that still has focus gets a change event, for this loader or the
   attached module. The module attaches once that write has answered, or after 5 s.
   After a failed import and a failed save the loader says it is not saved (the text stays and goes with Checkout).
   Closing the drawer closes an open tool dialog.
   A press on [data-line-edit] writes the line's key and URL on the dialog it opens (data-edit-key, data-edit-url).
   Tool dialogs are children of this element AFTER the drawer dialog, never inside it (WebKit: Tab leaves a nested modal
   dialog), so the drawer dialog must stay the first dialog in the element.
   The import gets a full URL: the theme editor serves assets from another origin, where a classic script has no base URL.
   On the cart page (<cart-page> in the DOM, upgraded or not) the header link stays a plain link: nothing is added to
   it or intercepted.
   Theme editor: the drawer is open while its section, or a block in it, is selected, on the cart page too. The editor
   selects again after each re-render, so the new element opens by itself.
   One instance per page (overlay-group). Listeners are removed with one AbortController on disconnect. */
if (!customElements.get('cart-drawer')) {
  const triggerSelector = '[data-cart-drawer-trigger]';
  const NOTE = '#CartDrawer-Note';
  const NOTE_WAIT_MS = 5000; // longest the module waits for a note being saved
  // read on each use: the theme editor can add or re-render the cart section at any time
  const isOnCartPage = () => !!document.querySelector('cart-page');

  customElements.define('cart-drawer', class CartDrawer extends HTMLElement {
    connectedCallback() {
      this.abort = new AbortController();
      const { signal } = this.abort;
      this.dialog = this.querySelector('dialog');
      if (!this.dialog) return;
      this.trigger = null;
      this.api = null;
      this.isFailed = false; // the module will never arrive
      this.held = new Map(); // quantity field -> last action on it: 'increase' | 'decrease' | 'field' (typed)
      this.sentNote = null; // the newest note this loader sent; null: none, or it failed
      this.noteSave = null; // settles when the writes of the note have answered
      this.addEventListener('change', (event) => this.keepNote(event.target), { signal });
      // left while still typing: Chrome and Safari send no change event then, so it is sent here, to this loader or the
      // attached module, whichever saves the note. Only the focused field: any other text there may be one the browser
      // restored, older than the cart's
      window.addEventListener('pagehide', () => {
        const field = document.activeElement;
        if (!field?.matches(NOTE) || !this.contains(field) || (this.api && field.value === field.defaultValue)) return;
        field.dispatchEvent(new Event('change', { bubbles: true }));
      }, { signal });

      this.upgrade();
      document.addEventListener('click', (event) => {
        const trigger = event.target instanceof Element && event.target.closest(triggerSelector);
        // let modified clicks (new tab/window) keep the link behaviour
        if (!trigger || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || isOnCartPage()) return;
        event.preventDefault();
        this.open(trigger);
      }, { signal });
      document.addEventListener('keydown', (event) => {
        if (event.key !== ' ' || event.defaultPrevented || event.repeat || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        if (!(event.target instanceof Element) || !event.target.matches(triggerSelector) || isOnCartPage()) return;
        event.preventDefault(); // no page scroll; role=button activates on Space
        this.open(event.target);
      }, { signal });
      // the theme editor may re-render the header or add the cart section: bring the links up to date
      document.addEventListener('shopify:section:load', () => this.upgrade(), { signal });
      document.addEventListener('shopify:section:select', (event) => { if (event.detail.sectionId === this.dataset.sectionId) this.open(); }, { signal });
      document.addEventListener('shopify:block:select', (event) => { if (this.contains(event.target)) this.open(); }, { signal });
      document.addEventListener('shopify:section:deselect', (event) => { if (event.detail.sectionId === this.dataset.sectionId) this.close(); }, { signal });
      document.addEventListener('cart:refresh', () => this.load().then((api) => api && api.refresh()), { signal });
      this.dialog.addEventListener('close', () => {
        // a tool dialog left open inside a closed drawer stays modal and locks the whole page
        for (const sheet of this.querySelectorAll('dialog[data-cart-tool][open]')) sheet.close();
        const trigger = this.trigger;
        this.trigger = null;
        // WebKit settles focus after the close event: restore on the next task, unless another handler moved it
        setTimeout(() => {
          if (!trigger || !trigger.isConnected || this.dialog.open) return;
          const active = document.activeElement;
          if (active && active !== document.body && !this.contains(active)) return;
          trigger.focus();
        });
      }, { signal });
      this.addEventListener('click', (event) => {
        this.noteEditedLine(event);
        this.holdStep(event);
      }, { signal });
      this.addEventListener('keydown', (event) => this.holdEnter(event), { signal });
      this.addEventListener('change', (event) => this.holdTyped(event), { signal });
      this.addEventListener('overlay:open', (event) => this.checkTool(event.target), { signal });
      // WebKit may fire no change when a dialog closes around the edited field
      this.addEventListener('overlay:close', () => {
        this.keepNote(this.querySelector(NOTE));
        this.warnUnsavedNote();
      }, { signal });
      // Only the Checkout button may send the drawer form. Enter in a quantity field submits with that same button
      // as submitter, so it cannot be told apart here: it is stopped on keydown (holdEnter, then the module).
      // The module listens on this same element but is attached later, so no click, keydown or change is handled twice.
      // Forms inside the app area belong to the apps and must submit normally (the target is the form, not the button).
      // So do the quick add forms of the empty-cart suggestions: product-card.js skips a submit already prevented.
      this.addEventListener('submit', (event) => {
        if (event.target.closest('[data-cart-apps], cart-drawer-empty')) return;
        if (!event.submitter || event.submitter.name !== 'checkout') event.preventDefault();
      }, { signal });
    }

    disconnectedCallback() {
      if (this.abort) this.abort.abort();
      this.abort = null;
      this.pending = null; // a new element attaches again (module is cached by the browser)
      this.api = null;
      this.held = null;
      this.trigger = null;
    }

    // one import per element; failure resolves to null and is not retried
    load() {
      if (!this.pending) {
        const src = this.dataset.updateSrc;
        const signal = this.abort && this.abort.signal;
        this.pending = src && signal
          ? import(new URL(src, location.href))
            .then(async (mod) => {
              // wait for the writes of the note, one started meanwhile too, NOTE_WAIT_MS in all: a request that never
              // answers must not keep the module away (it is left running)
              await Promise.race([
                new Promise((resolve) => setTimeout(resolve, NOTE_WAIT_MS)),
                (async () => { while (this.noteSave) await this.noteSave; })(),
              ]);
              return signal.aborted ? null : mod.attach(this, signal);
            })
            // safe to ignore: open/close, remove links, +/- (number only) and Checkout (posts the numbers shown)
            // still work; the cart totals and the cart:refresh redraw do not update
            .catch(() => null)
            .then((api) => (signal.aborted ? null : this.handOver(api)))
          : Promise.resolve(null);
      }
      return this.pending;
    }

    // the dialog learns which line it edits before it opens, also while the module (which reads this) is on its way
    noteEditedLine(event) {
      const pencil = event.target.closest('[data-line-edit]');
      const sheet = pencil && document.getElementById(pencil.getAttribute('commandfor'));
      if (!sheet) return;
      sheet.dataset.editKey = pencil.closest('[data-key]').dataset.key;
      sheet.dataset.editUrl = pencil.dataset.editUrl;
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

    // the control this event is the loader's to handle: none once the module listens, never one of an app's own
    ownControl(event, selector) {
      const control = !this.api && event.target.closest(selector);
      return control && !control.closest('[data-cart-apps]') ? control : null;
    }

    // without the module a +/- press would be lost: show the new number at once (the browser keeps it within min/max)
    holdStep(event) {
      const button = this.ownControl(event, '[data-quantity-action]');
      if (!button) return;
      const field = button.closest('[data-quantity-input]').querySelector('[data-quantity-field]');
      const action = button.dataset.quantityAction;
      if (action === 'increase') field.stepUp();
      else field.stepDown();
      this.hold(field, action);
    }

    // native Enter would send the form to checkout while the module (which handles it) is not listening yet
    holdEnter(event) {
      const field = event.key === 'Enter' && this.ownControl(event, '[data-quantity-field]');
      if (!field) return;
      event.preventDefault();
      this.hold(field, 'field');
    }

    // a number typed and left without Enter; a "+" or "-" pressed next comes after this event and takes over
    holdTyped(event) {
      const field = this.ownControl(event, '[data-quantity-field]');
      if (field) this.hold(field, 'field');
    }

    // one entry per field, the latest action last (commit() puts focus back for it); values are read at hand-over
    hold(field, action) {
      this.held.delete(field);
      this.held.set(field, action);
      this.load();
    }

    // from here the loader stands aside; a failed import (api null) hands over nothing and the numbers stay shown
    handOver(api) {
      this.api = api;
      this.isFailed = !api;
      this.warnUnsavedNote();
      for (const [field, action] of this.held) {
        // unchanged numbers (+ then -) are not sent
        if (api && field.isConnected && field.value !== field.defaultValue) api.commit(field, action);
      }
      this.held.clear();
      return api;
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
        this.warnUnsavedNote();
      });
    }

    // only without the module: shown on the note's lines and said once; an open tool dialog waits for its close
    // (#CartDrawer-Note, -Live, [data-note-error] and the 50 ms repeat DRAWER and say() in cart-drawer-update.js)
    warnUnsavedNote() {
      const field = this.isFailed && !this.noteSave && this.querySelector(NOTE); // not while it is being saved
      if (!field || field.closest('dialog[data-cart-tool]').open) return;
      const lines = Array.from(this.querySelectorAll('[data-note-error]'));
      const text = field.value === field.defaultValue ? '' : this.dataset.errorNote || '';
      if (lines.every((line) => line.textContent === text)) return;
      for (const line of lines) line.textContent = text;
      const live = this.querySelector('#CartDrawer-Live');
      // a later tick: the region was locked while the tool dialog was open
      setTimeout(() => { if (live) live.textContent = text; }, 50);
    }

    upgrade() {
      const isPlainLink = isOnCartPage();
      for (const link of document.querySelectorAll(triggerSelector)) {
        if (isPlainLink) {
          link.removeAttribute('role');
          link.removeAttribute('aria-haspopup');
        } else {
          link.setAttribute('role', 'button');
          link.setAttribute('aria-haspopup', 'dialog');
        }
      }
    }

    open(trigger) {
      if (!this.dialog || this.dialog.open) return;
      this.trigger = trigger || null;
      this.dialog.showModal();
      this.load();
    }

    close() {
      if (this.dialog && this.dialog.open) this.dialog.close();
    }
  });
}
