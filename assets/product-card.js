/* product-card: quick add. One delegated submit listener for every form[data-product-card-form].
   No cart-drawer on the page: the form submits normally (to /cart). Otherwise POST to form.action + '.js',
   dispatch cart:refresh (cart-drawer listens on document), then open the drawer from the submit button so Esc restores focus to it. */
if (!window.productCardQuickAdd) {
  window.productCardQuickAdd = true;

  // Task.04 hook points: show "adding" state / success message / error message here.
  const onStart = (form, button) => {};
  const onSuccess = (form, button) => {};
  const onError = (form, button, error) => {};

  document.addEventListener('submit', (event) => {
    const form = event.target;
    if (event.defaultPrevented || !(form instanceof HTMLFormElement) || !form.hasAttribute('data-product-card-form')) return;
    const drawer = document.querySelector('cart-drawer');
    if (!drawer || typeof drawer.open !== 'function') return;
    event.preventDefault();
    const button = event.submitter || form.querySelector('[type="submit"]');
    onStart(form, button);
    fetch(form.action + '.js', { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
      .then((res) => {
        if (!res.ok) throw new Error('add ' + res.status);
        document.dispatchEvent(new CustomEvent('cart:refresh'));
        drawer.open(button);
        onSuccess(form, button);
      })
      .catch((error) => onError(form, button, error));
  });
}
