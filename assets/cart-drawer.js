/* cart-drawer: opens the overlay-dialog from the header cart link. Closing, Esc, backdrop: overlay-dialog.js.
   One instance per page (overlay-group).
   Document listeners are bound per instance and removed with one AbortController on disconnect. */
if (!customElements.get('cart-drawer')) {
  const triggerSelector = '[data-cart-drawer-trigger]';

  customElements.define('cart-drawer', class CartDrawer extends HTMLElement {
    connectedCallback() {
      this.abort = new AbortController();
      const { signal } = this.abort;
      this.dialog = this.querySelector('dialog');
      if (!this.dialog) return;
      this.trigger = null;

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
      document.addEventListener('cart:refresh', () => this.refresh(), { signal });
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
    }

    disconnectedCallback() {
      if (this.abort) this.abort.abort();
      this.abort = null;
      this.trigger = null;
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
    }

    close() {
      if (this.dialog && this.dialog.open) this.dialog.close();
    }

    // hook for Task.03b (re-render from the Cart API)
    refresh() {}
  });
}
