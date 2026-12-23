/* cart-drawer: opens the overlay-dialog from the header cart link and restores focus on close (Esc, backdrop: overlay-dialog.js).
   The cart-update logic lives in cart-drawer-update.js (ES module), imported once on first open or first cart:refresh
   from data-update-src; attach(el, signal) returns { refresh }. A failed import is swallowed (no retry): the drawer still opens/closes.
   Until the module is attached, Enter in a quantity field is stopped here and the last one is replayed to the module.
   The import gets a full URL: the theme editor serves assets from another origin, where a classic script has no base URL.
   One instance per page (overlay-group). Listeners are removed with one AbortController on disconnect. */
if (!customElements.get('cart-drawer')) {
  const triggerSelector = '[data-cart-drawer-trigger]';

  customElements.define('cart-drawer', class CartDrawer extends HTMLElement {
    connectedCallback() {
      this.abort = new AbortController();
      const { signal } = this.abort;
      this.dialog = this.querySelector('dialog');
      if (!this.dialog) return;
      this.trigger = null;
      this.api = null;
      this.heldField = null;

      this.upgrade();
      document.addEventListener('click', (event) => {
        const trigger = event.target instanceof Element && event.target.closest(triggerSelector);
        // let modified clicks (new tab/window) keep the link behaviour
        if (!trigger || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        this.open(trigger);
      }, { signal });
      document.addEventListener('keydown', (event) => {
        if (event.key !== ' ' || event.defaultPrevented || event.repeat || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        if (!(event.target instanceof Element) || !event.target.matches(triggerSelector)) return;
        event.preventDefault(); // no page scroll; role=button activates on Space
        this.open(event.target);
      }, { signal });
      // header may be re-rendered by the theme editor: upgrade the new link
      document.addEventListener('shopify:section:load', () => this.upgrade(), { signal });
      document.addEventListener('cart:refresh', () => this.load().then((api) => api && api.refresh()), { signal });
      this.dialog.addEventListener('close', () => {
        const trigger = this.trigger;
        this.trigger = null;
        // WebKit settles focus after the close event: restore on the next task, unless another handler moved it
        setTimeout(() => {
          if (!trigger || !trigger.isConnected || this.dialog.open) return;
          const active = document.activeElement;
          if (active && active !== document.body && !this.dialog.contains(active)) return;
          trigger.focus();
        });
      }, { signal });
      this.addEventListener('keydown', (event) => this.holdEnter(event), { signal });
      // Only the Checkout button may send the drawer form. Enter in a quantity field submits with that same button
      // as submitter, so it cannot be told apart here: it is stopped on keydown (holdEnter, then the module).
      // Forms inside the app area belong to the apps and must submit normally (the target is the form, not the button).
      this.addEventListener('submit', (event) => {
        if (event.target.closest('[data-cart-apps]')) return;
        if (!event.submitter || event.submitter.name !== 'checkout') event.preventDefault();
      }, { signal });
    }

    disconnectedCallback() {
      if (this.abort) this.abort.abort();
      this.abort = null;
      this.pending = null; // a new element attaches again (module is cached by the browser)
      this.api = null;
      this.heldField = null;
      this.trigger = null;
    }

    // one import per element; failure resolves to null and is not retried
    load() {
      if (!this.pending) {
        const src = this.dataset.updateSrc;
        const signal = this.abort && this.abort.signal;
        this.pending = src && signal
          ? import(new URL(src, location.href))
            .then((mod) => (signal.aborted ? null : mod.attach(this, signal)))
            // safe to ignore: open/close, remove links and Checkout (posts the typed quantities) still work;
            // the +/- buttons and the cart:refresh redraw do not run
            .catch(() => null)
            .then((api) => (signal.aborted ? null : this.replayHeld(api)))
          : Promise.resolve(null);
      }
      return this.pending;
    }

    // native Enter would send the form to checkout while the module (which handles it) is not listening yet
    holdEnter(event) {
      const field = event.target;
      if (this.api || event.key !== 'Enter' || !field.matches('[data-quantity-field]') || field.closest('[data-cart-apps]')) return;
      event.preventDefault();
      this.heldField = field; // only the latest is kept; its value is read when it is replayed
      this.load();
    }

    // from here the loader stands aside; a failed import (api null) replays nothing and keeps blocking Enter
    replayHeld(api) {
      this.api = api;
      const field = this.heldField;
      this.heldField = null;
      if (api && field && field.isConnected) field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
      return api;
    }

    upgrade() {
      for (const link of document.querySelectorAll(triggerSelector)) {
        link.setAttribute('role', 'button');
        link.setAttribute('aria-haspopup', 'dialog');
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
