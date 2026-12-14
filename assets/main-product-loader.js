/* main-product-loader: tiny early script of the product page; the behaviour lives in main-product.js (lazy host).
   Waits for the first sign of intent inside the option picker (pointerdown, focusin, change), then import()s the host once
   from [data-main-product][data-src]. The host binds every [data-main-product] while it evaluates, so when import() resolves
   the form is already live; a change that started the load is dispatched again and handled by the host.
   A failed import re-arms the loader. Gallery or page clicks never load anything. */
const PICKER = '[data-main-product] [data-product-region="picker"]';
const INTENT_EVENTS = ['pointerdown', 'focusin', 'change'];
const listeners = new AbortController();
let isLoading = false;
let replayTarget = null; // the radio of a change that happened before the host was ready

const load = (event) => {
  const picker = event.target.closest && event.target.closest(PICKER);
  if (!picker) return;
  if (event.type === 'change') replayTarget = event.target;
  if (isLoading) return;
  isLoading = true;
  import(picker.closest('[data-main-product]').dataset.src)
    .then(() => {
      listeners.abort();
      if (replayTarget) replayTarget.dispatchEvent(new Event('change', { bubbles: true }));
    })
    .catch(() => {
      isLoading = false;
    });
};

INTENT_EVENTS.forEach((type) => document.addEventListener(type, load, { signal: listeners.signal, passive: true }));
