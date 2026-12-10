/* quick-view (Task.03a/03b): loaded on demand by product-card.js (import of [data-quick-view-root][data-quick-view-src]).
   prefetch(link): cache the product HTML by URL. open(link, detail): fetch -> render into [data-quick-view-content] -> showModal().
   While open, delegated listeners on the content handle: option change (re-fetch with option_values, markup comes from the server),
   quantity stepper, and submit (Add to cart goes through window.productCardQuickAdd from product-card.js; Buy it now and a page
   without cart-drawer submit normally). Failure to open falls back to following the link. Loading and error states: Task.04. */
const SECTION_ID = 'quick-view';
const OPTION_INPUTS = 'input[name^="quick-view-option-"]';
const QUANTITY_FIELD = '[data-quantity-field]';
const BUY_NOW_BUTTON_NAME = 'return_to';
const cache = new Map();
// the theme editor re-renders sections: prefetched markup may be outdated
document.addEventListener('shopify:section:load', () => cache.clear());
document.addEventListener('shopify:section:unload', () => cache.clear());

const sectionUrl = (href, optionValues) => {
  const url = new URL(href, location.href);
  url.searchParams.set('section_id', SECTION_ID);
  if (optionValues) {
    url.searchParams.delete('variant'); // option_values must decide the variant
    url.searchParams.set('option_values', optionValues);
  }
  return url.href;
};

const fetchHtml = (url, signal) =>
  fetch(url, { credentials: 'same-origin', signal }).then((res) => (res.ok ? res.text() : Promise.reject(new Error(res.status))));

export const prefetch = (link) => {
  const url = sectionUrl(link.href);
  if (!cache.has(url)) {
    const request = fetchHtml(url).catch((error) => {
      cache.delete(url);
      throw error;
    });
    request.catch(() => {});
    cache.set(url, request);
  }
  return cache.get(url);
};

/* ---- render: markup always comes from the server response ---- */

const parseSection = (html) => {
  const doc = new DOMParser().parseFromString(html, 'text/html'); // inert: its scripts never run
  const product = doc.querySelector('.quick-view');
  const title = product && product.querySelector('[id^="QuickViewTitle-"]');
  if (!title) throw new Error('quick view markup missing');
  product.removeAttribute('data-quick-view-content');
  return { doc, product, title };
};

const installStyle = (root, doc) => {
  const css = doc.querySelector('style[data-section-stylesheet]');
  const old = root.querySelector('style[data-section-stylesheet]');
  if (!css || (old && old.textContent === css.textContent)) return;
  const style = document.createElement('style');
  style.setAttribute('data-section-stylesheet', '');
  style.textContent = css.textContent;
  if (old) old.replaceWith(style);
  else root.prepend(style);
};

const loadCarousel = (doc) => {
  const script = doc.querySelector('script[src*="carousel-slider"]');
  if (script && !customElements.get('carousel-slider')) import(script.src).catch(() => {});
};

const render = (ctx, html) => {
  const { doc, product, title } = parseSection(html);
  ctx.content.replaceChildren(document.importNode(product, true));
  installStyle(ctx.root, doc);
  loadCarousel(doc);
  return title.id;
};

/* ---- variant ---- */

const selectedOptionValues = (content) => Array.from(content.querySelectorAll(OPTION_INPUTS + ':checked'), (radio) => radio.value).join(',');

const changeVariant = (ctx, radio) => {
  if (ctx.pending) ctx.pending.abort(); // quick changes: only the last response is applied
  const pending = (ctx.pending = new AbortController());
  const settle = () => {
    if (ctx.pending === pending) ctx.pending = null; // submit is blocked only while a response is awaited
  };
  fetchHtml(sectionUrl(ctx.link.href, selectedOptionValues(ctx.content)), pending.signal)
    .then((html) => {
      if (pending.signal.aborted) return;
      const keptQuantity = ctx.content.querySelector(QUANTITY_FIELD)?.value; // read late: the stepper may have moved meanwhile
      render(ctx, html);
      restoreQuantity(ctx.content.querySelector(QUANTITY_FIELD), keptQuantity);
      const same = document.getElementById(radio.id); // ids are positional, so the same radio exists in the new markup
      if (same) same.focus();
      settle();
    })
    .catch(settle); // Task.04: error status; the previous content stays usable
};

const restoreQuantity = (field, value) => {
  if (!field || !value) return;
  const max = parseInt(field.max, 10);
  field.value = max > 0 ? Math.min(max, value) : value;
};

/* ---- stepper ---- */

const stepQuantity = (button) => {
  const field = button.closest('[data-quantity-input]')?.querySelector(QUANTITY_FIELD);
  if (!field) return;
  const min = parseInt(field.min, 10) || 1;
  const max = parseInt(field.max, 10);
  const step = button.dataset.quantityAction === 'increase' ? 1 : -1;
  const next = Math.max(min, (parseInt(field.value, 10) || min) + step);
  field.value = max > 0 ? Math.min(max, next) : next;
};

/* ---- cart ---- */

const submitForm = (ctx, event) => {
  const form = event.target;
  const quickAdd = window.productCardQuickAdd;
  if (!form.matches('[data-quick-view-form]')) return;
  if (ctx.pending || ctx.adding) { // the variant id is stale, or a POST is running (also stops Buy it now)
    event.preventDefault(); // Task.04: tell the user why nothing happened
    return;
  }
  if ((event.submitter && event.submitter.name === BUY_NOW_BUTTON_NAME) || !quickAdd || !quickAdd.drawer()) return; // normal submit
  event.preventDefault();
  ctx.adding = true;
  quickAdd
    .add(form.action + '.js', new FormData(form), ctx.link, () => {
      cache.clear(); // stock changed: prefetched markup is stale
      ctx.dialog.close();
    })
    .catch(() => {}) // Task.04: error status in [data-quick-view-status]
    .finally(() => {
      ctx.adding = false;
    });
};

// the option radios sit inside the cart form; keep them out of every submission
const dropOptionFields = (event) => {
  Array.from(event.formData.keys())
    .filter((key) => key.startsWith('quick-view-option-'))
    .forEach((key) => event.formData.delete(key));
};

const bindContent = (ctx, signal) => {
  const { content } = ctx;
  content.addEventListener('change', (event) => event.target.matches(OPTION_INPUTS) && changeVariant(ctx, event.target), { signal });
  content.addEventListener('click', (event) => {
    const button = event.target.closest('[data-quantity-action]');
    if (button) stepQuantity(button);
  }, { signal });
  content.addEventListener('submit', (event) => submitForm(ctx, event), { signal });
  content.addEventListener('formdata', dropOptionFields, { signal });
};

/* ---- open / close ---- */

let session = null; // { controller } of the open dialog: one at a time

export const open = (link, detail) => {
  const root = document.querySelector('[data-quick-view-root]');
  const dialog = root && root.querySelector('dialog');
  const content = root && root.querySelector('[data-quick-view-content]');
  if (!dialog || !content) return location.assign(link.href);
  if (session) {
    session.controller.abort();
    session.link.removeAttribute('aria-busy'); // its finally no longer does, once aborted
  }
  const controller = new AbortController();
  const ctx = { root, dialog, content, link, pending: null, adding: false };
  session = { controller, link };
  link.setAttribute('aria-busy', 'true');
  return prefetch(link)
    .then((html) => {
      if (controller.signal.aborted) return;
      dialog.setAttribute('aria-labelledby', render(ctx, html));
      bindContent(ctx, controller.signal);
      dialog.addEventListener(
        'overlay:close',
        () => {
          controller.abort();
          if (ctx.pending) ctx.pending.abort();
          if (session && session.controller === controller) session = null;
          dialog.setAttribute('aria-labelledby', dialog.id + '-title');
          if (link.isConnected) link.focus(detail > 0 ? { focusVisible: false } : undefined);
        },
        { once: true, signal: controller.signal }
      );
      if (!dialog.open) dialog.showModal();
    })
    .catch(() => {
      if (!controller.signal.aborted) location.assign(link.href);
    })
    .finally(() => {
      if (!controller.signal.aborted) link.removeAttribute('aria-busy');
    });
};
