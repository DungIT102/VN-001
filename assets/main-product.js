/* main-product: lazy host of the product page buying form, loaded by main-product-loader.js on first intent in the picker.
   Binds every [data-main-product] (module evaluation, then shopify:section:load) with bindProductForm from product-form.js,
   imported from the same asset_url (data-product-form-src) so one module instance serves the page.
   Scope = .main-product__info: the gallery is never aria-busy. Render swaps only [data-product-region="info"|"picker"|
   "buy"|"pickup"|"sticky"]. "buy", "pickup" and "sticky" (sticky buy bar) are optional (hidden in the editor or turned off =
   not there to swap; the wallet is upgraded by importNode). A "buy" or "sticky" absent from the response is left as it is.
   Several "pickup" blocks are swapped in document order;
   one with no counterpart in the response is emptied (tag and attributes kept). When a variant change ends on a
   sold-out "buy" region (data-sold-out), [data-status] says data-soldout.
   Gallery: the server filters the media by colour and lists the ids shown in data-media-key on .product-media. Another key =
   the whole block is replaced in the same task as the regions (the new carousel-slider sets itself up, the old one cleans up
   on disconnect); same key (another size) = not touched; no block here or in the response = skipped.
   Before binding, the host imports product-card.js (data-product-card-src, same URL as the card script so one module
   instance) when window.productCardQuickAdd is missing; a failed import leaves the normal submit. After a swap: URL gets ?variant=<id>
   (replaceState, other params kept). */
const ROOT = '[data-main-product]';
const SCOPE = '.main-product__info';
const REGIONS = ['info', 'picker', 'buy', 'pickup', 'sticky'];
const REQUIRED_REGIONS = ['info', 'picker'];
const SOLD_OUT_REGION = '[data-product-region="buy"][data-sold-out]';
const PICKER_REGION = '[data-product-region="picker"]';
const GALLERY = '.product-media';
const STATUS = '[data-status]';

const firstRoot = document.querySelector(ROOT); // the loader only imports us on a page with a root
const quickAddReady = window.productCardQuickAdd ? null : import(firstRoot.dataset.productCardSrc).catch(() => {}); // failed: Add posts normally
const { bindProductForm } = await import(firstRoot.dataset.productFormSrc);
await quickAddReady;
const controllers = new WeakMap(); // root -> AbortController of its bindings

// A gallery of one media ships no carousel script, and the page may have started with one
const loadCarousel = (gallery) => {
  const script = gallery.querySelector('script[src*="carousel-slider"]');
  if (script && !customElements.get('carousel-slider')) import(script.src).catch(() => {});
};

const swapGallery = (root, doc) => {
  const current = root.querySelector(GALLERY);
  const next = doc.querySelector(GALLERY);
  if (!current || !next || current.dataset.mediaKey === next.dataset.mediaKey) return;
  current.replaceWith(document.importNode(next, true));
  loadCarousel(next);
};

const swapRegions = (root, scope, html) => {
  const doc = new DOMParser().parseFromString(html, 'text/html'); // inert
  const pairs = REGIONS.flatMap((name) => {
    const selector = `[data-product-region="${name}"]`;
    const current = Array.from(scope.querySelectorAll(selector));
    const next = doc.querySelectorAll(selector);
    if (REQUIRED_REGIONS.includes(name) && !(current.length && next.length)) throw new Error('product region missing');
    return current.map((region, index) => [region, next[index]]);
  });
  pairs.forEach(([current, next]) => {
    if (next) current.replaceWith(document.importNode(next, true));
    else if (current.dataset.productRegion === 'pickup') current.replaceChildren(); // no answer beats the previous variant's
  });
  swapGallery(root, doc);
};

const sectionUrl = (root, optionValues) => {
  const url = new URL(root.dataset.sectionUrl, location.href);
  if (optionValues) url.searchParams.set('option_values', optionValues);
  return url.href;
};

// A cleared status (variant swap done) on a sold-out variant says so: nothing else announces that Add to cart is gone
const sayInto = (scope) => {
  const status = scope.querySelector(STATUS);
  return (key, text) => {
    if (!status) return;
    const shown = key || (scope.querySelector(SOLD_OUT_REGION) ? 'soldout' : '');
    status.textContent = shown ? text || status.dataset[shown] || '' : '';
  };
};

const updateUrl = (variantId) => {
  const url = new URL(location.href);
  url.searchParams.set('variant', variantId);
  history.replaceState(history.state, '', url);
};

const onVariantChange = (scope) => {
  const variantId = scope.querySelector(PICKER_REGION)?.dataset.variantId;
  if (variantId) updateUrl(variantId);
};

const bind = (root) => {
  const scope = root.querySelector(SCOPE);
  if (!scope) return;
  if (controllers.has(root)) controllers.get(root).abort();
  const controller = new AbortController();
  controllers.set(root, controller);
  bindProductForm(scope, {
    signal: controller.signal,
    sectionUrl: (optionValues) => sectionUrl(root, optionValues),
    render: (html) => swapRegions(root, scope, html),
    say: sayInto(scope)
  });
  scope.addEventListener('product-form:variant-change', () => onVariantChange(scope), { signal: controller.signal });
};

const unbind = (root) => {
  controllers.get(root)?.abort();
  controllers.delete(root);
};

document.querySelectorAll(ROOT).forEach(bind);
document.addEventListener('shopify:section:load', (event) => event.target.querySelectorAll(ROOT).forEach(bind));
document.addEventListener('shopify:section:unload', (event) => event.target.querySelectorAll(ROOT).forEach(unbind));
