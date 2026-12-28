/* main-product-loader: tiny early script of the product page; the behaviour lives in main-product.js (lazy host).
   Waits for the first sign of intent inside the option picker or the buy region (pointerdown, focusin, change, a press on +/-,
   a submit), then import()s the host from [data-main-product][data-src]. The host binds every [data-main-product] and loads
   product-card.js (the quick add) while it evaluates, so when import() resolves the form is live. As it binds, the host reads
   from the DOM what was chosen, typed or ticked before, in every root, also before this file ran (then the import starts at
   once). Until then the "-" button keeps the state the server printed, and an unticked gift card recipient box disables its
   hidden fields here, as the host does later.
   Only the LAST stepper (+/-) click made while loading is replayed: several presses on a slow load count as one step. A number
   typed in that field afterwards replaces the press.
   Held submit: only the LAST press of Add to cart (or its twin in the sticky bar) made while loading is kept, shown as an add
   that is running, and pressed again once the host is there; product-form.js then waits for the variant if one is on its way.
   A press in another root replaces it, and the root that loses says data-failed. Another option, an edit of the gift card
   recipient, or leaving the page (it may come back from BFCache) drops it.
   Wallet buttons send the id in the form without a submit event: inert here and in product-form.js while that id is not the
   variant on screen.
   A failed import is tried again once with ?retry=<n>; the host passes it on to its own imports. If that fails too, the options
   stay as chosen and the status says data-error. Then a held submit is a normal POST when the form has the variant on screen,
   else the product page opens with option_values, so that the server prints that variant (never on an option change: arrow
   keys would leave the page). A waiting +/- press is not replayed: its root says data-error too. The loader stays armed: the
   next intent tries once more (no retry loop).
   Until the host is there, a failure said here also shows by the buttons ([data-product-form-added]); the next press clears
   it, and so does going back to the option the server printed, status included. The host taking over clears the lines too,
   except a rejected add (data-failed): that line stays until another option is chosen or the host says something in its
   root (the next Add, a variant change).
   3D models: a press on [data-model-open] marks its product-model data-state="loading" and import()s product-model.js, which
   opens every element so marked; the AR button script comes after the page load. Neither uses "listeners": it ends when the
   host has taken over. */
const ROOT = '[data-main-product]';
const REGIONS = '[data-product-region="picker"],[data-product-region="buy"]';
const OPTION_INPUT = 'input[data-option-input]';
const FORM = '[data-product-form]';
const RECIPIENT = '[data-recipient-fields]';
const WALLET = '[data-product-wallet]';
const NOTE = '[data-product-form-added]';
const listeners = new AbortController();
let held = null; // { root, form, button } of the last submit
let isLoading = false;
let hostImportFailures = 0;
let modelImportFailures = 0;
let replayStepper = null; // the quantity +/- button clicked before the host was ready
let isSending = false; // true while a held submit is sent without the host, so onSubmit lets it through

// A browser may keep a failed import: another query makes the next try a new request
const retryUrl = (src, failures) => {
  const url = new URL(src, location.href);
  if (failures) url.searchParams.set('retry', failures);
  return url.href;
};

const roots = () => Array.from(document.querySelectorAll(ROOT));
const chosenInputs = (root) => Array.from(root.querySelectorAll(OPTION_INPUT)).filter((input) => input.checked);

// newChoice, lockWallet and paintNotes (paintNote there) are also in product-form.js: sharing would load it with every page.
// Server markup carries `checked`, so defaultChecked is the option of the variant id in the form
const newChoice = (root) => chosenInputs(root).find((input) => !input.defaultChecked);

const lockWallet = (root) => {
  const wallet = root.querySelector(WALLET);
  if (!wallet) return;
  const changed = newChoice(root);
  if (changed && wallet.contains(document.activeElement)) changed.focus(); // inert would drop the focus to the body
  wallet.inert = !!changed;
};

// The visible copies of the status, as product-form.js paints them. No line has a text for "adding": hidden then
const paintNotes = (root, key) => root.querySelectorAll(NOTE).forEach((note) => {
  note.textContent = note.dataset[key] || '';
  note.hidden = !note.textContent;
});

// the same text again is left alone: announced once. No key: cleared
const say = (root, key) => {
  const status = root.querySelector('[data-status]');
  const text = status?.dataset[key] || '';
  if (status && status.textContent !== text) status.textContent = text;
  paintNotes(root, key);
};

const says = (root, key) => {
  const status = root.querySelector('[data-status]');
  return status?.textContent === status?.dataset[key];
};

// the error of an earlier try, once a later one has worked; any other text stays
const clearError = (root) => {
  const status = root.querySelector('[data-status]');
  if (status && status.textContent === status.dataset.error) status.textContent = '';
};

const productPageUrl = (root) => {
  const url = new URL(root.dataset.sectionUrl, location.href);
  url.searchParams.delete('section_id');
  url.searchParams.set('option_values', chosenInputs(root).map((input) => input.value).join(','));
  return url.href;
};

// Same marks as product-form.js puts on "Add to cart" while adding
const paintHeld = ({ root, form }, isHeld, key) => {
  const button = form.querySelector('[name="add"]');
  button?.toggleAttribute('data-loading', isHeld);
  if (isHeld) button?.setAttribute('aria-disabled', 'true');
  else button?.removeAttribute('aria-disabled');
  say(root, key);
};

const release = (key) => {
  const press = held;
  held = null;
  if (press) paintHeld(press, false, key);
  return press;
};

const sendHeld = (host) => {
  const press = release();
  if (!press?.form.isConnected) return; // the theme editor may have replaced it
  if (!host && newChoice(press.root)) return location.assign(productPageUrl(press.root));
  isSending = true;
  press.form.requestSubmit(press.button);
  isSending = false;
};

const importHost = (src) => import(retryUrl(src, hostImportFailures)).catch(() => {
  hostImportFailures += 1;
  return hostImportFailures === 1 ? importHost(src) : null; // null: loadHost says so and sends without the host
});

// The roots showing another choice, and the root of a +/- press that is lost; a root in both says it once
const sayUnavailable = (stepper) => {
  roots().filter(newChoice).forEach((changed) => say(changed, 'error'));
  if (stepper) say(stepper.closest(ROOT), 'error');
};

const loadHost = async (root) => {
  if (isLoading) return;
  isLoading = true;
  const host = await importHost(root.dataset.src);
  const stepper = replayStepper;
  replayStepper = null;
  if (host) {
    listeners.abort(); // from here on the host hears everything itself
    // the host does not know the lines painted here. A rejection stays to be read, until the host says something there
    roots().filter((each) => !says(each, 'failed')).forEach((each) => paintNotes(each));
    if (stepper) clearError(stepper.closest(ROOT));
    stepper?.click();
  }
  sendHeld(host);
  if (!host) sayUnavailable(stepper);
  isLoading = false; // re-arms the next intent
};

// A bad value left in the hidden recipient fields would block Add with no submit event and nothing to see
const lockHiddenFields = (box) => box.type === 'checkbox' && box.closest(RECIPIENT)
  ?.querySelectorAll('[data-recipient-field]').forEach((field) => (field.disabled = !box.checked));

const rootOf = (target) => target.closest?.(REGIONS)?.closest(ROOT);

const onIntent = (event) => {
  const root = rootOf(event.target);
  if (!root) return;
  if (event.type === 'change') {
    if (event.target.matches(OPTION_INPUT)) {
      lockWallet(root);
      // Stale now, host or not: the rejection of the option before; an error, once the printed option is back
      if (says(root, 'failed') || (says(root, 'error') && !newChoice(root))) say(root);
    } else lockHiddenFields(event.target);
  }
  loadHost(root);
};

const onStepperClick = (event) => {
  const button = event.target.closest?.('[data-quantity-action]');
  const root = button && rootOf(button);
  if (!root) return;
  replayStepper = button;
  loadHost(root); // after a failed import, Enter on a button that already has the focus is the only sign of intent
};

const onEdit = ({ target }) => {
  if (replayStepper?.closest('[data-quantity-input]')?.contains(target)) replayStepper = null;
  // pressed for another choice, or about to be sent with a half-typed email
  if (held?.root.contains(target) && target.closest(`${OPTION_INPUT},${RECIPIENT}`)) release();
};

const onSubmit = (event) => {
  const form = event.target;
  const root = form.closest?.(ROOT);
  if (isSending || event.defaultPrevented || !root || !form.matches(FORM)) return;
  event.preventDefault();
  if (held && held.root !== root) release('failed'); // two adds at once could cancel each other: the last press wins
  held = { root, form, button: event.submitter };
  paintHeld(held, true, 'adding');
  loadHost(root);
};

const listen = (target, type, handler) => target.addEventListener(type, handler, { signal: listeners.signal });
['pointerdown', 'focusin', 'change'].forEach((type) => listen(document, type, onIntent));
['input', 'change'].forEach((type) => listen(document, type, onEdit));
listen(document, 'click', onStepperClick);
listen(document, 'submit', onSubmit);
listen(window, 'pagehide', () => release());

const changedEarly = roots().filter(newChoice); // before this file ran
changedEarly.forEach(lockWallet);
if (changedEarly.length) loadHost(changedEarly[0]);

const onModelOpen = (event) => {
  const model = event.target.closest?.('[data-model-open]')?.closest('product-model');
  if (!model || model.dataset.state === 'loading' || customElements.get('product-model')) return;
  model.dataset.state = 'loading';
  import(retryUrl(model.dataset.src, modelImportFailures)).catch(() => {
    modelImportFailures += 1;
    model.dataset.state = 'error'; // shows the error text; the open button works again
  });
};

const loadModelAr = () => {
  const src = document.querySelector('product-model-ar')?.dataset.src;
  // Safe to ignore: the button is printed hidden and only this script shows it
  if (src && !customElements.get('product-model-ar')) import(new URL(src, location.href).href).catch(() => {});
};

document.addEventListener('click', onModelOpen);
document.addEventListener('shopify:section:load', loadModelAr);
if (document.readyState === 'complete') loadModelAr();
else window.addEventListener('load', loadModelAr, { once: true });
