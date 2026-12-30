/* search-drawer: opens from the header search link and restores focus on close; imports search-drawer-results.js once on first open (no retry).
   The import needs a full URL (the theme editor serves assets from another origin); in the editor the drawer is open while its section is selected. */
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
        this.open(t);
      };
      document.addEventListener('click', on, { signal });
      document.addEventListener('keydown', on, { signal });
      document.addEventListener('shopify:section:load', () => this.upgrade(), { signal });
      document.addEventListener('shopify:section:select', (e) => { if (e.detail.sectionId === this.dataset.sectionId) this.open(); }, { signal });
      document.addEventListener('shopify:section:deselect', (e) => { if (e.detail.sectionId === this.dataset.sectionId) this.close(); }, { signal });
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

    open(trigger = null) {
      if (this.dialog.open) return;
      this.trigger = trigger;
      this.dialog.showModal();
      if (this.pending) return;
      const { signal } = this.abort;
      const src = this.dataset.resultsSrc;
      // safe to ignore a failed import: Enter still sends the form to the search page
      this.pending = src ? import(new URL(src, location.href)).then((m) => signal.aborted || m.attach(this, signal)).catch(() => 0) : 1;
    }

    close() {
      if (this.dialog.open) this.dialog.close();
    }

    upgrade() {
      for (const l of document.querySelectorAll(sel)) {
        l.setAttribute('role', 'button');
        l.setAttribute('aria-haspopup', 'dialog');
      }
    }
  });
}
