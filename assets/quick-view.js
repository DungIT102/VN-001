/* quick-view (Task.03a/03b): loaded on demand by product-card.js (import of [data-quick-view-root][data-quick-view-src]).
   prefetch(link): cache the product HTML by URL. open(link, detail): fetch -> render into [data-quick-view-content] -> showModal().
   While open, product-form.js (bindProductForm, once per opening) handles option change, quantity stepper and submit; this file
   supplies the section URL, render and status. Failure to open falls back to following the link.
   product-form.js is imported by the URL in [data-quick-view-root][data-product-form-src] (asset_url, with ?v=): a bare
   './product-form.js' resolves to another URL, so a page that also has the product form would run two copies of the module.
   Videos: closing the dialog unloads them (a closed dialog keeps playing); every opening renders fresh markup from the cache,
   so sources and embeds are back. Changing slide does not stop a video, same as the product page gallery. */

const SECTION_ID = 'quick-view';
const SHOWN_RATIO = 0.6; // part of a slide in view that makes it the current one, same as carousel-slider.js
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

/* ---- videos ---- */

// Dropping the sources and calling load() stops the download, pause() alone does not (same as product-videos.js)
const stopVideos = (content) => {
  content.querySelectorAll('[data-media-type] video').forEach((video) => {
    video.pause();
    video.querySelectorAll('source').forEach((source) => source.remove());
    video.removeAttribute('src');
    video.load();
  });
  // an embedded player belongs to another site: removing it is the one way to stop it that works for every provider
  content.querySelectorAll('[data-media-type] iframe').forEach((frame) => frame.remove());
};

// Tab must not land on a <video controls> out of view. carousel-slider.js does this only for slides holding an iframe
const guardHiddenVideos = (content) => {
  const slides = content.querySelectorAll('[data-media-type="video"]:not(:only-child)');
  const observer = new IntersectionObserver(
    (entries) =>
      entries.forEach(({ target: slide, intersectionRatio }) => {
        const isHidden = intersectionRatio < SHOWN_RATIO;
        // inert drops the focus inside (arrow keys on the video change slide): hand it to the track, still in view
        if (isHidden && slide.contains(document.activeElement)) slide.closest('[tabindex="0"]')?.focus({ preventScroll: true });
        slide.toggleAttribute('inert', isHidden);
      }),
    { root: slides[0]?.parentElement, threshold: SHOWN_RATIO }
  );
  slides.forEach((slide) => observer.observe(slide));
  return observer;
};

const render = (ctx, html) => {
  const { doc, product, title } = parseSection(html);
  stopVideos(ctx.content);
  ctx.content.replaceChildren(document.importNode(product, true));
  ctx.form.installStyle(ctx.root, doc);
  loadCarousel(doc);
  ctx.videoGuard?.disconnect();
  ctx.videoGuard = guardHiddenVideos(ctx.content);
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
  controller.signal.addEventListener('abort', () => ctx.videoGuard?.disconnect(), { once: true });
  ctx.say();
  link.setAttribute('aria-busy', 'true'); // the dialog is still closed: its status region is not announced yet
  return Promise.all([prefetch(link), loadForm()])
    .then(([html, form]) => {
      if (controller.signal.aborted) return;
      ctx.form = form; // product-form.js: render() uses it too
      dialog.setAttribute('aria-labelledby', render(ctx, html));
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
          stopVideos(content);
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
