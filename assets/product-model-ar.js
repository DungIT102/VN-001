/* product-model-ar: "View in your space" button. Imported after the page load by main-product-loader.js.
   Shopify's AR library is requested only where it can work: iOS (rel="ar") or Android. The button is printed hidden and shows
   once the library says AR is enabled, so any failure simply leaves it hidden.
   A press opens the model being looked at (current slide; in the static grid, the one on screen), else the first one shown.
   Contract with <carousel-slider> (carousel-slider.js): reads its public "isStatic" (every slide shown at once, no current one),
   "slides" and "index". Renaming one of them breaks the choice of model here. */
const XR_FEATURE = { name: 'shopify-xr', version: '1.0' };
const XR_READY = 'shopify_xr_initialized';

let xrReady = null; // one load shared by every button of the page; resolves to true when window.ShopifyXR can be called

const canTryAr = () => document.createElement('a').relList.supports('ar') || /android/i.test(navigator.userAgent);

// An app may have loaded the library already: its event is then past. A plain queue function in its place does not count
const hasXr = () => typeof window.ShopifyXR?.addModels === 'function';

// onLoad comes before window.ShopifyXR exists, so the event of the library is the signal
const loadXr = () => {
  xrReady ??= new Promise((resolve) => {
    if (hasXr()) {
      resolve(true);
      return;
    }
    document.addEventListener(XR_READY, () => resolve(hasXr()), { once: true });
    window.Shopify?.loadFeatures?.([{ ...XR_FEATURE, onLoad: (error) => error && resolve(false) }]);
  });
  return xrReady;
};

// The library tells whether the device has AR only in its event, or by uncovering the elements it can serve: ask with one
const canLaunch = (host, model) => {
  const probe = document.createElement('span');
  probe.hidden = true;
  probe.dataset.shopifyXr = '';
  probe.dataset.shopifyXrHidden = '';
  probe.setAttribute('data-shopify-model3d-id', model.id);
  host.append(probe);
  window.ShopifyXR.setupXRElements();
  probe.remove();
  return !('shopifyXrHidden' in probe.dataset);
};

const isOnScreen = (element) => {
  const box = element.getBoundingClientRect();
  return box.bottom > 0 && box.top < window.innerHeight;
};

if (!customElements.get('product-model-ar')) {
  customElements.define('product-model-ar', class ProductModelAr extends HTMLElement {
    connectedCallback() {
      this.listeners = new AbortController();
      const { signal } = this.listeners;
      this.button = this.querySelector('[data-model-ar]');
      this.button?.addEventListener('click', () => this.launch(), { signal });
      if (this.button && canTryAr()) this.enable(signal);
    }

    disconnectedCallback() {
      this.listeners.abort();
    }

    async enable(signal) {
      const isReady = await loadXr();
      if (!isReady || signal.aborted) return;
      this.models = JSON.parse(this.dataset.models);
      window.ShopifyXR.addModels(this.models);
      this.button.hidden = !canLaunch(this, this.models[0]);
    }

    launch() {
      const mediaId = this.currentMediaId();
      const model = this.models.find(({ id }) => String(id) === mediaId) ?? this.models[0];
      window.ShopifyXR.launchXR({ model3dId: model.id, title: this.dataset.title });
    }

    // The gallery is the parent of this element; its first carousel is the frame, the zoom dialog comes after
    currentMediaId() {
      const carousel = this.parentElement.querySelector('carousel-slider');
      const shown = Array.from(carousel?.querySelectorAll('product-model') ?? []);
      const slide = carousel?.isStatic ? null : carousel?.slides?.[carousel.index];
      const current = slide ? shown.find((model) => slide.contains(model)) : shown.find(isOnScreen);
      return (current ?? shown[0])?.dataset.mediaId;
    }
  });
}
