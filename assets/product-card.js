/* product-card: quick add. One delegated submit listener for every form[data-product-card-form].
   No cart-drawer on the page: the form submits normally (to /cart). Otherwise POST to form.action + '.js',
   then await drawer.load() -> api.refresh() (no cart:refresh event: cart-drawer would refresh twice) and only then open the
   drawer from the submit button so it shows the new cart and Esc restores focus to the button.
   States (Task.04): button gets aria-disabled + data-loading while adding; .product-card__action gets data-error after a failure;
   texts come from data-adding / data-added / data-failed on .product-card__status (Liquid `t`). */
if (!window.productCardQuickAdd) {
  window.productCardQuickAdd = true;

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

  document.addEventListener('submit', (event) => {
    const form = event.target;
    if (event.defaultPrevented || !(form instanceof HTMLFormElement) || !form.hasAttribute('data-product-card-form')) return;
    const drawer = document.querySelector('cart-drawer');
    if (!drawer || typeof drawer.open !== 'function') return;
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
    fetch(form.action + '.js', { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
      .then((res) => (res.ok ? res : res.json().catch(() => ({})).then((data) => { throw data; })))
      .then(
        () =>
          // refresh the drawer first (cart-drawer-update refresh() returns a Promise); a failed refresh still opens it
          Promise.resolve()
            .then(() => drawer.load())
            .then((api) => api && api.refresh())
            .catch(() => {})
            .then(() => {
              end();
              if (status) say(status.dataset.added);
              try {
                drawer.open(button);
              } catch (e) {}
            }),
        (error) => {
          end();
          if (status) say((error && error.description) || status.dataset.failed, true);
        }
      );
  });
}
