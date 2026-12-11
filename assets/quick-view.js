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

// status text and its state flag; no key clears both. Texts come from data-* rendered by the server
const say = (ctx, key, text) => {
  const { status } = ctx;
  if (!status) return;
  status.textContent = key ? text || status.dataset[key] || '' : '';
  if (key) status.setAttribute('data-state', key);
  else status.removeAttribute('data-state');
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

const checkedIds = (content) => Array.from(content.querySelectorAll(OPTION_INPUTS + ':checked'), (radio) => radio.id);

const restoreChecked = (ctx) => ctx.committedIds.forEach((id) => {
  const radio = document.getElementById(id);
  if (radio) radio.checked = true;
});

const changeVariant = (ctx, radio) => {
  if (ctx.pending) ctx.pending.abort(); // quick changes: only the last response is applied
  const pending = (ctx.pending = new AbortController());
  const settle = () => {
    if (ctx.pending !== pending) return; // a newer change owns the busy state
    ctx.pending = null; // submit is blocked only while a response is awaited
    ctx.content.removeAttribute('aria-busy');
  };
  ctx.content.setAttribute('aria-busy', 'true');
  say(ctx, 'loading');
  fetchHtml(sectionUrl(ctx.link.href, selectedOptionValues(ctx.content)), pending.signal)
    .then((html) => {
      if (pending.signal.aborted) return;
      const keptQuantity = ctx.content.querySelector(QUANTITY_FIELD)?.value; // read late: the stepper may have moved meanwhile
      render(ctx, html);
      ctx.committedIds = checkedIds(ctx.content);
      restoreQuantity(ctx.content.querySelector(QUANTITY_FIELD), keptQuantity);
      const same = document.getElementById(radio.id); // ids are positional, so the same radio exists in the new markup
      if (same) same.focus();
      say(ctx);
      settle();
    })
    .catch(() => {
      if (pending.signal.aborted) return;
      restoreChecked(ctx); // the previous content stays usable and shows the last good choice
      say(ctx, 'error');
      settle();
    });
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
    event.preventDefault();
    say(ctx, ctx.adding ? 'adding' : 'loading'); // the user hears why nothing happened
    return;
  }
  if ((event.submitter && event.submitter.name === BUY_NOW_BUTTON_NAME) || !quickAdd || !quickAdd.drawer()) return; // normal submit
  event.preventDefault();
  const button = form.querySelector('[type="submit"]:not([name="' + BUY_NOW_BUTTON_NAME + '"])');
  const setAdding = (isAdding) => {
    ctx.adding = isAdding;
    if (!button) return;
    button.toggleAttribute('data-loading', isAdding);
    if (isAdding) button.setAttribute('aria-disabled', 'true'); // aria-disabled keeps focus on the button
    else button.removeAttribute('aria-disabled');
  };
  setAdding(true);
  say(ctx, 'adding');
  quickAdd
    .add(form.action + '.js', new FormData(form), ctx.link, () => {
      cache.clear(); // stock changed: prefetched markup is stale
      ctx.dialog.close();
    })
    .catch((error) => {
      if (ctx.dialog.open) say(ctx, 'failed', error && error.description); // dialog stays open, Add stays usable
    })
    .finally(() => setAdding(false));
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

let session = null; // { controller, link, ctx } of the open dialog: one at a time

const endSession = (current) => {
  current.controller.abort();
  if (current.ctx.pending) current.ctx.pending.abort();
  current.link.removeAttribute('aria-busy'); // its finally no longer does, once aborted
};

export const open = (link, detail) => {
  const root = document.querySelector('[data-quick-view-root]');
  const dialog = root && root.querySelector('dialog');
  const content = root && root.querySelector('[data-quick-view-content]');
  if (!dialog || !content) return location.assign(link.href);
  if (link.hasAttribute('aria-busy')) return; // repeated clicks while loading: one request, one opening
  if (session) endSession(session);
  const controller = new AbortController();
  const ctx = { root, dialog, content, link, status: root.querySelector('[data-quick-view-status]'), pending: null, adding: false, committedIds: [] };
  session = { controller, link, ctx };
  say(ctx);
  link.setAttribute('aria-busy', 'true'); // the dialog is still closed: its status region is not announced yet
  return prefetch(link)
    .then((html) => {
      if (controller.signal.aborted) return;
      dialog.setAttribute('aria-labelledby', render(ctx, html));
      ctx.committedIds = checkedIds(content);
      bindContent(ctx, controller.signal);
      dialog.addEventListener(
        'overlay:close',
        () => {
          controller.abort();
          if (ctx.pending) ctx.pending.abort();
          say(ctx);
          content.removeAttribute('aria-busy');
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
