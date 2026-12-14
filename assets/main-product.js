/* main-product: lazy host of the product page buying form, loaded by main-product-loader.js on first intent in the picker.
   Binds every [data-main-product] (module evaluation, then shopify:section:load) with bindProductForm from product-form.js,
   imported from the same asset_url (data-product-form-src) so one module instance serves the page.
   Scope = .main-product__info: the gallery is never aria-busy. Render swaps only [data-product-region="info"|"picker"];
   17c adds "buy" (optional: hidden in the editor or absent from the response = skipped; the wallet is upgraded by importNode).
   Before binding, the host imports product-card.js (data-product-card-src, same URL as the card script so one module
   instance) when window.productCardQuickAdd is missing; a failed import leaves the normal submit. After a swap: URL gets ?variant=<id> (replaceState, other params kept) and the gallery carousel goes to
   the slide whose data-media-id equals the picker's data-featured-media-id. */
const ROOT = '[data-main-product]';
const SCOPE = '.main-product__info';
const REGIONS = ['info', 'picker', 'buy']; // 'buy' is optional
const PICKER_REGION = '[data-product-region="picker"]';
const STATUS = '[data-status]';

const firstRoot = document.querySelector(ROOT); // the loader only imports us on a page with a root
const quickAddReady = window.productCardQuickAdd ? null : import(firstRoot.dataset.productCardSrc).catch(() => {}); // failed: Add posts normally
const { bindProductForm } = await import(firstRoot.dataset.productFormSrc);
await quickAddReady;
const controllers = new WeakMap(); // root -> AbortController of its bindings

const swapRegions = (scope, html) => {
  const doc = new DOMParser().parseFromString(html, 'text/html'); // inert
  const pairs = REGIONS.map((name) => {
    const selector = `[data-product-region="${name}"]`;
    return [name, scope.querySelector(selector), doc.querySelector(selector)];
  });
  if (pairs.some(([name, current, next]) => name !== 'buy' && !(current && next))) throw new Error('product region missing');
  pairs.forEach(([, current, next]) => current && next && current.replaceWith(document.importNode(next, true)));
};

const sectionUrl = (root, optionValues) => {
  const url = new URL(root.dataset.sectionUrl, location.href);
  if (optionValues) url.searchParams.set('option_values', optionValues);
  return url.href;
};

const sayInto = (status) => (key, text) => {
  if (status) status.textContent = key ? text || status.dataset[key] || '' : '';
};

const updateUrl = (variantId) => {
  const url = new URL(location.href);
  url.searchParams.set('variant', variantId);
  history.replaceState(history.state, '', url);
};

const showMedia = (root, mediaId) => {
  const gallery = Array.from(root.querySelectorAll('carousel-slider')).find((slider) => !slider.closest('dialog'));
  const slides = gallery && gallery.slides; // undefined until the element is defined
  if (!slides || slides.length < 2 || typeof gallery.go !== 'function') return;
  const index = slides.findIndex((slide) => slide.dataset.mediaId === mediaId);
  if (index >= 0 && index !== gallery.index) gallery.go(index); // no behavior: the carousel honours reduced motion
};

const onVariantChange = (root, scope) => {
  const picker = scope.querySelector(PICKER_REGION);
  if (!picker) return;
  if (picker.dataset.variantId) updateUrl(picker.dataset.variantId);
  if (picker.dataset.featuredMediaId) showMedia(root, picker.dataset.featuredMediaId);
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
    render: (html) => swapRegions(scope, html),
    say: sayInto(scope.querySelector(STATUS))
  });
  scope.addEventListener('product-form:variant-change', () => onVariantChange(root, scope), { signal: controller.signal });
};

const unbind = (root) => {
  controllers.get(root)?.abort();
  controllers.delete(root);
};

document.querySelectorAll(ROOT).forEach(bind);
document.addEventListener('shopify:section:load', (event) => event.target.querySelectorAll(ROOT).forEach(bind));
document.addEventListener('shopify:section:unload', (event) => event.target.querySelectorAll(ROOT).forEach(unbind));
