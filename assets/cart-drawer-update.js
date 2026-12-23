/* cart-drawer-update: lazy ES module loaded by cart-drawer.js (data-update-src) on first open or first cart:refresh.
   attach(el, signal, scope = DRAWER) wires the cart updates (Cart AJAX API: /cart/change.js with bundled section HTML, /cart/update.js for the note)
   and returns { refresh, announce('added') } (announce reads the "added" live string of the last refresh;
   empty after a failed or aborted refresh, so it stays silent). Every listener and request is tied to `signal`
   (aborted in disconnectedCallback).
   attach() also returns enqueue(job) and say(text) for the lazy tool modules: a tool is a [data-cart-tool] details whose
   [data-cart-tool-src] module is import()ed when it opens, then attach(el, api, signal) returns { submit(controlId) }.
   job({ post, sectionId }) resolves { isChanged, html } and runs while no other cart write is in flight; enqueue settles
   after the cart is redrawn. A redraw keeps open tools, typed text and focus, and fires cart-tools:swap on el.
   scope maps roles to CSS selectors inside el (content, live, items, empty, note, count?, title?, footer?) plus errorPrefix
   (id prefix of the per-line error node, searched inside el). Optional keys switch their step off when absent, so the
   cart page can reuse the module. Without content attach is a no-op.
   Fires cart:updated on document ({ detail: { source: el.id } }) once per chain with >= 1 successful change/update
   (a tool job that fails after a write counts); never from refresh() alone. aria-busy="true" on scope.content while a request runs. */
const DRAWER = {
  content: '#CartDrawer-Content',
  live: '#CartDrawer-Live',
  items: '#CartDrawer-Items',
  empty: '.cart-drawer__empty-message',
  note: '#CartDrawer-Note',
  errorPrefix: 'CartLine-Error-',
  title: '#CartDrawer-Dialog-title',
  footer: '.overlay-dialog__footer',
  count: '#CartDrawer-CountTemplate'
};
const root = () => (window.Shopify && window.Shopify.routes && window.Shopify.routes.root) || '/';
const post = (path, body, signal) => fetch(root() + path, {
  method: 'POST',
  signal,
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
  body: JSON.stringify(body)
});
const copyNodes = (node) => Array.from(node.childNodes, (child) => document.importNode(child, true));
const byId = (el, id) => el.querySelector('#' + CSS.escape(id));

// What a redraw would lose: open tools, typed text and the focused control. Only fields the user changed are kept,
// so that an untouched note never overwrites the one saved from the other cart.
function rememberView(el, regions, noteSelector) {
  const active = document.activeElement;
  const isRedrawn = active && active.id && regions.some((region) => region && region.contains(active));
  const fields = el.querySelectorAll('[data-cart-tool] input, [data-cart-tool] textarea, ' + noteSelector);
  return {
    open: Array.from(el.querySelectorAll('[data-cart-tool][open] > summary[id]'), (summary) => summary.id),
    typed: Array.from(fields).filter((f) => f.id && f.value !== f.defaultValue).map((f) => [f.id, f.value]),
    focus: isRedrawn ? { id: active.id, start: active.selectionStart, end: active.selectionEnd } : null
  };
}

function restoreView(el, view) {
  for (const id of view.open) {
    const summary = byId(el, id);
    if (summary) summary.parentElement.open = true;
  }
  for (const [id, value] of view.typed) {
    const field = byId(el, id);
    if (field) field.value = value;
  }
  el.dispatchEvent(new CustomEvent('cart-tools:swap'));
}

function restoreCaret(el, focus) {
  const node = focus && byId(el, focus.id);
  if (!node) return;
  node.focus({ preventScroll: true });
  if (typeof focus.start === 'number') node.setSelectionRange(focus.start, focus.end);
}

const showLoadError = (root) => {
  const line = root && root.querySelector('[data-discount-error]');
  if (line) line.textContent = root.dataset.textNetwork || '';
};

// Imports a tool module the first time its details opens, once per URL, and routes the tool forms to it.
function bindTools(el, signal, api) {
  // Keyed by path: redrawn HTML may name the same file on another host (theme dev does), and a second
  // import would attach the tool twice.
  const modules = new Map(); // path -> promise of the tool; null when the import failed (not retried)
  const load = (details) => {
    const root = details.querySelector('[data-cart-tool-src]');
    if (!root) return Promise.resolve(null);
    const src = root.dataset.cartToolSrc;
    const path = new URL(src, location.href).pathname;
    if (!modules.has(path)) {
      modules.set(path, import(src)
        .then((mod) => (signal.aborted ? null : mod.attach(el, api, signal)))
        .catch(() => { showLoadError(root); return null; }));
    }
    return modules.get(path);
  };

  el.addEventListener('toggle', (event) => {
    if (event.target.matches('[data-cart-tool]') && event.target.open) load(event.target);
  }, { capture: true, signal }); // toggle does not bubble
  el.addEventListener('submit', (event) => {
    const form = event.target;
    if (!form.matches('[data-cart-tool-form]')) return;
    event.preventDefault();
    // Enter clicks the FIRST button of the form, so the focused field names the instance before the submitter does
    const control = [document.activeElement, event.submitter].find((node) => node && node.form === form);
    const details = control && control.closest('[data-cart-tool]');
    if (!details) return;
    load(details).then((tool) => {
      if (tool) tool.submit(control.id);
      else showLoadError(details.querySelector('[data-cart-tool-src]'));
    });
  }, { signal });
  el.querySelectorAll('[data-cart-tool][open]').forEach(load);
}

export function attach(el, signal, scope = DRAWER) {
  if (!scope.content) return { refresh() {}, announce() {} };
  // Serialized queue: at most ONE Cart API request in flight. While busy, new actions only overwrite the wanted
  // state (want: key -> latest quantity, wantNote: latest note, reload: refresh requested); run() drains it.
  let busy = false;
  let reload = false;
  let wantNote = null;
  let focusTarget = null;
  let chain = null;
  let isSwapping = false; // removing a focused field fires focusout/change; that is not a user action
  const want = new Map();
  const jobs = []; // tool writes waiting for their turn
  const sent = new Map(); // key -> quantity of the last request in flight / just done; cleared when new HTML is applied
  let committed = new WeakMap(); // field -> last quantity committed from it (Enter then a late change on the same field)
  const ctrl = { signal };
  let messages = { updated: '', removed: '', added: '' }; // live strings read from the NEW content of the last response
  let liveTimer = 0;

  const lineError = (key) => el.querySelector('#' + CSS.escape(scope.errorPrefix + key));

  // Clear, then write on a later tick so an identical repeated string is still announced.
  const say = (text) => {
    const live = el.querySelector(scope.live);
    if (!live || !text) return;
    clearTimeout(liveTimer);
    live.textContent = '';
    liveTimer = setTimeout(() => { if (!signal.aborted) live.textContent = text; }, 50);
  };
  signal.addEventListener('abort', () => clearTimeout(liveTimer), { once: true });

  const setBusy = (on) => {
    const content = el.querySelector(scope.content);
    if (content) { if (on) content.setAttribute('aria-busy', 'true'); else content.removeAttribute('aria-busy'); }
  };
  const fail = () => {
    focusTarget = null;
    committed = new WeakMap();
    for (const field of el.querySelectorAll('[data-quantity-field]')) field.value = field.defaultValue;
  };

  const restoreFocus = ({ key, kind }) => {
    const line = el.querySelector('[data-key="' + CSS.escape(key) + '"]');
    let target = null;
    if (line && kind !== 'remove') {
      target = line.querySelector(kind === 'field' ? '[data-quantity-field]' : '[data-quantity-action="' + kind + '"]');
    }
    if (!target) target = el.querySelector(scope.items) || el.querySelector(scope.empty);
    if (!target) return;
    if (!target.hasAttribute('tabindex') && target.tabIndex < 0) target.tabIndex = -1;
    target.focus();
  };

  // Overlay-only steps (run when scope.title / scope.footer exist): heading text and footer swap.
  const applyOverlay = (doc) => {
    const title = scope.title && el.querySelector(scope.title);
    const nextTitle = scope.title && doc.querySelector(scope.title);
    if (title && nextTitle) title.textContent = nextTitle.textContent;
    if (!scope.footer) return;
    const footer = el.querySelector(scope.footer);
    const nextFooter = doc.querySelector(scope.footer);
    if (!nextFooter) {
      if (footer) footer.remove();
      return;
    }
    if (footer) {
      footer.replaceChildren(...copyNodes(nextFooter));
    } else {
      const panel = el.querySelector('.overlay-dialog__panel');
      if (panel) panel.append(document.importNode(nextFooter, true));
    }
  };

  const applyCount = (doc) => {
    const template = scope.count && doc.querySelector(scope.count);
    const bubble = template && template.content.firstElementChild;
    if (!bubble) return;
    for (const count of document.querySelectorAll('[data-cart-count]')) count.replaceWith(document.importNode(bubble, true));
  };

  const apply = (html, ctrl) => {
    if (ctrl.signal.aborted) return;
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const content = el.querySelector(scope.content);
    const next = doc.querySelector(scope.content);
    if (!content || !next) throw new Error('section');
    const body = el.querySelector('.overlay-dialog__body');
    const scrollTop = body ? body.scrollTop : 0;
    const hadFocus = content.contains(document.activeElement);
    const view = rememberView(el, [content, scope.footer && el.querySelector(scope.footer)], scope.note);

    isSwapping = true;
    content.replaceChildren(...copyNodes(next));
    sent.clear(); // after the swap: events fired while the old fields are removed still see `sent`
    applyOverlay(doc);
    isSwapping = false;
    restoreView(el, view);
    applyCount(doc);

    if (body) body.scrollTop = scrollTop;
    messages = { updated: next.dataset.liveUpdated || '', removed: next.dataset.liveRemoved || '', added: next.dataset.liveAdded || '' };

    const target = focusTarget;
    focusTarget = null;
    if (target && (target.force || hadFocus)) restoreFocus(target);
    else restoreCaret(el, view.focus);
  };

  const load = async (ctrl) => {
    const id = el.dataset.sectionId;
    const res = await fetch(root() + '?sections=' + encodeURIComponent(id), { signal: ctrl.signal, headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(res.status);
    const data = await res.json();
    if (!data[id]) throw new Error('section');
    apply(data[id], ctrl);
  };

  // Runs one tool job. A failed job redraws the cart BEFORE rejecting, so that the caller's error is not swapped away.
  const runJob = async ({ job, resolve, reject }) => {
    let isChanged = false;
    let hasWritten = false; // a job may fail after one of its posts was saved: the other cart must still hear of it
    const send = async (path, body) => {
      const res = await post(path, body, signal);
      if (res.ok) hasWritten = true;
      return res;
    };
    try {
      const result = await job({ post: send, sectionId: el.dataset.sectionId });
      isChanged = result.isChanged;
      if (isChanged) {
        if (result.html) apply(result.html, ctrl); else await load(ctrl);
      }
      resolve();
    } catch (error) {
      isChanged = hasWritten;
      if (!signal.aborted) await load(ctrl).catch(fail);
      reject(error);
    }
    return isChanged;
  };

  const writeNote = async (note) => {
    const saved = await post('cart/update.js', { note }, signal).catch(() => null);
    const isSaved = Boolean(saved && saved.ok);
    const field = el.querySelector(scope.note);
    // saved text is no longer "typed": the next redraw takes the server's
    if (field && isSaved) field.defaultValue = note;
    else if (field) committed.delete(field);
    return isSaved;
  };

  const drain = async () => {
    setBusy(true);
    const id = el.dataset.sectionId;
    let liveKind = null; // 'updated' | 'removed' for the LAST successful user action of this chain; null = stay silent
    let lastKey = null;
    let isUpdated = false; // at least one change/update succeeded in this chain
    try {
      for (;;) {
        let html = null;
        let changed = false;
        let stale = false;
        const errors = new Map();
        while (want.size || wantNote !== null) {
          if (wantNote !== null) {
            const note = wantNote;
            wantNote = null;
            if (await writeNote(note)) isUpdated = true;
            continue;
          }
          const [key, w] = want.entries().next().value;
          want.delete(key);
          lastKey = key;
          focusTarget = { key, kind: w.kind, force: w.force };
          sent.set(key, w.quantity);
          const res = await post('cart/change.js', { id: key, quantity: w.quantity, sections: [id], sections_url: location.pathname }, signal);
          const data = await res.json();
          changed = true;
          if (res.status === 422) {
            stale = true;
            sent.delete(key);
            errors.set(key, data.description || data.message || '');
          } else if (!res.ok) {
            throw new Error(res.status);
          } else {
            errors.delete(key);
            isUpdated = true;
            liveKind = w.quantity === 0 ? 'removed' : 'updated';
            html = data.sections && data.sections[id];
            stale = !html;
          }
        }
        if (changed || reload) {
          reload = false;
          if (html && !stale) apply(html, ctrl); else await load(ctrl); // only the LAST response is applied
          for (const [key, text] of errors) {
            const error = lineError(key);
            if (error) error.textContent = text;
          }
        }
        if (jobs.length && !want.size && wantNote === null && (await runJob(jobs.shift()))) isUpdated = true;
        if (!want.size && wantNote === null && !reload && !jobs.length) break;
      }
      if (liveKind) say(messages[liveKind]); // exactly once per chain
    } catch (error) {
      if (!signal.aborted) {
        want.clear();
        sent.clear();
        wantNote = null;
        reload = false;
        focusTarget = null;
        try { await load(ctrl); } catch (e) { fail(); } // resync the DOM with the server
        if (!signal.aborted) {
          // network error: on the failing line if it survived the resync, else in the live region
          const text = el.dataset.errorNetwork || '';
          const failedLine = lastKey && lineError(lastKey);
          if (failedLine) failedLine.textContent = text; else say(text);
        }
      }
    } finally {
      busy = false;
      setBusy(false);
      // single emit point: the cart changed even if a later request in the chain failed
      if (isUpdated && !signal.aborted) document.dispatchEvent(new CustomEvent('cart:updated', { detail: { source: el.id } }));
    }
    // actions that arrived while the catch branch was reloading
    if (!signal.aborted && (want.size || wantNote !== null || reload || jobs.length)) return run();
  };

  const run = () => {
    if (!busy) {
      busy = true;
      chain = drain();
    }
    return chain;
  };

  const refresh = () => {
    focusTarget = null;
    reload = true;
    messages.added = ''; // only a successful apply() sets it again, so announce('added') stays silent after a failed refresh
    return run();
  };

  const update = (key, quantity, kind, force) => {
    // same quantity already wanted / in flight / just sent (Enter keydown + change on one field): skip
    if ((want.has(key) ? want.get(key).quantity : sent.get(key)) === quantity) return;
    want.set(key, { quantity, kind, force });
    run();
  };

  const enqueue = (job) => new Promise((resolve, reject) => {
    jobs.push({ job, resolve, reject });
    run();
  });

  // on change, and on focusout for text put back by a redraw (which fires no change)
  const saveNote = (field) => {
    if (isSwapping || committed.get(field) === field.value) return;
    committed.set(field, field.value);
    wantNote = field.value;
    run();
  };

  const commit = (field, force) => {
    const line = field.closest('[data-key]');
    const qty = parseInt(field.value, 10);
    // late change/blur from a field already replaced by apply() is never a user action
    if (!line || !el.contains(field)) return;
    if (isNaN(qty) || qty < 0) {
      field.value = field.defaultValue;
      return;
    }
    if ((!force && committed.get(field) === qty) || (!busy && qty === Number(field.defaultValue))) return;
    committed.set(field, qty);
    update(line.dataset.key, qty, 'field', force);
  };

  el.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const line = target && target.closest('[data-key]');
    if (!line || !el.contains(line)) return;
    const step = target.closest('[data-quantity-action]');
    const field = line.querySelector('[data-quantity-field]');
    if (step && field) {
      const kind = step.dataset.quantityAction;
      let qty = Math.max(0, (parseInt(field.value, 10) || 0) + (kind === 'increase' ? 1 : -1));
      const max = parseInt(field.max, 10);
      if (max > 0 && qty > max) qty = max;
      field.value = qty; // fast clicks keep counting from the latest value
      committed.delete(field);
      update(line.dataset.key, qty, kind, true);
    } else if (target.closest('.cart-line-item__remove')) {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      update(line.dataset.key, 0, 'remove', true);
    }
  }, { signal });
  el.addEventListener('keydown', (event) => {
    const field = event.target instanceof Element && event.target.closest('[data-quantity-field]');
    if (event.key !== 'Enter' || !field) return;
    event.preventDefault(); // implicit submit would trigger the Checkout button
    commit(field, true);
  }, { signal });
  el.addEventListener('change', (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    if (target.matches(scope.note)) {
      saveNote(target);
    } else if (target.matches('[data-quantity-field]')) {
      commit(target, false);
    }
  }, { signal });

  el.addEventListener('focusout', (event) => {
    const field = event.target;
    if (field.matches(scope.note) && field.value !== field.defaultValue) saveNote(field);
  }, { signal });

  const announce = (kind) => { if (kind === 'added') say(messages.added); };

  const api = { refresh, announce, enqueue, say };
  bindTools(el, signal, api);
  return api;
}
