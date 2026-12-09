/* product-card: quick add. One delegated submit listener for every form[data-product-card-form].
   No cart-drawer on the page: the form submits normally (to /cart). Otherwise POST to form.action + '.js',
   dispatch cart:refresh (cart-drawer listens on document), then open the drawer from the submit button so Esc restores focus to it.
   States (Task.04): button gets aria-disabled + data-loading while adding; .product-card__action gets data-error after a failure;
   texts come from data-adding / data-added / data-failed on .product-card__status (Liquid `t`). */
if (!window.productCardQuickAdd) {
  window.productCardQuickAdd = true;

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
        () => {
          end();
          if (status) say(status.dataset.added);
          try {
            document.dispatchEvent(new CustomEvent('cart:refresh'));
            drawer.open(button);
          } catch (e) {}
        },
        (error) => {
          end();
          if (status) say((error && error.description) || status.dataset.failed, true);
        }
      );
  });
}
