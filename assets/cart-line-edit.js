/* cart-line-edit: tool module of the "Edit options" dialog of a cart line (snippets/cart-line-edit-dialog.liquid), imported
   by cart-drawer-update.js the first time the dialog opens; attach(el, api, signal) returns { submit(controlId) }.
   The loader (cart-drawer.js, cart-page.js) has written the line on the dialog: data-edit-url (read anew at each opening)
   and data-edit-key. Each opening fetches the section cart-line-edit with that URL, then product-form.js does the option
   changes (last one wins, a failed one goes back to the previous choice).
   State, on the [data-cart-tool-src] root: data-state="loading" | "error" (none: loaded) with its text in
   [data-line-edit-status] or [data-cart-tool-error]. aria-busy, while a request runs, is on [data-line-edit-content] only:
   the two message lines are outside it, because screen readers may hold back live regions inside a busy element.
   Closing cancels the requests and empties the content: on the cart page two of these dialogs share the ids of the section. */
const SECTION_ID = 'cart-line-edit';
const SHEET = 'dialog[data-cart-tool="line-edit"]';
const CHOSEN_OPTION = 'input[data-option-input]:checked';

// key: 'loading' | 'error'; none = loaded, nothing to say
const sayInto = (root) => (key) => {
  root.querySelector('[data-line-edit-status]').textContent = key === 'loading' ? root.dataset.textLoading : '';
  root.querySelector('[data-cart-tool-error]').textContent = key === 'error' ? root.dataset.textError : '';
  if (key) root.dataset.state = key;
  else delete root.dataset.state;
};

export const attach = (el, api, signal) => {
  const sheet = el.querySelector(SHEET);
  const root = sheet.querySelector('[data-cart-tool-src]');
  const content = root.querySelector('[data-line-edit-content]');
  const firstFocus = sheet.querySelector('[command="close"]'); // where showModal() puts focus, however late this module is
  const say = sayInto(root);
  let opening = null; // AbortController of the current opening; null while the dialog is closed

  const render = (html, installStyle) => {
    const doc = new DOMParser().parseFromString(html, 'text/html'); // inert: its scripts never run
    const product = doc.querySelector('[data-line-edit-product]');
    if (!product) throw new Error('line edit markup missing');
    content.replaceChildren(document.importNode(product, true));
    installStyle(root, doc);
  };

  const fill = async (request) => {
    const url = sheet.dataset.editUrl;
    const form = await import(new URL(root.dataset.productFormSrc, location.href));
    const html = await form.fetchHtml(form.productSectionUrl(url, SECTION_ID), request);
    if (request.aborted) return;
    render(html, form.installStyle);
    form.bindProductForm(content, {
      signal: request,
      sectionUrl: (optionValues) => form.productSectionUrl(url, SECTION_ID, optionValues),
      render: (markup) => render(markup, form.installStyle),
      say
    });
  };

  const open = async () => {
    if (opening) return;
    opening = new AbortController();
    const request = opening.signal;
    say('loading');
    content.setAttribute('aria-busy', 'true');
    let result; // undefined: loaded
    try {
      await fill(request);
    } catch {
      result = 'error'; // shown in the dialog; opening it again tries again
    }
    if (request.aborted) return;
    content.removeAttribute('aria-busy');
    say(result);
    // focus the customer has moved meanwhile stays where it is, also when it left the close button for nothing (body)
    if (document.activeElement === firstFocus) content.querySelector(CHOSEN_OPTION)?.focus();
  };

  const close = () => {
    opening?.abort();
    opening = null;
    content.removeAttribute('aria-busy');
    content.replaceChildren();
    say();
  };

  const onSheet = (type, handler) =>
    el.addEventListener(type, (event) => { if (event.target === sheet) handler(); }, { signal });
  onSheet('overlay:open', open);
  onSheet('overlay:close', close);
  signal.addEventListener('abort', close, { once: true });
  if (sheet.open) open(); // opened before this module arrived

  return { submit() {} }; // saving: PRD-20d T03b
};
