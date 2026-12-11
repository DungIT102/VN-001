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

  /* Zone images 2..n ship as <template> in .product-card__zone-image (not requested on load). A real mouse entering
     the card materialises them once (one DOM write pass, no layout reads); touch and keyboard never load them. */
  document.addEventListener(
    'pointerenter',
    (event) => {
      const card = event.pointerType === 'mouse' && event.target instanceof Element && event.target.closest('[data-product-card]');
      if (!card || card.hasAttribute('data-slides-ready')) return;
      card.setAttribute('data-slides-ready', '');
      card.querySelectorAll('.product-card__zone-image > template').forEach((template) => template.replaceWith(template.content.cloneNode(true)));
    },
    { capture: true, passive: true },
  );

  /* Swatch images (<= 2) go into the zone images in order (so hovering zone n shows image n), or before the media content
     when the card has no zones. The flag makes CSS hide the product's own images. */
  const placeSwatchImages = (card, template) => {
    const media = card.querySelector('.product-card__media');
    media.querySelectorAll('.product-card__image--swatch').forEach((image) => image.remove());
    card.toggleAttribute('data-swatch-selected', !!template);
    if (!template) return;
    const images = [...template.content.children];
    const slots = card.querySelectorAll('.product-card__zone-image');
    if (!slots.length) return media.prepend(...images.map((image) => image.cloneNode(true)));
    images.forEach((image, index) => slots[index]?.append(image.cloneNode(true)));
  };

  /* Color swatch radios (delegated). Links follow the radio's variant URL; the images and the size grid come from the
     color's templates. Every color ships its own grid template, so the main grid is simply replaced (no restore needed).
     No template: images fall back to the card's own, the grid stays. */
  document.addEventListener('change', (event) => {
    const radio = event.target;
    if (!(radio instanceof HTMLInputElement) || !radio.hasAttribute('data-swatch-url')) return;
    const card = radio.closest('[data-product-card]');
    if (!card || !card.querySelector('.product-card__media')) return;
    card.querySelectorAll('.product-card__title, .product-card__zone, a[data-quick-view]').forEach((link) => link.setAttribute('href', radio.dataset.swatchUrl));
    placeSwatchImages(card, card.querySelector('template[data-swatch-images="' + radio.id + '"]'));
    const sizes = card.querySelector('template[data-swatch-sizes="' + radio.id + '"]');
    const grid = card.querySelector('.product-card__action [data-product-card-form]');
    if (sizes && grid) grid.replaceWith(sizes.content.cloneNode(true));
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
    const button = event.submitter || form.querySelector('[type="submit"]');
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
      .add(form.action + '.js', new FormData(form, button), button, () => {
        end();
        if (status) say(status.dataset.added);
      })
      .catch((error) => {
        end();
        if (status) say((error && error.description) || status.dataset.failed, true);
      });
  });
}
