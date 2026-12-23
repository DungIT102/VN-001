/* search-drawer: opens the overlay-dialog from the header search link (Esc/backdrop: overlay-dialog.js); restores focus to the link on close.
   search-drawer-results.js (ES module, data-results-src) is imported once on first open; failure is swallowed (no retry).
   The import gets a full URL: the theme editor serves assets from another origin, where a classic script has no base URL. */
if (!customElements.get('search-drawer')) {
  const sel = '[data-search-drawer-trigger]';

  customElements.define('search-drawer', class extends HTMLElement {
    connectedCallback() {
      this.abort = new AbortController();
      const { signal } = this.abort;
      const d = this.dialog = this.querySelector('dialog');
      if (!d) return;
      this.upgrade();
      // click (any key activation of a link) and Space (role=button); modified clicks keep the link behaviour
      const on = (e) => {
        const t = e.target instanceof Element && e.target.closest(sel);
        if (!t || e.defaultPrevented || e.button || e.repeat || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        if (e.type === 'keydown' && e.key !== ' ') return;
        e.preventDefault();
        if (d.open) return;
        this.trigger = t;
        d.showModal();
        if (!this.pending) {
          const src = this.dataset.resultsSrc;
          this.pending = src ? import(new URL(src, location.href)).then((m) => signal.aborted || m.attach(this, signal)).catch(() => 0) : 1;
        }
      };
      document.addEventListener('click', on, { signal });
      document.addEventListener('keydown', on, { signal });
      document.addEventListener('shopify:section:load', () => this.upgrade(), { signal });
      d.addEventListener('close', () => {
        const t = this.trigger;
        this.trigger = null;
        setTimeout(() => {
          const a = document.activeElement;
          if (t && t.isConnected && !d.open && (!a || a === document.body || d.contains(a))) t.focus();
        });
      }, { signal });
    }

    disconnectedCallback() {
      if (this.abort) this.abort.abort();
      this.abort = this.pending = this.trigger = null;
    }

    upgrade() {
      for (const l of document.querySelectorAll(sel)) {
        l.setAttribute('role', 'button');
        l.setAttribute('aria-haspopup', 'dialog');
      }
    }
  });
}
