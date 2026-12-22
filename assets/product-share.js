/* product-share: Share button of the product page. A click opens the device share sheet; without one (or when it fails) the
   link is copied and [data-share-status] shows data-copied or data-failed. The variant comes from the page address
   (?variant=, written by main-product.js), which is right for a sold-out variant too; other parameters are never shared. */
const ANNOUNCE_DELAY_MS = 100; // the live region has to be seen empty first, or a repeated message is not read again

class ProductShare extends HTMLElement {
  connectedCallback() {
    this.controller = new AbortController();
    this.querySelector('button')?.addEventListener('click', () => this.share(), { signal: this.controller.signal });
  }

  disconnectedCallback() {
    this.controller.abort();
    clearTimeout(this.announceTimer);
  }

  get variantUrl() {
    const url = new URL(this.dataset.shareUrl, location.href);
    const variantId = new URLSearchParams(location.search).get('variant');
    if (/^\d+$/.test(variantId)) url.searchParams.set('variant', variantId); // a mistyped address keeps the server's variant
    return url.href;
  }

  async share() {
    if (this.isSharing) return; // a second call while the sheet is open would fail and copy behind it
    this.isSharing = true;
    this.announce('');
    const outcome = await this.deliver(this.variantUrl);
    this.isSharing = false;
    this.announce(outcome);
  }

  // Resolves to the status key to show: '' when the share sheet handled it, or the customer closed it
  async deliver(url) {
    if (navigator.share) {
      try {
        await navigator.share({ title: this.dataset.shareTitle, url });
        return '';
      } catch (error) {
        if (error.name === 'AbortError') return '';
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      return 'copied';
    } catch {
      return 'failed';
    }
  }

  announce(key) {
    const status = this.querySelector('[data-share-status]');
    if (!status) return;
    clearTimeout(this.announceTimer);
    status.textContent = '';
    if (key && this.isConnected) {
      this.announceTimer = setTimeout(() => (status.textContent = status.dataset[key]), ANNOUNCE_DELAY_MS);
    }
  }
}

if (!customElements.get('product-share')) customElements.define('product-share', ProductShare);
