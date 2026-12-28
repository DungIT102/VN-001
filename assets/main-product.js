/* main-product: lazy host of a product buying form (product page, featured product), loaded by main-product-loader.js on
   first intent in the picker.
   Binds every [data-main-product] (module evaluation, then shopify:section:load) with bindProductForm from product-form.js,
   imported from the same asset_url (data-product-form-src) so one module instance serves the page.
   Scope = the info column ([data-product-info], or .main-product__info): the gallery is never aria-busy. Render swaps only [data-product-region="info"|"picker"|
   "buy"|"pickup"|"sticky"]. Only "picker" is required, as every swap starts there; the others are blocks the merchant can
   move, hide or remove (the wallet is upgraded by importNode). There can be several "info" (vendor, badges, title, price,
   stock) and "pickup": the n-th on the page takes the n-th of the response, so the server prints them for every variant. One
   absent from the response is left as it is, except a "pickup", which is emptied (tag and attributes kept). When a variant
   change ends on a sold-out "buy" region (data-sold-out), [data-status] says data-soldout.
   Buying form: apps (subscriptions, bundles) bind to the <form> of the first load and add hidden fields to it, so that element
   is kept for the life of the page: a swap gives it the content of the server's new form and puts the app's fields back
   (appFields); its attributes stay, they never depend on the variant and an app may have marked them. The
   server prints the form for a sold-out variant too (in a hidden wrapper when "Notify me" replaces it), so it is there from
   the first load. Once a swap is over (quantity, focus and URL included), "change" is fired on its variant id field, the
   signal apps wait for; no theme listener reacts to that field.
   Gallery: the server filters the media by colour and lists the ids shown in data-media-key on .product-media. Another key =
   the whole block is replaced in the same task as the regions (the new carousel-slider sets itself up, the old one cleans up
   on disconnect); same key (another size) = not touched; no block here or in the response = skipped.
   Before binding, the host imports product-card.js (data-product-card-src, same URL as the card script so one module
   instance) when window.productCardQuickAdd is missing; it is tried twice, then Add is a normal submit. When this file was
   itself imported with ?retry=<n> its imports carry it too: a browser may keep the failed one that broke the first try.
   After a swap: URL gets ?variant=<id> (replaceState, other params kept), unless the root has data-keep-url: its product is
   not the one the address is about. */
const ROOT = '[data-main-product]';
const SCOPE = '[data-product-info], .main-product__info';
const REGIONS = ['info', 'picker', 'buy', 'pickup', 'sticky'];
const REQUIRED_REGIONS = ['picker'];
const SOLD_OUT_REGION = '[data-product-region="buy"][data-sold-out]';
const FORM = '[data-product-form]';
const HIDDEN_FIELDS = 'input[type="hidden"][name]';
const VARIANT_ID_NAME = 'id';
const VARIANT_ID_FIELD = `[data-product-region="buy"] ${FORM} [name="${VARIANT_ID_NAME}"]`;
const PICKER_REGION = '[data-product-region="picker"]';
const GALLERY = '.product-media';
const STATUS = '[data-status]';

const firstRoot = document.querySelector(ROOT); // the loader only imports us on a page with a root
const ownRetry = Number(new URL(import.meta.url).searchParams.get('retry'));
const retryUrl = (src, retry) => {
  const url = new URL(src, location.href);
  if (retry) url.searchParams.set('retry', retry);
  return url.href;
};
const importQuickAdd = (src) => import(retryUrl(src, ownRetry))
  .catch(() => import(retryUrl(src, ownRetry + 1)))
  .catch(() => {}); // failed twice: Add posts normally
const quickAddReady = window.productCardQuickAdd ? null : importQuickAdd(firstRoot.dataset.productCardSrc);
const { bindProductForm } = await import(retryUrl(firstRoot.dataset.productFormSrc, ownRetry));
await quickAddReady;
const controllers = new WeakMap(); // root -> AbortController of its bindings
const buyForms = new WeakMap(); // root -> its buying <form>, also when a region came without one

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

// Hidden fields an app added: the server prints no hidden field of that name. The variant id is named apart because the
// form of a combination that does not exist has none: the old one must not come back as an app field.
const appFields = (form, serverForm) => {
  const hiddenFields = (owner) => Array.from(owner.querySelectorAll(HIDDEN_FIELDS));
  const serverNames = new Set([VARIANT_ID_NAME, ...hiddenFields(serverForm).map((field) => field.name)]);
  return hiddenFields(form).filter((field) => !serverNames.has(field.name));
};

// Puts the page's own form in place of the one in the new region, which is still out of the document: the wallet in its
// new content connects once, with the region
const keepForm = (root, currentRegion, nextRegion) => {
  const form = currentRegion.querySelector(FORM) || buyForms.get(root);
  if (!form) return; // no form in the page yet: the server's one becomes the page's own
  buyForms.set(root, form);
  const serverForm = nextRegion.querySelector(FORM);
  if (!serverForm) return;
  const fields = appFields(form, serverForm);
  serverForm.replaceWith(form);
  form.replaceChildren(...serverForm.childNodes, ...fields);
};

const swapRegion = (root, current, next) => {
  const region = document.importNode(next, true);
  if (region.dataset.productRegion === 'buy') keepForm(root, current, region);
  current.replaceWith(region);
};

const swapRegions = (root, scope, html) => {
  const doc = new DOMParser().parseFromString(html, 'text/html'); // inert
  // parsed without scripting, <noscript> holds real elements: its variant select would post a second id
  doc.querySelectorAll('noscript').forEach((fallback) => fallback.remove());
  const pairs = REGIONS.flatMap((name) => {
    const selector = `[data-product-region="${name}"]`;
    const current = Array.from(scope.querySelectorAll(selector));
    const next = doc.querySelectorAll(selector);
    if (REQUIRED_REGIONS.includes(name) && !(current.length && next.length)) throw new Error('product region missing');
    return current.map((region, index) => [region, next[index]]);
  });
  pairs.forEach(([current, next]) => {
    if (next) swapRegion(root, current, next);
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

const onVariantChange = (root, scope) => {
  const variantId = scope.querySelector(PICKER_REGION)?.dataset.variantId;
  if (variantId && !root.hasAttribute('data-keep-url')) updateUrl(variantId);
  // last, so an app reading the page or the URL finds the new variant, sold out or not; a combination that does not exist
  // has no id field
  scope.querySelector(VARIANT_ID_FIELD)?.dispatchEvent(new Event('change', { bubbles: true }));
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
  scope.addEventListener('product-form:variant-change', () => onVariantChange(root, scope), { signal: controller.signal });
};

const unbind = (root) => {
  controllers.get(root)?.abort();
  controllers.delete(root);
  buyForms.delete(root);
};

document.querySelectorAll(ROOT).forEach(bind);
document.addEventListener('shopify:section:load', (event) => event.target.querySelectorAll(ROOT).forEach(bind));
document.addEventListener('shopify:section:unload', (event) => event.target.querySelectorAll(ROOT).forEach(unbind));
