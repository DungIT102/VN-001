/* product-form: shared buying-form behaviour, bound by the host that owns the markup (no custom element, no globals).
   bindProductForm(scope, { signal, sectionUrl(optionValues), render(html), say(key, text), opener, onAdded }):
   - option change: re-fetch the section with option_values, host render() swaps the markup; only the last response is applied
   - quantity stepper ("-" mirrors value <= min in aria-disabled ONLY if the markup already carries that attribute), submit (Add goes through window.productCardQuickAdd; Buy it now or no cart-drawer: normal submit)
   - say(key, text) keys (key omitted = clear the status):
       loading: variant request running, or submit blocked by it
       adding: Add to cart POST running, or submit blocked by it
       failed: Add to cart rejected; text is the server message (may be empty)
       error: variant request failed, previous content kept
     The host status region MUST carry data-<key> (loading, adding, failed, error) holding the localized
     message; a key without its data-<key> leaves the status empty, so add the attribute with any new key.
   - emits product-form:variant-change (bubbles from scope, detail { variantId }) after a successful swap
   Listeners and the pending request die with `signal`. */
const OPTION_INPUTS = 'input[data-option-input]';
const QUANTITY_FIELD = '[data-quantity-field]';
const BUY_NOW_BUTTON_NAME = 'return_to';

export const fetchHtml = (url, signal) =>
  fetch(url, { signal }).then((res) => (res.ok ? res.text() : Promise.reject(res.status)));

const syncMinState = (field) => {
  const decrease = field.closest('[data-quantity-input]')?.querySelector('[data-quantity-action=decrease]');
  if (decrease?.hasAttribute('aria-disabled')) decrease.setAttribute('aria-disabled', +field.value <= (+field.min || 1));
};

const setQuantity = (field, value) => {
  const max = +field.max; // empty max: 0, meaning no cap
  field.value = max > 0 ? Math.min(max, value) : value;
  syncMinState(field);
};

const stepQuantity = (button) => {
  const field = button.closest('[data-quantity-input]')?.querySelector(QUANTITY_FIELD);
  if (!field) return;
  const min = +field.min || 1;
  const step = button.dataset.quantityAction === 'increase' ? 1 : -1;
  setQuantity(field, Math.max(min, (+field.value || min) + step));
};

export const bindProductForm = (scope, { signal, sectionUrl, render, say, opener, onAdded }) => {
  let pending = null; // AbortController of the variant request being awaited
  let isAdding = false;

  const changeVariant = (radio) => {
    if (pending) pending.abort(); // quick changes: only the last response is applied
    const request = (pending = new AbortController());
    const finish = () => { // only called for a live (not aborted) request, which is always the newest
      pending = null; // submit is blocked only while a response is awaited
      scope.removeAttribute('aria-busy');
    };
    scope.setAttribute('aria-busy', 'true');
    say('loading');
    fetchHtml(sectionUrl(Array.from(scope.querySelectorAll(OPTION_INPUTS + ':checked'), (checked) => checked.value).join(',')), request.signal)
      .then((html) => {
        if (request.signal.aborted) return;
        const keptQuantity = scope.querySelector(QUANTITY_FIELD)?.value; // read late: the stepper may have moved meanwhile
        render(html);
        const field = scope.querySelector(QUANTITY_FIELD);
        if (field && keptQuantity) setQuantity(field, keptQuantity);
        document.getElementById(radio.id)?.focus(); // ids are positional: the same radio exists in the new markup
        say();
        finish();
        const variantId = scope.querySelector('[data-product-form] [name=id]')?.value;
        scope.dispatchEvent(new CustomEvent('product-form:variant-change', { bubbles: true, detail: { variantId } }));
      })
      .catch(() => {
        if (request.signal.aborted) return;
        // the previous content stays usable; server markup carries `checked`, so defaultChecked is the last good choice
        scope.querySelectorAll(OPTION_INPUTS).forEach((input) => (input.checked = input.defaultChecked));
        say('error');
        finish();
      });
  };

  const addToCart = (form, quickAdd) => {
    const button = form.querySelector('[type="submit"]:not([name="' + BUY_NOW_BUTTON_NAME + '"])');
    const setAdding = (value) => {
      isAdding = value;
      button?.toggleAttribute('data-loading', value);
      // aria-disabled (not disabled) keeps focus on the button
      if (value) button?.setAttribute('aria-disabled', 'true');
      else button?.removeAttribute('aria-disabled');
    };
    setAdding(true);
    say('adding');
    quickAdd
      .add(form.action + '.js', new FormData(form), opener, onAdded)
      .catch((error) => signal.aborted || say('failed', error && error.description)) // Add stays usable
      .finally(() => setAdding(false));
  };

  const submitForm = (event) => {
    const form = event.target;
    const quickAdd = window.productCardQuickAdd;
    if (!form.matches('[data-product-form]')) return;
    if (pending || isAdding) { // the variant id is stale, or a POST is running (also stops Buy it now)
      event.preventDefault();
      say(isAdding ? 'adding' : 'loading'); // the user hears why nothing happened
      return;
    }
    if (event.submitter?.name === BUY_NOW_BUTTON_NAME || !quickAdd || !quickAdd.drawer()) return; // normal submit
    event.preventDefault();
    addToCart(form, quickAdd);
  };

  // the option radios are tied to the form with form=: keep them out of every submission
  const dropOptionFields = (event) =>
    scope.querySelectorAll(OPTION_INPUTS).forEach((radio) => event.formData.delete(radio.name));

  const on = (type, handler) => scope.addEventListener(type, handler, { signal });
  on('change', (event) => event.target.matches(OPTION_INPUTS) && changeVariant(event.target));
  on('input', (event) => event.target.matches(QUANTITY_FIELD) && syncMinState(event.target));
  on('click', (event) => {
    const button = event.target.closest('[data-quantity-action]');
    if (button) stepQuantity(button);
  });
  on('submit', submitForm);
  on('formdata', dropOptionFields);
  signal.addEventListener('abort', () => {
    pending?.abort();
    scope.removeAttribute('aria-busy');
  });
};
