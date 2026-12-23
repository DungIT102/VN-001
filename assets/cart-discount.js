/* cart-discount: lazy ES module of the discount code tool, import()ed by cart-drawer-update.js when the tool opens.
   attach(el, api, signal) serves every [data-cart-discount] inside the cart host el and returns { submit(controlId) }.
   Writes go through api.enqueue() only. POST cart/update.js { discount: "A,B" } REPLACES the whole list and keeps
   rejected codes with applicable:false, so a rejected code is posted again without it.
   Success is read by the cart's live region (api.say); errors go to the [data-discount-error] line of the instance.
   Codes and texts are only ever written with textContent / setAttribute. */
const ROOT = '[data-cart-discount]';
const INPUT = '[data-discount-code]';
const ERROR = '[data-discount-error]';
const cartRoot = () => (window.Shopify && window.Shopify.routes && window.Shopify.routes.root) || '/';
const isSame = (code) => (other) => other.toLowerCase() === code.toLowerCase();
const usable = (list = []) => list.filter((entry) => entry.applicable).map((entry) => entry.code);
// replacer functions: a code may contain `$&`
const fill = (text, code, old = '') => text.replace('[code]', () => code).replace('[old]', () => old);

async function readCodes(signal) {
  const res = await fetch(cartRoot() + 'cart.js', { signal, headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(res.status);
  return usable((await res.json()).discount_codes);
}

async function sendCodes({ post, sectionId }, codes) {
  const body = { discount: codes.join(','), sections: [sectionId], sections_url: location.pathname };
  const res = await post('cart/update.js', body);
  if (!res.ok) throw new Error(res.status);
  const data = await res.json();
  const list = data.discount_codes || [];
  return {
    codes: usable(list),
    hasRejected: list.some((entry) => !entry.applicable),
    html: data.sections && data.sections[sectionId]
  };
}

// Each write resolves { isChanged, codes, html?, kind?, replaced? }; codes is the list the server now applies.
async function addCode(tools, code, signal) {
  const before = await readCodes(signal);
  if (before.some(isSame(code))) return { isChanged: false, kind: 'duplicate', codes: before };
  let answer = await sendCodes(tools, [...before, code]);
  const isAccepted = answer.codes.some(isSame(code));
  if (answer.hasRejected) answer = await sendCodes(tools, isAccepted ? answer.codes : before);
  if (!isAccepted) return { isChanged: false, kind: 'invalid', codes: before };
  const replaced = before.filter((old) => !answer.codes.some(isSame(old)));
  return { isChanged: true, kind: replaced.length ? 'replaced' : 'applied', replaced, codes: answer.codes, html: answer.html };
}

async function dropCode(tools, code, signal) {
  const before = await readCodes(signal);
  let answer = await sendCodes(tools, before.filter((other) => !isSame(code)(other)));
  if (answer.hasRejected) answer = await sendCodes(tools, answer.codes);
  return { isChanged: true, codes: answer.codes, html: answer.html };
}

function buildItem(root, code, index) {
  const item = root.querySelector('template[data-discount-item]').content.firstElementChild.cloneNode(true);
  item.querySelector('[data-discount-name]').textContent = code;
  const button = item.querySelector('[data-discount-remove]');
  button.id = root.querySelector(INPUT).id.replace(/-Code$/, '-Remove-') + (index + 1);
  button.setAttribute('aria-label', fill(root.dataset.textRemove, code));
  return item;
}

// Unchanged codes are left alone: rebuilding would drop the focus on a remove button.
function drawList(root, codes) {
  const list = root.querySelector('[data-discount-list]');
  const shown = Array.from(list.querySelectorAll('[data-discount-name]'), (node) => node.textContent);
  if (JSON.stringify(shown) === JSON.stringify(codes)) return;
  list.replaceChildren(...codes.map((code, index) => buildItem(root, code, index)));
  list.hidden = !codes.length;
}

function clearError(root) {
  root.querySelector(ERROR).textContent = '';
  root.querySelector(INPUT).removeAttribute('aria-invalid');
}

export function attach(el, api, signal) {
  let codes = []; // applicable codes, last known from the server
  let version = 0; // a read that started before a newer answer is dropped
  const pending = new Set(); // actions waiting in the queue: a repeated Enter or click is ignored

  const rootOf = (controlId) => {
    const control = el.querySelector('#' + CSS.escape(controlId));
    return control && control.closest(ROOT);
  };
  const drawAll = () => el.querySelectorAll(ROOT).forEach((root) => drawList(root, codes));

  const sync = async () => {
    const mine = ++version;
    try {
      const next = await readCodes(signal);
      if (mine !== version) return;
      codes = next;
      drawAll();
    } catch (error) {
      // the list keeps what it had; the next Apply or remove reports a network problem
    }
  };

  const showError = (inputId, kind, code, isFieldError = true) => {
    const root = rootOf(inputId);
    if (!root) return;
    const text = kind === 'network' ? root.dataset.textNetwork : root.getAttribute('data-text-' + kind);
    root.querySelector(ERROR).textContent = fill(text, code);
    if (isFieldError) root.querySelector(INPUT).setAttribute('aria-invalid', 'true');
  };

  // Queues `write` and returns its result once the cart is redrawn; null when it is a repeat or it failed.
  const runAction = async (key, inputId, write) => {
    if (pending.has(key)) return null;
    pending.add(key);
    let result = null;
    try {
      await api.enqueue(async (tools) => {
        result = await write(tools);
        version += 1; // a read still in flight is older than this answer
        codes = result.codes;
        return result;
      });
      drawAll();
      return result;
    } catch (error) {
      if (!signal.aborted) showError(inputId, 'network', '', key.startsWith('add:'));
      return null;
    } finally {
      pending.delete(key);
    }
  };

  const submit = async (controlId) => {
    const root = rootOf(controlId);
    if (!root) return;
    const input = root.querySelector(INPUT);
    const inputId = input.id;
    const code = input.value.trim();
    clearError(root);
    if (!code) return showError(inputId, 'empty', code);
    if (code.includes(',')) return showError(inputId, 'invalid', code); // a comma would send several codes

    const result = await runAction('add:' + code.toLowerCase(), inputId, async (tools) => {
      const added = await addCode(tools, code, signal);
      const field = el.querySelector('#' + CSS.escape(inputId));
      // cleared before the redraw, which keeps typed text
      if (added.isChanged && field && field.value.trim() === code) field.value = '';
      return added;
    });
    if (!result) return;
    if (!result.isChanged) return showError(inputId, result.kind, code);
    const text = rootOf(inputId)?.getAttribute('data-text-' + result.kind);
    if (text) api.say(fill(text, code, result.replaced.join(', ')));
  };

  // Lost focus = body, or an ancestor of the tool such as <dialog> or <main> (WebKit: a clicked button never had it).
  // Focus anywhere else means the customer moved on while the request ran.
  const refocus = (inputId) => {
    const root = rootOf(inputId);
    if (!root) return;
    const active = document.activeElement;
    if (!active || active.contains(root) || root.contains(active)) root.querySelector(INPUT).focus();
  };

  const remove = async (button) => {
    const root = button.closest(ROOT);
    const inputId = root.querySelector(INPUT).id;
    const code = button.parentElement.querySelector('[data-discount-name]').textContent;
    const text = fill(root.dataset.textRemoved, code);
    clearError(root);
    const result = await runAction('remove:' + code.toLowerCase(), inputId, (tools) => dropCode(tools, code, signal));
    if (!result) return;
    refocus(inputId);
    api.say(text);
  };

  el.addEventListener('click', (event) => {
    const button = event.target.closest('[data-discount-remove]');
    if (button) remove(button);
  }, { signal });
  el.addEventListener('input', (event) => {
    if (event.target.matches(INPUT)) clearError(event.target.closest(ROOT));
  }, { signal });
  el.addEventListener('toggle', (event) => {
    if (event.target.open && event.target.querySelector(ROOT)) sync();
  }, { capture: true, signal });
  el.addEventListener('cart-tools:swap', drawAll, { signal });
  if (el.querySelector('[data-cart-tool][open] ' + ROOT)) sync(); // opened before this module arrived

  return { submit };
}
