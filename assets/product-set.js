/* product-set: adds the products of a form[data-product-set] (snippets/product-set.liquid) to the cart without leaving the
   page, all of them or one row, and keeps the price of each row in step with its select. Every listener is on document,
   so forms added later work too; this is a module, which the browser runs once however many sections load it.
   Adds go through window.productCardQuickAdd.add() (product-card.js), which also does the "after add" theme setting.
   Without it, or without a usable <cart-drawer>, the form submits normally.
   State on the form: data-ready (the "Add" button of a row works), data-loading, data-error, data-success; on the pressed
   button: data-loading; on every button of a busy form: aria-disabled.
   Events sent on document when the cart may have changed without an answer that says so: cart:refresh, cart:updated.
   Event heard on document: cart:updated with outcome 'leave' (product-card.js).
   A result is scrolled into view, up or down only, while the pressed button or the message is still on screen. A set
   swiped out of its row says its result in the notice of its section instead. A script that opens a dialog with its own controls sets
   data-dialog-opener="<dialog id>" on the control that gets the focus back when the cart drawer closes. */
const FORM = '[data-product-set]';
const ADD_ONE = '[data-set-add-one]';
const REFUSED = 422;

const runs = new Map(); // form -> its add in progress
const waitingResults = new Set(); // one AbortController per result that waits for a dialog to close
const pressedIn = new WeakMap(); // form -> the button of its latest add
let isCartStale = false; // the page was left while the cart may have changed

const usableQuickAdd = () => (window.productCardQuickAdd?.drawer() ? window.productCardQuickAdd : null);
const isShown = (element) => element.getClientRects().length > 0;

/* Prices */

function syncPart(row, part, text) {
  const box = row.querySelector(`[data-set-price-${part}]`);
  if (!box) return;
  box.hidden = !text;
  box.querySelector(`[data-set-price-${part}-value]`).textContent = text;
}

function syncPrice(select) {
  const option = select.selectedOptions[0];
  if (!option) return;
  const { price, comparePrice, unitPrice } = option.dataset;
  const row = select.closest('[data-set-item]');
  const saleLabel = row.querySelector('[data-set-sale-label]');
  row.querySelector('[data-set-price-current]').textContent = price;
  if (saleLabel) saleLabel.hidden = !comparePrice;
  syncPart(row, 'compare', comparePrice);
  syncPart(row, 'unit', unitPrice);
}

/* Messages */

// The link is printed once per form; the form and the notice each show their own copy.
function messageParts(form, { text, hasCartLink }) {
  if (!hasCartLink) return [text];
  return [text, ' ', form.querySelector('template[data-set-cart-link]').content.cloneNode(true)];
}

function textWithSetName(form, notice, text) {
  const { setName } = form.dataset;
  if (!setName) return text;
  return notice.dataset.textNamed.replace('[set]', () => setName).replace('[message]', () => text);
}

// The boxes of the scroll and clip containers around an element. body is left out: its box need not cover the page.
function clipFrames(element) {
  const frames = [];
  for (let box = element.parentElement; box && box !== document.body; box = box.parentElement) {
    if (getComputedStyle(box).overflowX !== 'visible') frames.push(box.getBoundingClientRect());
  }
  return frames;
}

function isOnScreen(element) {
  const { top, bottom } = element.getBoundingClientRect();
  if (bottom <= 0 || top >= innerHeight) return false;
  return clipFrames(element).every((frame) => bottom > frame.top && top < frame.bottom);
}

// More than half of it is outside its row, to one side.
function isSwipedAway(element) {
  const { left, right } = element.getBoundingClientRect();
  const middle = (left + right) / 2;
  return clipFrames(element).some((frame) => middle < frame.left || middle > frame.right);
}

/* Only while the customer is still there: a result must not pull the page back from where they have scrolled since. Up or
   down only: scrollIntoView would also pull a swipe row they have moved since back to this set. */
function reveal(status, pressed) {
  const { left, right } = status.getBoundingClientRect();
  if (clipFrames(status).some((frame) => left < frame.left - 1 || right > frame.right + 1)) return;
  if (!isOnScreen(status) && !(pressed && isOnScreen(pressed))) return;
  status.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

/* state: 'data-error', 'data-success' or none (progress, or nothing to say). A result that lands while its form is hidden
   (another tab, a closed dialog) or swiped out of its row is also written, with the name of the set, to the notice of the
   section. */
function report(form, message, state) {
  form.toggleAttribute('data-error', state === 'data-error');
  form.toggleAttribute('data-success', state === 'data-success');
  const status = form.querySelector('[data-set-status]');
  const notice = form.closest('[id^="shopify-section-"]')?.querySelector('[data-product-set-notice]');
  const isAway = Boolean(state && notice) && (!isShown(form) || isSwipedAway(form));
  // The notice says it then: the copy left in a swiped slide must not be read a second time.
  if (isAway) status.setAttribute('aria-live', 'off');
  else status.removeAttribute('aria-live');
  status.replaceChildren(...messageParts(form, message));
  if (state && !isAway && isShown(form)) reveal(status, pressedIn.get(form));
  if (!notice) return;
  if (isAway) {
    notice.dataset.formId = form.id;
    const text = textWithSetName(form, notice, message.text);
    notice.replaceChildren(...messageParts(form, { ...message, text }));
  } else if (notice.dataset.formId === form.id) {
    notice.replaceChildren();
  }
}

const clearResult = (form) => report(form, { text: '' });

// Everything outside an open modal dialog is silent and out of reach: the result waits until that dialog closes.
function reportWhenReachable(form, message, state) {
  const dialog = document.querySelector('dialog:modal');
  if (!dialog || dialog.contains(form)) {
    report(form, message, state);
    return;
  }
  clearResult(form);
  const waiting = new AbortController();
  waitingResults.add(waiting);
  dialog.addEventListener('close', () => {
    waitingResults.delete(waiting);
    if (!runs.has(form)) report(form, message, state);
  }, { once: true, signal: waiting.signal });
}

/* Adding */

// aria-disabled, not disabled: a disabled button would drop the focus to the top of the page.
function setBusy(form, isBusy, pressed) {
  form.toggleAttribute('data-loading', isBusy);
  form.querySelectorAll(`[type="submit"], ${ADD_ONE}`).forEach((button) => {
    button.toggleAttribute('data-loading', isBusy && button === pressed);
    if (isBusy) button.setAttribute('aria-disabled', 'true');
    else button.removeAttribute('aria-disabled');
  });
}

function release(form) {
  runs.delete(form);
  setBusy(form, false);
}

function refreshCart() {
  document.dispatchEvent(new Event('cart:refresh')); // drawer and header count
  document.dispatchEvent(new CustomEvent('cart:updated', { detail: { source: 'product-set' } })); // cart page
}

function reportFailure(form, error, itemCount) {
  const isRefused = Number(error?.status) === REFUSED;
  const isReadable = isRefused && error.description && typeof error.description === 'string';
  const text = isReadable ? error.description : form.dataset.textFailed;
  // Shopify may have added the other items, and its answer does not say so.
  const isPartial = isRefused && itemCount > 1;
  const message = isPartial ? { text: `${text} ${form.dataset.textPartial}`, hasCartLink: true } : { text };
  reportWhenReachable(form, message, 'data-error');
  if (isPartial) refreshCart();
}

/* Where the cart drawer gives focus back. For a set in a dialog, the control that opened that dialog (its close button has
   commandfor too). Otherwise the pressed button: hidden by then, it takes no focus and the browser's own restore stands. */
function openerFor(dialog, button) {
  const id = dialog && CSS.escape(dialog.id);
  const opener = id && document.querySelector(`[command="show-modal"][commandfor="${id}"], [data-dialog-opener="${id}"]`);
  return opener || button;
}

function add(form, body, itemCount, button) {
  const run = { hasLeft: false };
  const dialog = form.closest('dialog');
  // false when this add was given up because the page came back from the browser's page cache
  const finish = () => {
    if (runs.get(form) !== run) return false;
    release(form);
    return true;
  };
  runs.set(form, run);
  pressedIn.set(form, button);
  setBusy(form, true, button);
  report(form, { text: form.dataset.textAdding });

  usableQuickAdd().add(`${form.action}.js`, body, openerFor(dialog, button), () => {
    if (finish()) clearResult(form); // the drawer announces the add
    dialog?.close();
  }).then(
    (outcome) => {
      if (!finish()) return;
      if (outcome === 'stay') reportWhenReachable(form, { text: form.dataset.textAdded }, 'data-success');
      else clearResult(form);
    },
    (error) => {
      if (!finish()) return;
      // A request the browser stopped because the page was left is not a failure to report.
      if (run.hasLeft && !error?.status) clearResult(form);
      else reportFailure(form, error, itemCount);
    },
  );
}

document.addEventListener('submit', (event) => {
  const form = event.target;
  if (event.defaultPrevented || !form.matches(FORM) || !usableQuickAdd()) return;
  event.preventDefault();
  if (runs.has(form)) return;
  const button = event.submitter ?? form.querySelector('[type="submit"]');
  add(form, new FormData(form), form.querySelectorAll('[name$="[id]"]').length, button);
});

document.addEventListener('click', (event) => {
  const button = event.target.closest?.(ADD_ONE);
  if (!button || !usableQuickAdd()) return;
  const form = button.closest(FORM);
  if (runs.has(form)) return;
  const row = button.closest('[data-set-item]');
  const body = new FormData();
  body.set('items[0][id]', row.querySelector('[name$="[id]"]').value);
  body.set('items[0][quantity]', row.querySelector('[name$="[quantity]"]').value);
  add(form, body, 1, button);
});

document.addEventListener('change', (event) => {
  if (!event.target.matches?.(`${FORM} select`)) return;
  syncPrice(event.target);
  const form = event.target.closest(FORM);
  if (!runs.has(form)) clearResult(form);
});

/* Page and theme editor */

function prepareForms() {
  const isReady = Boolean(usableQuickAdd());
  document.querySelectorAll(FORM).forEach((form) => {
    form.toggleAttribute('data-ready', isReady);
    form.querySelectorAll('select').forEach(syncPrice);
  });
}

window.addEventListener('pagehide', () => {
  // Safari and Firefox stop the request before pagehide: its run is over by now, and a false error is on screen or waits
  // for a dialog to close. The add may have reached the cart all the same.
  isCartStale = runs.size > 0 || waitingResults.size > 0 || Boolean(document.querySelector(`${FORM}[data-error]`));
  runs.forEach((run) => {
    run.hasLeft = true;
  });
  waitingResults.forEach((waiting) => waiting.abort());
  waitingResults.clear();
  document.querySelectorAll(`${FORM}[data-error], ${FORM}[data-success]`).forEach(clearResult);
});

window.addEventListener('pageshow', (event) => {
  prepareForms(); // the browser has put the earlier choices back in the selects
  if (!event.persisted) return;
  [...runs.keys()].forEach((form) => {
    release(form);
    clearResult(form);
  });
  if (isCartStale) refreshCart();
});

// product-card.js sends this with its own cart:refresh when the page comes back from an add that was leaving it: one refresh
// is enough. Any other refresh may have run while the page was going away, so it does not count.
document.addEventListener('cart:updated', (event) => {
  if (event.detail?.outcome === 'leave') isCartStale = false;
});

document.addEventListener('shopify:section:load', prepareForms);
prepareForms();
