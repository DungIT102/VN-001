/* newsletter-popup: timed open, dismiss memory (localStorage), theme editor select/deselect. No fetch. */
(() => {
  const nlStore = (k, v) => {
    try {
      k = 'stf-newsletter-' + k;
      return v ? localStorage.setItem(k, v) : localStorage.getItem(k);
    } catch {}
  };

  customElements.get('newsletter-popup') || customElements.define('newsletter-popup', class extends HTMLElement {
    connectedCallback() {
      const d = (this.d = this.querySelector('dialog'));
      const { designMode, showOnce, sectionId, delay, posted } = this.dataset;
      const signal = (this.ac = new AbortController()).signal;
      if (designMode == 'true') {
        ['select', 'deselect'].forEach((t) => document.addEventListener('shopify:section:' + t, (e) => {
          e.detail.sectionId == sectionId && (t == 'select' ? this.openNow() : d.close());
        }, { signal }));
        return;
      }
      const other = posted && location.hash && location.hash != '#NewsletterPopup-Form';
      if (posted) {
        posted == 'success' && nlStore('subscribed', 1);
        d.removeAttribute('open');
        if (other) return;
        d.showModal();
      }
      d.addEventListener('close', () => showOnce == 'true' && nlStore('dismissed', Date.now() + 2592e6), { signal });
      const go = () => (this.t = setTimeout(() => this.tryOpen(), delay * 1000));
      if (posted) return;
      document.readyState == 'complete' ? go() : addEventListener('load', go, { signal, once: true });
    }

    disconnectedCallback() {
      clearTimeout(this.t);
      this.ac.abort();
    }

    tryOpen() {
      const wait = (type, capture) => document.addEventListener(type, () => setTimeout(() => this.tryOpen()), { signal: this.ac.signal, once: true, capture });
      if (this.dataset.showOnce == 'true' && (nlStore('subscribed') || nlStore('dismissed') > Date.now())) return;
      if (document.querySelector('dialog:modal')) wait('close', true);
      else if (document.activeElement?.matches('input,textarea,select')) wait('focusout');
      else this.openNow();
    }

    openNow() {
      clearTimeout(this.t);
      this.isConnected && (this.d.open || this.d.showModal());
    }
  });
})();
