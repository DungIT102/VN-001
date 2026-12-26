/* quick-view (Task.03a/03b): loaded on demand by product-card.js (import of [data-quick-view-root][data-quick-view-src]).
   prefetch(link): cache the product HTML by URL. open(link, detail): fetch -> render into [data-quick-view-content] -> showModal().
   While open, product-form.js (bindProductForm, once per opening) handles option change, quantity stepper and submit; this file
   supplies the section URL, render and status. Failure to open falls back to following the link.
   product-form.js is imported by the URL in [data-quick-view-root][data-product-form-src] (asset_url, with ?v=): a bare
   './product-form.js' resolves to another URL, so a page that also has the product form would run two copies of the module.
   Videos: closing the dialog unloads them (a closed dialog keeps playing); every opening renders fresh markup from the cache,
   so sources and embeds are back. Changing slide pauses the video left behind, see carousel-slider.js.
   3D models: product-model.js is imported on the first press of [data-model-open]; closing the dialog puts each cover image
   in place of its model, which ends its viewer (product-model.js closes one by itself when its slide leaves the carousel). */

const SECTION_ID = 'quick-view';
const cache = new Map();
// the theme editor re-renders sections: prefetched markup may be outdated
document.addEventListener('shopify:section:load', () => cache.clear());
document.addEventListener('shopify:section:unload', () => cache.clear());
// stock changed: an add that keeps the dialog open never reaches onAdded
document.addEventListener('cart:updated', () => cache.clear());

let formModule = null; // one import per page, started by the first prefetch so opening adds no extra wait
const loadForm = () => {
  if (!formModule) {
    const src = document.querySelector('[data-quick-view-root]')?.dataset.productFormSrc;
    formModule = src ? import(src) : Promise.reject(new Error('product-form src missing'));
    formModule.catch(() => {
      formModule = null;
    });
  }
  return formModule;
};

// status text and its state flag; no key clears both. Texts come from data-* rendered by the server
const sayInto = (status) => (key, text) => {
  if (!status) return;
  status.textContent = key ? text || status.dataset[key] || '' : '';
  if (key) status.setAttribute('data-state', key);
  else status.removeAttribute('data-state');
};

export const prefetch = (link) => {
  const url = link.href;
  if (!cache.has(url)) {
    const request = loadForm()
      .then(({ fetchHtml, productSectionUrl }) => fetchHtml(productSectionUrl(url, SECTION_ID)))
      .catch((error) => {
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

const loadCarousel = (doc) => {
  const script = doc.querySelector('script[src*="carousel-slider"]');
  if (script && !customElements.get('carousel-slider')) import(script.src).catch(() => {});
};

/* ---- videos and 3D models ---- */

// Dropping the sources and calling load() stops the download, pause() alone does not (same as product-videos.js)
const stopMedia = (content) => {
  content.querySelectorAll('[data-media-type] video').forEach((video) => {
    video.pause();
    video.querySelectorAll('source').forEach((source) => source.remove());
    video.removeAttribute('src');
    video.load();
  });
  // an embedded player belongs to another site: removing it is the one way to stop it that works for every provider
  content.querySelectorAll('[data-media-type] iframe').forEach((frame) => frame.remove());
  // Out of the page, product-model drops its viewer; one still waiting for its module is never upgraded. Its cover image
  // takes its place: the dialog is still fading out and the slide must keep its height
  content.querySelectorAll('product-model').forEach((model) => model.replaceWith(...model.querySelectorAll(':scope > img')));
};

let modelImportFailures = 0;

// Same convention as main-product-loader.js. That one listens on the document, so it runs after this one and, finding
// data-state="loading", leaves the press alone. The retry query differs from its own: each counts its own failures
const loadModel = (event) => {
  const model = event.target.closest('[data-model-open]')?.closest('product-model');
  if (!model || model.dataset.state === 'loading' || customElements.get('product-model')) return;
  model.dataset.state = 'loading'; // the element opens itself when it is upgraded in this state
  const url = new URL(model.dataset.src, location.href);
  // a browser may keep a failed import: another query makes the next press a new request
  if (modelImportFailures) url.searchParams.set('quick-view-retry', modelImportFailures);
  import(url.href).catch(() => {
    modelImportFailures += 1;
    model.dataset.state = 'error'; // shows the error text; the open button works again
  });
};

const render = (ctx, html) => {
  const { doc, product, title } = parseSection(html);
  stopMedia(ctx.content);
  ctx.content.replaceChildren(document.importNode(product, true));
  ctx.form.installStyle(ctx.root, doc);
  loadCarousel(doc);
  return title.id;
};

/* ---- open / close ---- */

let session = null; // { controller, link } of the open dialog: one at a time

const endSession = (current) => {
  current.controller.abort(); // also aborts the form's pending request (product-form.js)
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
  const ctx = { root, dialog, content, link, say: sayInto(root.querySelector('[data-quick-view-status]')) };
  session = { controller, link };
  ctx.say();
  link.setAttribute('aria-busy', 'true'); // the dialog is still closed: its status region is not announced yet
  return Promise.all([prefetch(link), loadForm()])
    .then(([html, form]) => {
      if (controller.signal.aborted) return;
      ctx.form = form; // product-form.js: render() uses it too
      dialog.setAttribute('aria-labelledby', render(ctx, html));
      content.addEventListener('click', loadModel, { signal: controller.signal });
      form.bindProductForm(content, {
        signal: controller.signal,
        sectionUrl: (optionValues) => form.productSectionUrl(link.href, SECTION_ID, optionValues),
        render: (markup) => render(ctx, markup),
        say: ctx.say,
        opener: link,
        onAdded: () => dialog.close()
      });
      dialog.addEventListener(
        'overlay:close',
        () => {
          controller.abort();
          stopMedia(content);
          ctx.say();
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
