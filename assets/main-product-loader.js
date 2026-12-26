/* main-product-loader: tiny early script of the product page; the behaviour lives in main-product.js (lazy host).
   Waits for the first sign of intent inside the option picker or the buy region (pointerdown, focusin, change), then import()s
   the host once from [data-main-product][data-src]. The host binds every [data-main-product] and loads product-card.js (the
   quick add) while it evaluates, so when import() resolves the form is live. A change that started the load is dispatched again.
   Only the LAST stepper (+/-) click made while loading is replayed: several presses on a slow load count as one step.
   A submit that arrives before that (Add pressed on the first interaction) is held, then re-sent with the same submitter;
   if the import fails the held submit goes through as a normal POST, but the loader stays armed: the next intent or submit
   tries the import again (no retry loop).
   3D models: a press on [data-model-open] marks its product-model data-state="loading" and import()s product-model.js, which
   opens every element so marked; the AR button script comes after the page load. Neither uses "listeners": it ends with the host. */
const ROOT = '[data-main-product]';
const REGIONS = '[data-product-region="picker"],[data-product-region="buy"]';
const listeners = new AbortController();
let isLoading = false;
let replayTarget = null; // the radio of a change that happened before the host was ready
let replayStepper = null; // the quantity +/- button clicked before the host was ready
let heldSubmit = null; // { form, submitter } of an Add pressed before the host was ready
let isSendingPlain = false; // true while a held submit is re-sent after a failed import, so onSubmit lets it through

const loadHost = (root) => {
  if (isLoading) return;
  isLoading = true;
  const finish = (isLoaded) => {
    const held = heldSubmit;
    isLoading = isLoaded; // a failure re-arms the next intent
    if (isLoaded) {
      listeners.abort();
      replayTarget?.dispatchEvent(new Event('change', { bubbles: true }));
      replayStepper?.click();
    }
    heldSubmit = replayTarget = replayStepper = null;
    isSendingPlain = !isLoaded;
    held?.form.requestSubmit(held.submitter);
    isSendingPlain = false;
  };
  import(root.dataset.src).then(() => finish(true), () => finish(false));
};

const onIntent = (event) => {
  const root = event.target.closest?.(REGIONS)?.closest(ROOT);
  if (!root) return;
  if (event.type === 'change') replayTarget = event.target;
  loadHost(root);
};

const onStepperClick = (event) => {
  const button = event.target.closest?.('[data-quantity-action]');
  if (isLoading && button?.closest(REGIONS)) replayStepper = button;
};

const onSubmit = (event) => {
  const form = event.target;
  const root = form.closest?.(ROOT);
  if (isSendingPlain || event.defaultPrevented || !root || !form.matches('[data-product-form]')) return;
  event.preventDefault();
  heldSubmit = { form, submitter: event.submitter };
  loadHost(root);
};

['pointerdown', 'focusin', 'change'].forEach((type) => document.addEventListener(type, onIntent, { signal: listeners.signal }));
document.addEventListener('click', onStepperClick, { signal: listeners.signal });
document.addEventListener('submit', onSubmit, { signal: listeners.signal });

let modelImportFailures = 0;

// A browser may keep a failed import: another query makes the next press a new request
const modelScriptUrl = (model) => {
  const url = new URL(model.dataset.src, location.href);
  if (modelImportFailures) url.searchParams.set('retry', modelImportFailures);
  return url.href;
};

const onModelOpen = (event) => {
  const model = event.target.closest?.('[data-model-open]')?.closest('product-model');
  if (!model || model.dataset.state === 'loading' || customElements.get('product-model')) return;
  model.dataset.state = 'loading';
  import(modelScriptUrl(model)).catch(() => {
    modelImportFailures += 1;
    model.dataset.state = 'error'; // shows the error text; the open button works again
  });
};

const loadModelAr = () => {
  const src = document.querySelector('product-model-ar')?.dataset.src;
  // Safe to ignore: the button is printed hidden and only this script shows it
  if (src && !customElements.get('product-model-ar')) import(new URL(src, location.href).href).catch(() => {});
};

document.addEventListener('click', onModelOpen);
document.addEventListener('shopify:section:load', loadModelAr);
if (document.readyState === 'complete') loadModelAr();
else window.addEventListener('load', loadModelAr, { once: true });
