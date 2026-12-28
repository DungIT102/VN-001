/* product-form: shared buying-form behaviour, bound by the host that owns the markup (no custom element, no globals).
   bindProductForm(scope, { signal, sectionUrl(optionValues), render(html), say(key, text), opener, onAdded }):
   - option change: re-fetch the section with option_values, host render() swaps the markup; only the last response is applied.
     Focus stays on the control the customer is on by then; it goes to the changed option only when it would be lost
   - an option chosen before this call (a radio that is not the one the server checked) is fetched at once
   - a submit while a variant is fetched is held (the last one only, shown as an add that is running) and sent once the variant
     is in the form. Another option, an edit of the gift card recipient, leaving the page (it may come back from BFCache), a
     failed request, a variant that cannot be bought and the end of "signal" drop it
   - a submit while a POST is running, no variant being fetched, is ignored when it would post the same data (the same add
     pressed twice); other data (variant, quantity, properties) is held and sent after it. A rejected POST drops the held one,
     so that its message is not overwritten, also not by the variant that arrives afterwards (a failed variant request, or
     something the customer does next, replaces it)
   - wallet buttons are inert while the id in the form is not the variant on screen: they send that id without a submit event
   - quantity stepper ("-" mirrors value <= min in aria-disabled ONLY if the markup already carries that attribute), submit (Add goes through window.productCardQuickAdd; Buy it now or no cart-drawer: normal submit)
   - say(key, text) keys (key omitted = clear the status):
       loading: variant request running
       adding: Add to cart POST running, or a submit held until the variant is there
       added: line added and the page stays
       failed: Add to cart rejected; text is the server message (may be empty)
       error: variant request failed, previous content kept
     The host status region MUST carry data-<key> (loading, adding, added, failed, error) holding the localized
     message; a key without its data-<key> leaves the status empty, so add the attribute with any new key. The same key twice
     in a row is said once.
   - every [data-product-form-added] in scope is a visible copy of added, failed and error (same text as said; with no server
     message the line's own data-<key>). A line MUST carry data-failed and data-error; one without data-added shows the two
     failures only (the sticky bar). Any other key or a clear hides it; a swap that keeps the "failed" status writes it again
     on the new lines
   - gift card recipient fields ([data-recipient-fields], when printed): disabled while the box is unticked (not sent, not
     validated), kept through a swap, and a rejected add is shown at the field it names. Focus goes to the first of those
     unless the customer has moved it meanwhile, or a variant on its way is about to replace the fields (then say('failed')
     tells them instead)
     Markup contract: [data-recipient-field="<key>"] on each input, [data-recipient-error="<key>"] on its error line (with an
     id), data-fallback on that line: the text shown when the response names the field without a detail
   - emits product-form:variant-change (bubbles from scope, detail { variantId }) after a successful swap
   Listeners and the pending request die with `signal`.
   Also shared by the hosts that fetch their own section (quick-view.js, cart-line-edit.js): fetchHtml, productSectionUrl,
   installStyle. */
const OPTION_INPUTS = 'input[data-option-input]';
const QUANTITY_FIELD = '[data-quantity-field]';
const FORM = '[data-product-form]';
const ADD_BUTTON_NAME = 'add';
const BUY_NOW_BUTTON_NAME = 'return_to'; // printed in quick view only
const NOTE = '[data-product-form-added]';
const NOTE_KEYS = ['added', 'failed', 'error']; // outcomes the customer has to see
const RECIPIENT = '[data-recipient-fields]';
const RECIPIENT_TOGGLE = RECIPIENT + ' input[type="checkbox"]';
const RECIPIENT_FIELD = '[data-recipient-field]';
const WALLET = '[data-product-wallet]';

export const fetchHtml = (url, signal) =>
  fetch(url, { signal }).then((res) => (res.ok ? res.text() : Promise.reject(res.status)));

// Section Rendering URL of a product; optionValues (ids of the chosen option values) decide the variant instead of ?variant=
export const productSectionUrl = (href, sectionId, optionValues) => {
  const url = new URL(href, location.href);
  url.searchParams.set('section_id', sectionId);
  if (optionValues) {
    url.searchParams.delete('variant');
    url.searchParams.set('option_values', optionValues);
  }
  return url.href;
};

// The page has no CSS of a section it did not render: keep the one sent with the section (doc) in root, once
export const installStyle = (root, doc) => {
  const css = doc.querySelector('style[data-section-stylesheet]');
  const old = root.querySelector('style[data-section-stylesheet]');
  if (!css || (old && old.textContent === css.textContent)) return;
  const style = document.createElement('style');
  style.setAttribute('data-section-stylesheet', '');
  style.textContent = css.textContent;
  if (old) old.replaceWith(style);
  else root.prepend(style);
};

// Call before a swap of the markup in scope; the function returned puts focus back after it.
// The same control is found by its id (positional, so equal in the new markup), else by tag, first class and position,
// if the new markup has as many of those as the old one (else the position may be another control's).
const keepFocus = (scope, radio) => {
  const active = document.activeElement;
  const byId = (id) => scope.querySelector('#' + CSS.escape(id));
  const focusRadio = () => byId(radio.id)?.focus();
  // on a control outside scope: left alone (a close button, the header) unless the host's render() replaced it too (the
  // product gallery). An ancestor of scope is no control: WebKit does not focus a clicked radio and leaves focus on body
  // or the dialog
  if (active && !active.contains(scope) && !scope.contains(active)) return () => active.isConnected || focusRadio();
  const [firstClass] = active?.classList || [];
  const selector = active && active.localName + (firstClass ? '.' + CSS.escape(firstClass) : '');
  const alike = () => (active ? Array.from(scope.querySelectorAll(selector)) : []);
  const before = alike();
  return () => {
    if (active && active === document.activeElement && scope.contains(active)) return; // not replaced
    const after = alike();
    const samePlace = after.length === before.length ? after[before.indexOf(active)] : null;
    const twin = active?.id ? byId(active.id) : samePlace;
    twin?.focus();
    // no such control any more, or it is disabled now
    if (!scope.contains(document.activeElement)) focusRadio();
  };
};

// newChoice and lockWallet are also in main-product-loader.js: sharing them would make every page load request this module.
// Server markup carries `checked`, so defaultChecked is the option of the variant id in the form
const newChoice = (scope) => Array.from(scope.querySelectorAll(OPTION_INPUTS)).find((input) => input.checked && !input.defaultChecked);

const lockWallet = (scope) => {
  const wallet = scope.querySelector(WALLET);
  if (!wallet) return;
  const changed = newChoice(scope);
  if (changed && wallet.contains(document.activeElement)) changed.focus(); // inert would drop the focus to the body
  wallet.inert = !!changed;
};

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

const recipientField = (scope, key) => scope.querySelector('[data-recipient-field="' + key + '"]');
const recipientErrorLine = (scope, key) => scope.querySelector('[data-recipient-error="' + key + '"]');

// a bad value left in a hidden field would block the submit with nothing to see: disabled fields are not validated or sent
const lockRecipient = (scope) => {
  const isOff = !scope.querySelector(RECIPIENT_TOGGLE)?.checked;
  scope.querySelectorAll(RECIPIENT_FIELD).forEach((field) => (field.disabled = isOff));
};

// null without the fields (a sold-out variant prints none)
const readRecipient = (scope) => {
  const toggle = scope.querySelector(RECIPIENT_TOGGLE);
  if (!toggle) return null;
  const values = Array.from(scope.querySelectorAll(RECIPIENT_FIELD), (field) => [field.dataset.recipientField, field.value]);
  return { isChecked: toggle.checked, values };
};

const writeRecipient = (scope, kept) => {
  const toggle = scope.querySelector(RECIPIENT_TOGGLE);
  if (!toggle || !kept) return lockRecipient(scope);
  toggle.checked = kept.isChecked;
  kept.values.forEach(([key, value]) => {
    const field = recipientField(scope, key);
    if (field) field.value = value;
  });
  lockRecipient(scope);
};

const isRecord = (value) => !!value && typeof value === 'object' && !Array.isArray(value);
const textOf = (value) => [value].flat().filter((part) => typeof part === 'string').join(', ');

// { key: message } of the recipient fields a rejected add names, worded as the server prints them without script
const recipientMessages = (scope, error) => {
  if (!scope.querySelector(RECIPIENT_TOGGLE)?.checked) return {};
  const fields = Array.from(scope.querySelectorAll(RECIPIENT_FIELD));
  const record = [error?.errors, error?.description]
    .find((source) => isRecord(source) && fields.some((field) => field.dataset.recipientField in source));
  const text = textOf(error?.description);
  return Object.fromEntries(fields.flatMap((field) => {
    const key = field.dataset.recipientField;
    const label = field.labels[0]?.textContent.trim() || '';
    if (record) {
      if (!(key in record)) return [];
      const detail = textOf(record[key]);
      return [[key, detail ? label + ' ' + detail : recipientErrorLine(scope, key)?.dataset.fallback]];
    }
    // a text only: it belongs to a field when it begins with its name, so a stock error is never pinned on one
    const isNamed = [label, key.replace('_', ' ')].some((name) => text.toLowerCase().startsWith(name.toLowerCase() + ' '));
    return isNamed ? [[key, text]] : [];
  }));
};

// fields without a message are cleared
const paintRecipientErrors = (scope, messages) => {
  scope.querySelectorAll(RECIPIENT_FIELD).forEach((field) => {
    const key = field.dataset.recipientField;
    const line = recipientErrorLine(scope, key);
    if (!line) return;
    const message = messages[key] || '';
    line.textContent = message;
    line.hidden = !message;
    if (message) {
      field.setAttribute('aria-invalid', 'true');
      field.setAttribute('aria-describedby', line.id);
    } else {
      field.removeAttribute('aria-invalid');
      field.removeAttribute('aria-describedby');
    }
  });
};

// the error payload may hold an object where a text is expected; undefined leaves the host's own "failed" message
const failureText = (error) => {
  const description = error?.description;
  const parts = isRecord(description) ? Object.values(description) : [description];
  return parts.map(textOf).filter(Boolean).join(' ') || undefined;
};

// one announcement: the focused field reads its own message, else the status region says it.
// isSwapping: a variant on its way replaces the fields, and a message read from one of them would go with it
const reportRejected = (scope, say, error, submitter, isSwapping) => {
  const messages = recipientMessages(scope, error);
  paintRecipientErrors(scope, messages);
  const invalid = scope.querySelector(RECIPIENT_FIELD + '[aria-invalid="true"]');
  if (!invalid) return say('failed', failureText(error));
  const active = document.activeElement;
  // moved elsewhere by the customer: it stays. body or a dialog around scope = nowhere (WebKit does not focus a clicked button)
  const hasMoved = active && active !== submitter && !active.contains(scope);
  if (isSwapping || hasMoved) return say('failed', Object.values(messages).join(' '));
  say();
  invalid.focus({ preventScroll: true });
  invalid.scrollIntoView({ block: 'center', behavior: 'instant' }); // centred: clear of the sticky header and buy bar
};

const onRecipientToggle = (scope, target) => {
  if (!target.matches(RECIPIENT_TOGGLE)) return;
  lockRecipient(scope);
  if (!target.checked) paintRecipientErrors(scope, {});
};

// What an add posts, as one string. A file counts by name and size: an empty file field gets a new date on every read
const bodyKey = (body) => JSON.stringify(Array.from(body, ([name, value]) => [name, value.name ?? value, value.size]));

// The enabled submit button of that name, in the form or tied to it with form= (the sticky bar's has no name)
const submitButton = (scope, name) => Array.from(scope.querySelector(FORM)?.elements || [])
  .find((control) => control.type === 'submit' && control.name === name && !control.disabled);

export const bindProductForm = (scope, { signal, sectionUrl, render, say: sayToHost, opener, onAdded }) => {
  let pending = null; // AbortController of the variant request being awaited
  let held = null; // { name } of the submit button pressed meanwhile: the swap may replace the button itself
  let isAdding = false;
  let postingKey; // bodyKey of the last POST
  let keptRecipient = null;
  let saidKey;
  let saidText;

  // the visible copies of the status, by the buttons; aria-hidden in the markup, so it is not read twice
  const paintNote = () => {
    scope.querySelectorAll(NOTE).forEach((note) => {
      const message = NOTE_KEYS.includes(saidKey) ? saidText || note.dataset[saidKey] : '';
      note.textContent = message || '';
      note.hidden = !message;
    });
  };

  const say = (key, text) => {
    if (key && key === saidKey) return;
    saidKey = key;
    saidText = text;
    sayToHost(key, text);
    paintNote();
  };

  // the visible twin of say('adding'), on "Add to cart" whichever button was pressed
  const paintAdding = () => {
    const button = scope.querySelector(FORM + ' [name="' + ADD_BUTTON_NAME + '"]');
    const isBusy = isAdding || !!held;
    button?.toggleAttribute('data-loading', isBusy);
    // aria-disabled (not disabled) keeps focus on the button
    if (isBusy) button?.setAttribute('aria-disabled', 'true');
    else button?.removeAttribute('aria-disabled');
  };

  const dropHeld = () => {
    if (!held) return;
    held = null;
    paintAdding();
    if (pending) say('loading');
    else if (!isAdding) say();
  };

  const sendHeld = () => {
    if (!held || pending || isAdding) return;
    const button = submitButton(scope, held.name);
    held = null;
    paintAdding();
    button?.form.requestSubmit(button);
    if (!isAdding) say(); // no such button (sold out), an invalid field, or a normal submit
  };

  const changeVariant = (radio) => {
    if (pending) pending.abort(); // quick changes: only the last response is applied
    const request = (pending = new AbortController());
    const finish = () => { // only called for a live (not aborted) request, which is always the newest
      pending = null; // submit is held only while a response is awaited
      scope.removeAttribute('aria-busy');
      lockWallet(scope);
      paintAdding(); // the button may be a new one
    };
    scope.setAttribute('aria-busy', 'true');
    lockWallet(scope);
    dropHeld(); // pressed for another choice
    say('loading');
    fetchHtml(sectionUrl(Array.from(scope.querySelectorAll(OPTION_INPUTS + ':checked'), (checked) => checked.value).join(',')), request.signal)
      .then((html) => {
        if (request.signal.aborted) return;
        const keptQuantity = scope.querySelector(QUANTITY_FIELD)?.value; // read late: the stepper may have moved meanwhile
        keptRecipient = readRecipient(scope) || keptRecipient; // outlives a variant that prints no fields
        const restoreFocus = keepFocus(scope, radio);
        render(html);
        writeRecipient(scope, keptRecipient);
        const field = scope.querySelector(QUANTITY_FIELD);
        if (field && keptQuantity) setQuantity(field, keptQuantity);
        restoreFocus();
        // a held add goes on from "adding" (sendHeld below); a rejection heard while waiting stays
        if (!held && saidKey !== 'failed') say();
        else paintNote(); // the lines are new ones
        finish();
        const variantId = scope.querySelector('[data-product-form] [name=id]')?.value;
        scope.dispatchEvent(new CustomEvent('product-form:variant-change', { bubbles: true, detail: { variantId } }));
      })
      .catch(() => {
        if (request.signal.aborted) return;
        // the previous content stays usable; server markup carries `checked`, so defaultChecked is the last good choice
        scope.querySelectorAll(OPTION_INPUTS).forEach((input) => (input.checked = input.defaultChecked));
        held = null;
        say('error');
        finish();
      })
      .then(sendHeld);
  };

  // outcome of productCardQuickAdd.add(); 'drawer' is reported by the drawer itself
  const reportAdded = (outcome) => {
    if (signal.aborted) return;
    paintRecipientErrors(scope, {});
    if (outcome === 'drawer') return (saidKey = null); // the next add says "adding" again
    if (outcome !== 'stay') return say(); // leaving the page
    say('added');
  };

  // Add stays usable. The held submit is dropped first: sent now, its "adding" would replace the message
  const reportFailed = (error, submitter) => {
    if (signal.aborted) return;
    held = null;
    reportRejected(scope, say, error, submitter, !!pending);
  };

  const addToCart = (form, quickAdd, submitter) => {
    const setAdding = (value) => {
      isAdding = value;
      paintAdding();
    };
    setAdding(true);
    say('adding');
    const body = new FormData(form);
    postingKey = bodyKey(body);
    quickAdd
      .add(form.action + '.js', body, opener, onAdded)
      .then(reportAdded, (error) => reportFailed(error, submitter))
      .finally(() => {
        setAdding(false);
        sendHeld(); // pressed with other data while this one was being added
      });
  };

  const submitForm = (event) => {
    const form = event.target;
    const quickAdd = window.productCardQuickAdd;
    if (!form.matches(FORM)) return;
    if (pending || isAdding) { // the variant id is stale, or a POST is running (also stops Buy it now)
      event.preventDefault();
      // no variant on its way: the form is current, and the same data as the running POST is a repeated press
      if (pending || bodyKey(new FormData(form)) !== postingKey) held = { name: event.submitter?.name ?? ADD_BUTTON_NAME };
      paintAdding();
      say('adding');
      return;
    }
    if (event.submitter?.name === BUY_NOW_BUTTON_NAME || !quickAdd || !quickAdd.drawer()) return; // normal submit
    event.preventDefault();
    addToCart(form, quickAdd, event.submitter);
  };

  // the option radios are tied to the form with form=: keep them out of every submission
  const dropOptionFields = (event) =>
    scope.querySelectorAll(OPTION_INPUTS).forEach((radio) => event.formData.delete(radio.name));

  const on = (type, handler) => scope.addEventListener(type, handler, { signal });
  on('change', (event) => event.target.matches(OPTION_INPUTS) && changeVariant(event.target));
  on('change', (event) => onRecipientToggle(scope, event.target));
  lockRecipient(scope); // the box may have been ticked or left empty before this module loaded
  scope.querySelectorAll(QUANTITY_FIELD).forEach(syncMinState); // and a number typed
  on('input', (event) => event.target.matches(QUANTITY_FIELD) && syncMinState(event.target));
  on('click', (event) => {
    const button = event.target.closest('[data-quantity-action]');
    if (button) stepQuantity(button);
  });
  on('submit', submitForm);
  on('formdata', dropOptionFields);
  // never sent with a half-typed email
  ['input', 'change'].forEach((type) => on(type, (event) => event.target.closest(RECIPIENT) && dropHeld()));
  window.addEventListener('pagehide', dropHeld, { signal });
  signal.addEventListener('abort', () => {
    pending?.abort();
    pending = null;
    dropHeld();
    scope.removeAttribute('aria-busy');
  });
  const chosenBefore = newChoice(scope);
  if (chosenBefore) changeVariant(chosenBefore);
};
