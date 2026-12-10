/* quick-view (Task.03a): loaded on demand by product-card.js (import of [data-quick-view-root][data-quick-view-src]).
   prefetch(link): cache the product HTML by URL. open(link, detail): fetch -> replace the content of
   [data-quick-view-content] -> swap the section stylesheet tag in the root -> showModal(). Close hands the name back to the shell title and
   focus to the opener. Failure to fetch falls back to following the link. Variant, stepper and cart: Task.03b. */
const cache = new Map();
const sectionUrl = (link) => {
  const url = new URL(link.href, location.href);
  url.searchParams.set('section_id', 'quick-view');
  return url.href;
};

export const prefetch = (link) => {
  const url = sectionUrl(link);
  if (!cache.has(url)) {
    const request = fetch(url, { credentials: 'same-origin' })
      .then((res) => (res.ok ? res.text() : Promise.reject(new Error(res.status))))
      .catch((error) => {
        cache.delete(url);
        throw error;
      });
    request.catch(() => {});
    cache.set(url, request);
  }
  return cache.get(url);
};

let session = null; // { controller } of the open dialog: one at a time

export const open = (link, detail) => {
  const root = document.querySelector('[data-quick-view-root]');
  const dialog = root && root.querySelector('dialog');
  const content = root && root.querySelector('[data-quick-view-content]');
  if (!dialog || !content) return location.assign(link.href);
  if (session) session.controller.abort();
  const controller = new AbortController();
  session = { controller };
  link.setAttribute('aria-busy', 'true');
  return prefetch(link)
    .then((html) => {
      if (controller.signal.aborted) return;
      const doc = new DOMParser().parseFromString(html, 'text/html'); // scripts in it never run
      const product = doc.querySelector('.quick-view');
      const title = product && product.querySelector('[id^="QuickViewTitle-"]');
      if (!product || !title) throw new Error('quick view markup missing');
      product.removeAttribute('data-quick-view-content');
      content.replaceChildren(document.importNode(product, true));
      const css = doc.querySelector('style[data-section-stylesheet]');
      const old = root.querySelector('style[data-section-stylesheet]');
      if (css) {
        const style = document.createElement('style');
        style.setAttribute('data-section-stylesheet', '');
        style.textContent = css.textContent;
        if (old) old.replaceWith(style);
        else root.prepend(style);
      }
      const script = doc.querySelector('script[src*="carousel-slider"]');
      if (script && !customElements.get('carousel-slider')) import(script.src).catch(() => {});
      const nameId = title.id;
      dialog.setAttribute('aria-labelledby', nameId);
      dialog.addEventListener(
        'overlay:close',
        () => {
          controller.abort();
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
    .finally(() => link.removeAttribute('aria-busy'));
};
