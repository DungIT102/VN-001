/* product-card: quick add. One delegated submit listener for every form[data-product-card-form].
   No cart-drawer on the page: the form submits normally (to /cart). Otherwise POST to form.action + '.js',
   then await drawer.load() -> api.refresh() (no cart:refresh event: cart-drawer would refresh twice) and only then open the
   drawer from the submit button so it shows the new cart and Esc restores focus to the button.
   States (Task.04): button gets aria-disabled + data-loading while adding; .product-card__action gets data-error after a failure;
   texts come from data-adding / data-added / data-failed on .product-card__status (Liquid `t`). */
if (!window.productCardQuickAdd) {
  /* Shared with quick-view.js: drawer() = the usable cart-drawer or null; add(url, body, opener, beforeOpen) POSTs the line,
     refreshes the drawer, runs beforeOpen() and opens the drawer from `opener`. Rejects with the cart error payload when the POST fails. */
  const quickAdd = (window.productCardQuickAdd = {
    drawer: () => {
      const drawer = document.querySelector('cart-drawer');
      return drawer && typeof drawer.open === 'function' ? drawer : null;
    },
    add: (url, body, opener, beforeOpen) =>
      fetch(url, { method: 'POST', body, headers: { Accept: 'application/json' } })
        .then((res) => (res.ok ? res : res.json().catch(() => ({})).then((data) => { throw data; })))
        .then(() => {
          const drawer = quickAdd.drawer();
          // refresh the drawer first (cart-drawer-update refresh() returns a Promise); a failed refresh still opens it
          return Promise.resolve()
            .then(() => drawer.load())
            .then((api) => api?.refresh())
            .catch(() => {})
            .then(() => {
              beforeOpen();
              try {
                drawer.open(opener);
              } catch {}
            });
        }),
  });

  /* Task.06a: slides 3..5 ship as <template> inside their .carousel__slide; materialise them on the first
     pointer/focus interaction with a card (one DOM write pass, no layout reads), then flag the card. */
  const fillSlides = (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const card = target.closest('[data-product-card]');
    if (!card || card.hasAttribute('data-slides-ready')) return;
    card.setAttribute('data-slides-ready', '');
    card.querySelectorAll('.carousel__slide > template').forEach((template) => {
      template.replaceWith(template.content.cloneNode(true));
    });
  };
  document.addEventListener('pointerenter', fillSlides, { capture: true, passive: true });
  document.addEventListener('focusin', fillSlides, { passive: true });

  /* PRD-08b Task.03: color swatch radios. Delegated; nothing is queried at load. The chosen color's <template> (at most 2
     images, in .product-card__media) replaces the previous swatch images and flags the card with data-swatch-selected;
     the title and "Choose options" links follow the radio's variant URL. No template: previous swatch images are removed and the flag dropped, so the card falls back to its own images; only links change. */
  document.addEventListener('change', (event) => {
    const radio = event.target;
    if (!(radio instanceof HTMLInputElement) || !radio.hasAttribute('data-swatch-url')) return;
    const card = radio.closest('[data-product-card]');
    if (!card) return;
    const url = radio.dataset.swatchUrl;
    card.querySelectorAll('.product-card__title, .product-card__button--options').forEach((link) => link.setAttribute('href', url));
    const template = card.querySelector('template[data-swatch-images="' + radio.id + '"]');
    const media = card.querySelector('.product-card__media');
    if (!media) return;
    media.querySelectorAll('.product-card__image--swatch').forEach((image) => image.remove());
    card.toggleAttribute('data-swatch-selected', !!template);
    if (template) media.prepend(template.content.cloneNode(true));
  });

  /* Quick view loader (no shell on the page: links behave normally). Intent (hover/focus) prefetches; click opens. */
  const qv = (e) => {
    const go = e.type === 'click';
    const link = e.target.closest?.('a[data-quick-view]');
    const src = link && document.querySelector('[data-quick-view-root]')?.dataset.quickViewSrc;
    if (!src || (go && (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey))) return;
    if (go) e.preventDefault();
    import(src).then((m) => m[go ? 'open' : 'prefetch'](link, e.detail)).catch(() => go && location.assign(link.href));
  };
  document.addEventListener('pointerenter', qv, { capture: true, passive: true });
  document.addEventListener('focusin', qv, { passive: true });
  document.addEventListener('click', qv);

  document.addEventListener('submit', (event) => {
    const form = event.target;
    if (event.defaultPrevented || !(form instanceof HTMLFormElement) || !form.hasAttribute('data-product-card-form')) return;
    if (!quickAdd.drawer()) return;
    const button = form.querySelector('[type="submit"]');
    if (!button) return;
    event.preventDefault();
    if (button.hasAttribute('data-loading')) return;
    const action = form.closest('.product-card__action');
    const status = action && action.querySelector('.product-card__status');
    const say = (text, isError) => {
      if (!status) return;
      status.textContent = text;
      if (isError) action.setAttribute('data-error', '');
      else action.removeAttribute('data-error');
    };
    const end = () => {
      button.removeAttribute('data-loading');
      button.removeAttribute('aria-disabled');
    };
    button.setAttribute('data-loading', '');
    button.setAttribute('aria-disabled', 'true');
    if (status) say(status.dataset.adding);
    quickAdd
      .add(form.action + '.js', new FormData(form), button, () => {
        end();
        if (status) say(status.dataset.added);
      })
      .catch((error) => {
        end();
        if (status) say((error && error.description) || status.dataset.failed, true);
      });
  });
}
