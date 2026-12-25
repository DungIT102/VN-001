/* cart-line-edit: tool module of the "Edit options" dialog of a cart line (snippets/cart-line-edit-dialog.liquid).
   cart-drawer-update.js imports it the first time the dialog opens; attach(el, api, signal) returns { submit(controlId) }.
   Opening: the loader (cart-drawer.js, cart-page.js) has written the line on the dialog, as data-edit-url (read anew at
   each opening) and data-edit-key. The options come from the section cart-line-edit with that URL, the line itself from
   /cart.js, after any cart change still on its way. The options are shown without waiting for the line; a save waits.
   product-form.js handles the option changes.
   Saving is one job in the queue of cart-drawer-update.js: add the new variant (same quantity, all properties, the
   selling plan if the variant has it), have the server confirm it, then set the old line to 0. /cart.js decides what was
   added, not the status code of add.js.
   Why confirm: add.js answers 200 for a sold out variant, or for more than is in stock, and /cart.js lists it until the
   next change.js cuts it (measured 2026-12-25). Removing the old line at once could lose both. So the new line is first
   sent to change.js with the quantity it has; a 422 there puts the cart back as it was.
   A save goes on when the dialog is closed; its failure is then written on the cart line.
   When a write got no usable answer and the cart cannot be read either, nobody knows what the cart holds ("unknown"):
   no second try from this opening, and the next one redraws the cart before it shows the options.
   State, on the [data-cart-tool-src] root: data-state="loading" (also while saving) | "error" | "both" | "unknown"
   (none: loaded), with its text in [data-line-edit-status] or [data-cart-tool-error]. While no request runs, the status
   tells what the chosen option means for a save: why Save is locked, or that the subscription is lost.
   aria-busy, while a request runs, is on [data-line-edit-content] only: the two message lines are outside it, because
   screen readers may hold back live regions inside a busy element.
   Closing cancels the option requests and empties the content: on the cart page two of these dialogs share the ids of
   the section. */
const SECTION_ID = 'cart-line-edit';
const SHEET = 'dialog[data-cart-tool="line-edit"]';
const PRODUCT = '[data-line-edit-product]';
const SAVE = '[data-line-edit-save]';
const CHOSEN_OPTION = 'input[data-option-input]:checked';
const REFUSED = 422;
// what say() can be asked for -> data-state
const STATES = { loading: 'loading', saving: 'loading', error: 'error', failed: 'error', both: 'both', unknown: 'unknown' };
const DEAD_ENDS = [STATES.both, STATES.unknown]; // the options and Save are hidden

/* --- the cart --- */

const describe = (item) => ({
  variantId: item.variant_id,
  properties: item.properties,
  plan: item.selling_plan_allocation?.selling_plan?.id ?? null
});

// Equal for two lines holding the same thing, whatever their keys and the order of their properties
const identityOf = ({ variantId, properties, plan }) => {
  const entries = Object.entries(properties || {}).map(([name, value]) => [name, String(value)]);
  return JSON.stringify([variantId, plan, entries.sort(([a], [b]) => (a < b ? -1 : 1))]);
};
const alike = (items, identity) => items.filter((item) => identityOf(describe(item)) === identity);
const countOf = (items, identity) => alike(items, identity).reduce((sum, item) => sum + item.quantity, 0);

// By key, but never a line that holds something else; without its key only when no other line holds the same
const findLine = (items, key, identity) => {
  const lines = alike(items, identity);
  return lines.find((item) => item.key === key) || (lines.length === 1 ? lines[0] : null);
};

// key: 'failed' (the cart is known to be as before) | 'both' | 'unknown' | 'plan' (nothing written: the text about the plan
// has not been seen yet); text: the server's reason
const failure = (key, text) => Object.assign(new Error(key), { key, text });

// What a write came to; isSaved false without an answer
const answerOf = async (res) => {
  if (!res || res.status !== REFUSED) return { isSaved: Boolean(res && res.ok) };
  const answer = await res.json().catch(() => null); // unreadable: the theme's own text is shown instead
  return { isSaved: false, refusal: [answer?.description, answer?.message].find((text) => text && typeof text === 'string') };
};

const addLine = (cart, { variantId, properties, plan }, quantity) => {
  const body = { id: variantId, quantity, properties };
  if (plan) body.selling_plan = plan;
  // safe to ignore here: without an answer the cart read next tells whether the line was added
  return cart.post('cart/add.js', body).catch(() => null).then(answerOf);
};

// Same quantity: changes nothing, but makes the server check the stock. No answer counts as not confirmed.
const confirmLine = (cart, { key, quantity }) =>
  cart.post('cart/change.js', { id: key, quantity }).catch(() => null).then(answerOf);

const takeBack = async (cart, items, identity, quantity) => {
  let lines = items;
  let excess = quantity;
  while (excess > 0) {
    const [line] = alike(lines, identity);
    const cut = Math.min(excess, line.quantity);
    const res = await cart.post('cart/change.js', { id: line.key, quantity: line.quantity - cut });
    if (!res.ok) throw new Error(res.status);
    excess -= cut;
    if (excess > 0) lines = await cart.readCart();
  }
};

// The new line is not there in full, or not confirmed: the cart goes back to what it was. Always rejects.
const giveUp = async (cart, { items, identity, start, quantity, answer }) => {
  const count = countOf(items, identity);
  const gained = Math.min(count - start, quantity); // more than that was added elsewhere meanwhile, and stays
  if (gained <= 0) throw failure(answer.isSaved ? 'both' : 'failed', answer.refusal); // saved, but not as it was asked for
  await takeBack(cart, items, identity, gained).catch(async () => {
    const left = await cart.readCart().catch(() => null);
    if (!left) throw failure('unknown');
    if (countOf(left, identity) > count - gained) throw failure('both');
  });
  throw failure('failed', answer.refusal);
};

// Puts the new line in the cart, in full and confirmed. Resolves the cart and the line. start: how many it held before
const putNew = async (cart, { target, identity, before, start, quantity, isWhole }) => {
  const readAfter = ({ isSaved }) => cart.readCart().catch(() => { throw failure(isSaved ? 'both' : 'unknown'); });
  const newLine = (items) => {
    const lines = alike(items, identity);
    return lines.find((item) => !before.some(({ key }) => key === item.key)) || lines[0];
  };
  const added = await addLine(cart, target, quantity);
  let items = await readAfter(added);
  if (!isWhole(items)) await giveUp(cart, { items, identity, start, quantity, answer: added });
  const confirmed = await confirmLine(cart, newLine(items));
  items = await readAfter(confirmed);
  // without isSaved: a line seen after the add and gone now was removed elsewhere, so the cart is as before
  const answer = { refusal: confirmed.refusal };
  if (!confirmed.isSaved || !isWhole(items)) await giveUp(cart, { items, identity, start, quantity, answer });
  return { items, line: newLine(items) };
};

// Resolves the new HTML of the cart (undefined: not known). items: the cart that already holds the new line
const removeOld = async (cart, { items, identity, quantity, heir, isWhole }) => {
  const count = countOf(items, identity);
  if (!count) return undefined; // removed elsewhere meanwhile
  const line = findLine(items, cart.lineKey(), identity);
  if (!line || line.quantity !== quantity) throw failure('both');
  const change = { id: line.key, quantity: 0, sections: [cart.sectionId], sections_url: location.pathname };
  // safe to ignore here: without a usable answer the cart is read again
  const res = await cart.post('cart/change.js', change, heir).catch(() => null);
  const answer = res && res.ok ? await res.json().catch(() => null) : null;
  const left = answer?.items || await cart.readCart({ key: line.key, quantity: 0, heir }).catch(() => null);
  if (!left) throw failure('unknown');
  if (countOf(left, identity) >= count) throw failure('both');
  if (!isWhole(left)) throw failure('unknown'); // the server cut the new line after confirming it
  return answer?.sections?.[cart.sectionId];
};

// The queue job of one save
const replaceLine = ({ line, target }) => async (cart) => {
  const lineId = identityOf(line);
  const targetId = identityOf(target);
  const before = await cart.readCart();
  const old = findLine(before, cart.lineKey(), lineId);
  if (!old) throw failure('failed');
  const { quantity } = old;
  const start = countOf(before, targetId);
  const isWhole = (items) => countOf(items, targetId) - start >= quantity;
  const { items, line: heir } = await putNew(cart, { target, identity: targetId, before, start, quantity, isWhole });
  return { isChanged: true, html: await removeOld(cart, { items, identity: lineId, quantity, heir: heir.key, isWhole }) };
};

/* --- the dialog --- */

const parse = (html) => {
  const doc = new DOMParser().parseFromString(html, 'text/html'); // inert: its scripts never run
  const product = doc.querySelector(PRODUCT);
  if (!product) throw new Error('line edit markup missing');
  return { doc, product };
};

const hasPlan = (product, plan) => product.dataset.sellingPlans.split(',').includes(String(plan));

// A line whose plan the variant lacks becomes a one-time purchase, said before saving; a variant sold only with a plan
// cannot be saved without one.
const applyPlan = (product, { plan }) => {
  const save = product.querySelector(SAVE);
  if (save.disabled || (plan && hasPlan(product, plan))) return; // sold out, or nothing changes
  const isPlanRequired = product.dataset.requiresPlan === 'true';
  save.disabled = isPlanRequired;
  product.toggleAttribute('data-plan-missing', isPlanRequired);
  product.toggleAttribute('data-plan-lost', !isPlanRequired && Boolean(plan));
};

const textOf = (root, key) => root.dataset['text' + key[0].toUpperCase() + key.slice(1)];

// What the options on screen mean for a save ('': nothing to tell)
const noteOf = (root) => {
  const product = root.querySelector(PRODUCT);
  if (!product || DEAD_ENDS.includes(root.dataset.state)) return '';
  if (product.hasAttribute('data-plan-missing')) return root.dataset.textPlanRequired || '';
  if (product.hasAttribute('data-plan-lost')) return root.dataset.textPlanNote || '';
  const save = product.querySelector(SAVE);
  return save.disabled ? save.textContent.trim() : ''; // its label tells why: sold out, or no such combination
};

// say(key, text): a key of STATES, or none = loaded. text replaces the string of the theme.
const sayInto = (root) => (key, text) => {
  const state = STATES[key];
  const message = key ? text || textOf(root, key) : '';
  if (state) root.dataset.state = state;
  else delete root.dataset.state;
  root.querySelector('[data-line-edit-status]').textContent = state === 'loading' ? message : noteOf(root);
  root.querySelector('[data-cart-tool-error]').textContent = state === 'loading' ? '' : message;
};

export const attach = (el, api, signal) => {
  const sheet = el.querySelector(SHEET);
  const root = sheet.querySelector('[data-cart-tool-src]');
  const content = root.querySelector('[data-line-edit-content]');
  const status = root.querySelector('[data-line-edit-status]');
  const firstFocus = sheet.querySelector('[command="close"]'); // where showModal() puts focus, however late this module is
  const say = sayInto(root);
  // the current opening, null while the dialog is closed: { abort, line (null until read), isSaving }
  let opening = null;
  let isReplacing = false; // a save is running, maybe of a dialog closed since
  // not empty: the cart on screen may not be the real one, and this tells why. The next opening redraws it first; the
  // queue writes the text on the line when that fails too.
  let staleText = '';

  const setBusy = (isBusy) => {
    if (isBusy) content.setAttribute('aria-busy', 'true');
    else content.removeAttribute('aria-busy');
  };
  const setSaving = (current, isSaving) => {
    current.isSaving = isSaving;
    setBusy(isSaving);
  };

  // through the queue: a change still on its way may give the line another key, variant or quantity
  const readLine = async (current) => {
    await api.enqueue(async ({ readCart, lineKey }) => {
      const item = (await readCart()).find(({ key }) => key === lineKey());
      if (!item) throw new Error('line'); // the queue redraws the cart, which closes the dialog of a line that is gone
      current.line = { ...describe(item), url: item.url };
      return { isChanged: Boolean(staleText), staleText }; // true: the queue redraws the cart, and rejects when it cannot
    }, sheet.dataset.editKey);
    staleText = '';
  };

  const takeLine = async (current, reading) => {
    // safe to ignore here: no line is handled below; a line whose redraw failed makes fill() reject, and open() says so
    await reading.catch(() => {});
    if (opening !== current) return;
    if (!current.line) { // nothing can be saved without it: the same way out as options that did not load
      current.abort.abort();
      if (content.contains(document.activeElement)) firstFocus.focus();
      content.replaceChildren();
      setBusy(false);
      say('error');
      return;
    }
    const product = content.querySelector(PRODUCT);
    if (!product) return; // render() does the rest
    applyPlan(product, current.line);
    const note = noteOf(root);
    // while loading, the end of the request tells it; "Sold out" is there already and must not be read twice
    if (root.dataset.state !== STATES.loading && status.textContent !== note) status.textContent = note;
  };

  const fill = async (current, reading) => {
    const request = current.abort.signal;
    // the line is being replaced by a save still running: its URL is known after that. A stale cart is redrawn before
    // there is anything to save; when that fails, so does this opening.
    if (isReplacing || staleText) await reading;
    const url = current.line?.url || sheet.dataset.editUrl;
    const form = await import(new URL(root.dataset.productFormSrc, location.href));
    const render = (html) => {
      const { doc, product } = parse(html);
      const shown = document.importNode(product, true);
      if (current.line) applyPlan(shown, current.line);
      content.replaceChildren(shown);
      form.installStyle(root, doc);
    };
    const html = await form.fetchHtml(form.productSectionUrl(url, SECTION_ID), request);
    request.throwIfAborted();
    render(html);
    form.bindProductForm(content, {
      signal: request,
      sectionUrl: (optionValues) => form.productSectionUrl(url, SECTION_ID, optionValues),
      render,
      say
    });
  };

  const open = async () => {
    if (opening) return;
    const current = { abort: new AbortController(), line: null, isSaving: false };
    opening = current;
    const reading = readLine(current);
    takeLine(current, reading);
    say('loading');
    setBusy(true);
    let result; // undefined: loaded
    try {
      await fill(current, reading);
    } catch {
      result = 'error'; // shown in the dialog; opening it again tries again
    }
    if (opening !== current) return;
    setBusy(false);
    say(result);
    // focus the customer has moved meanwhile stays where it is, also when it left the close button for nothing (body)
    if (document.activeElement === firstFocus) content.querySelector(CHOSEN_OPTION)?.focus();
  };

  const close = () => {
    opening?.abort.abort();
    opening = null;
    setBusy(false);
    content.replaceChildren();
    say();
  };

  const showFailure = ({ key = 'failed', text }) => {
    setSaving(opening, false);
    if (DEAD_ENDS.includes(key)) firstFocus.focus(); // the options and Save are about to be hidden
    if (key === 'plan') say(); // the text about the plan is on screen by now
    else say(key, text);
  };

  // The queue job of a save. product: the options as they were when Save was pressed. The line may be read only after that
  // (a cart change was on its way); what it then tells about the plan must be seen before saving.
  const saveJob = (current, product) => {
    const isPlanShown = Boolean(current.line);
    return async (cart) => {
      const { line } = current;
      if (!line) throw failure('failed');
      const variantId = Number(product.dataset.variantId);
      if (variantId === line.variantId) return { isChanged: false };
      const isPlanKept = hasPlan(product, line.plan);
      const isPlanTold = isPlanKept || !(line.plan || product.dataset.requiresPlan === 'true');
      if (!isPlanShown && !isPlanTold) throw failure('plan');
      return replaceLine({ line, target: { ...line, variantId, plan: isPlanKept ? line.plan : null } })(cart);
    };
  };

  const save = async (current, product) => {
    setSaving(current, true);
    say('saving');
    isReplacing = true;
    const job = saveJob(current, product);
    let result = null; // null: not saved
    let lineKey = null; // still answers after the job: the old line may have a new key by then
    let error = null;
    let isDrawn = true;
    try {
      await api.enqueue(async (cart) => {
        lineKey = cart.lineKey;
        result = await job(cart);
        return { ...result, staleText: root.dataset.textSavedStale };
      }, sheet.dataset.editKey);
    } catch (reason) {
      isDrawn = false;
      if (!result) error = reason; // after a save only the redraw can have failed: the queue writes staleText on the line
      if (result || DEAD_ENDS.includes(reason.key)) staleText = textOf(root, result ? 'savedStale' : reason.key);
    }
    isReplacing = false;
    if (signal.aborted) return;
    // else closed meanwhile, or open for another line: neither its content nor focus is ours
    const isShown = opening === current && sheet.open;
    if (!error) {
      if (result.isChanged && isDrawn) api.say(root.dataset.textSaved); // held until the dialog is closed
      if (isShown) sheet.close(); // focus goes to the pencil of data-edit-key: the new line since the redraw
    } else if (isShown) showFailure(error);
    else api.reportLine(lineKey(), error.text || textOf(root, error.key || 'failed') || root.dataset.textFailed);
  };

  const submit = () => {
    const product = content.querySelector(PRODUCT);
    if (!product || [STATES.loading, ...DEAD_ENDS].includes(root.dataset.state)) return;
    if (product.querySelector(SAVE).disabled) return;
    if (Number(product.dataset.variantId) === opening.line?.variantId) sheet.close();
    else save(opening, product);
  };

  const onSheet = (type, handler) =>
    el.addEventListener(type, (event) => { if (event.target === sheet) handler(); }, { signal });
  onSheet('overlay:open', open);
  onSheet('overlay:close', close);
  // while saving, the choice stays as it was sent: a cancelled click (arrow keys make one too) leaves the radios unchanged
  content.addEventListener('click', (event) => { if (opening?.isSaving) event.preventDefault(); }, { capture: true, signal });
  signal.addEventListener('abort', close, { once: true });
  if (sheet.open) open(); // opened before this module arrived

  return { submit };
};
