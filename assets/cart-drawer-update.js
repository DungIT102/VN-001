/* cart-drawer-update: lazy ES module loaded by cart-drawer.js (data-update-src) on first open or first cart:refresh.
   attach(el, signal, scope = DRAWER) wires the cart updates (Cart AJAX API: /cart/change.js with bundled section HTML, /cart/update.js for the note)
   and returns { refresh, announce, enqueue, say, commit, currentKey, reportLine } (announce('added') reads the "added" live string of the
   last refresh; empty after a failed or aborted refresh, so it stays silent). Every listener and request is tied to
   `signal` (aborted in disconnectedCallback). commit(field, kind) sends the number of a quantity field as if it had
   just been entered; kind ('field' | 'increase' | 'decrease') says which control gets focus back. Only the drawer
   loader calls it, for what was pressed before this module was attached.
   enqueue(job, key?), say(text) and reportLine(key, text) are for the lazy tool modules: a tool is a [data-cart-tool]
   dialog (or details) whose [data-cart-tool-src] module is import()ed when it opens, then attach(el, api, signal) returns { submit(controlId) }.
   job({ post, readCart, lineKey, sectionId }) resolves { isChanged, html, staleText? } and runs while no other cart write is
   in flight; enqueue settles after the cart is redrawn, and rejects when the job failed or the old cart is still on
   screen. readCart(change?) resolves the lines of /cart.js or rejects; lineKey() is the
   server's key of the line enqueued with (key: as printed), moved along by each response, falsy when that line is lost.
   post(path, body, heir) with cart/change.js: heir is the key of the line that takes the place of a line set to 0, so that
   focus and data-edit-key move on to it; readCart({ key, quantity: 0, heir }) does the same when that answer never came.
   Until the redraw the numbers printed on those two lines mean nothing: a press there is not sent, but said, and redrawn.
   A saved job whose redraw fails twice is reported on its line, because the old cart is still on screen: with staleText,
   the tool's own sentence for that, else the network error.
   reportLine writes a failure on its line after the last redraw (said instead when the line is gone).
   A redraw keeps open tools, typed text and focus, and fires cart-tools:swap on el.
   The drawer's tools are dialogs (dialog[data-cart-tool]) after the drawer dialog, not inside it, so outside the redrawn
   regions, opened by a command="show-modal" button that may be redrawn: closing one saves the note and gives focus back
   (not when the drawer around the button is closed); one whose button is gone is closed. A dialog opened from a cart line
   carries data-edit-key, written by the loader on the press: the key printed on that line, moved along by each redraw
   (empty: the line is gone). Its button is the one of that line only. currentKey(key) gives the server's key of a printed one.
   A note that could not be saved stays typed, is shown on every scope.noteError match and said once. An open tool dialog
   locks scope.live: the latest sentence (and line refusals) is held and written when the dialog closes.
   scope maps roles to CSS selectors inside el (content, live, items, empty, note, noteError?, count?, title?, footer?) plus errorPrefix
   (id prefix of the per-line error node, searched inside el). Optional keys switch their step off when absent, so the
   cart page can reuse the module. Without content attach is a no-op.
   Fires cart:updated on document ({ detail: { source: el.id } }) once per chain with >= 1 successful change/update
   (a tool job that fails after a write counts); never from refresh() alone. aria-busy="true" on scope.content while a request runs.
   Every request gives up after REQUEST_LIMIT_MS, its answer included, and takes the failure path of its caller. On pagehide a
   note still waiting in the queue is sent at once.
   Line keys are not stable (an automatic discount gives a line a new key after a change), so every key held here is
   moved to the new one after each response; a line that cannot be told apart is dropped and the cart redrawn. */
const DRAWER = {
  content: '#CartDrawer-Content',
  live: '#CartDrawer-Live',
  items: '#CartDrawer-Items',
  empty: '.cart-drawer__empty-message',
  note: '#CartDrawer-Note',
  noteError: '[data-note-error]', // one line by the opener (redrawn with the footer), one in the note dialog
  errorPrefix: 'CartLine-Error-',
  title: '#CartDrawer-Dialog-title',
  footer: '.overlay-dialog__footer',
  count: '#CartDrawer-CountTemplate',
};
const root = () => (window.Shopify && window.Shopify.routes && window.Shopify.routes.root) || '/';
const REQUEST_LIMIT_MS = 15000; // slow 3G still makes it; a request never answered must not hold the queue for good
// One request and its whole answer within the limit, else it rejects. The answer is buffered, so reading it cannot hang.
// The limit aborts its own controller: `signal` stays unaborted, which tells a time-out (said) from a removal (silent).
const request = async (url, { signal, ...init }) => {
  const limit = new AbortController();
  const stop = () => limit.abort();
  if (signal.aborted) stop();
  signal.addEventListener('abort', stop);
  const timer = setTimeout(stop, REQUEST_LIMIT_MS);
  try {
    const res = await fetch(url, { ...init, signal: limit.signal });
    await res.clone().arrayBuffer();
    return res;
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', stop);
  }
};
const post = (path, body, signal, keepalive) =>
  request(root() + path, {
    method: 'POST',
    signal,
    keepalive,
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  });
const copyNodes = (node) =>
  Array.from(node.childNodes, (child) => document.importNode(child, true));
const byId = (el, id) => el.querySelector('#' + CSS.escape(id));

const variantOf = (key) => key.split(':')[0];
const REMOVED = ''; // a line the customer removed: gone like a lost one (null), but nothing to report

// Old key -> new key after a cart write, for lines [{ key, quantity }] in cart order. A re-keyed line is matched by
// position (same count, variant and quantity; for the changed line the quantity just sent), else only when it is the
// single re-keyed line of its variant on both sides. null: it cannot be told apart, so it must not be written to.
// Position relies on the server keeping the line order: measured 2026-12-23 with 2 and 3 discounted lines of one
// variant, 23 writes (quantity up / down / equal, discount code applied / removed), 0 reorders.
function matchKeys(before, after, change) {
  const oldKeys = new Set(before.map((line) => line.key));
  const newKeys = new Set(after.map((line) => line.key));
  const gone = before.filter((line) => !newKeys.has(line.key));
  const fresh = after.filter((line) => !oldKeys.has(line.key));
  const isTwin = (line, twin) =>
    !oldKeys.has(twin.key) &&
    variantOf(twin.key) === variantOf(line.key) &&
    (change && line.key === change.key
      ? change.quantity === twin.quantity
      : line.quantity === null || line.quantity === twin.quantity);
  return new Map(
    before.map((line, index) => {
      if (newKeys.has(line.key)) return [line.key, line.key];
      if (before.length === after.length && isTwin(line, after[index]))
        return [line.key, after[index].key];
      const isSameVariant = (other) => variantOf(other.key) === variantOf(line.key);
      const olds = gone.filter(isSameVariant);
      const news = fresh.filter(isSameVariant);
      return [line.key, olds.length === 1 && news.length === 1 ? news[0].key : null];
    }),
  );
}

// Re-keys a Map in place, keeping its order; entries whose line was lost or removed are dropped.
function moveKeys(map, follow) {
  const entries = Array.from(map);
  map.clear();
  for (const [key, value] of entries) {
    const next = follow(key);
    if (next) map.set(next, value);
  }
}

// What a redraw would lose besides focus: open tools and typed text. Only fields the user changed are kept,
// so that an untouched note never overwrites the one saved from the other cart.
function rememberView(el, noteSelector) {
  const fields = el.querySelectorAll(
    '[data-cart-tool] input, [data-cart-tool] textarea, ' + noteSelector,
  );
  return {
    open: Array.from(
      el.querySelectorAll('[data-cart-tool][open] > summary[id]'),
      (summary) => summary.id,
    ),
    typed: Array.from(fields)
      .filter((f) => f.id && f.value !== f.defaultValue)
      .map((f) => [f.id, f.value]),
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

// finds a control of a cart line again within its line: the remove and product links carry only their class
const lineSelector = (node) => {
  const { quantityAction } = node.dataset;
  if (quantityAction) return '[data-quantity-action="' + quantityAction + '"]';
  if (node.matches('[data-quantity-field]')) return '[data-quantity-field]';
  return node.classList.length ? node.localName + '.' + CSS.escape(node.classList[0]) : null;
};

// The control holding focus inside a region about to be redrawn (null: focus is elsewhere). A line control is found
// again by line and kind, because line keys (and the ids built from them) change; any other control by its id.
function rememberSpot(regions, currentKey) {
  const active = document.activeElement;
  if (!active || !regions.some((region) => region && region.contains(active))) return null;
  const line = active.closest('[data-key]');
  return {
    id: active.id,
    key: line && currentKey(line.dataset.key),
    selector: line && lineSelector(active),
    start: active.selectionStart,
    end: active.selectionEnd,
  };
}

// false: the new HTML no longer has that control
function restoreSpot(el, spot) {
  if (!spot) return false;
  let node = null;
  if (spot.selector) {
    const line = spot.key && lineOf(el, spot.key);
    node = line && line.querySelector(spot.selector);
  } else if (spot.id) node = byId(el, spot.id);
  if (!node) return false;
  node.focus({ preventScroll: true });
  if (typeof spot.start === 'number') node.setSelectionRange(spot.start, spot.end);
  return true;
}

const lineOf = (el, key) => el.querySelector('[data-key="' + CSS.escape(key) + '"]');
// the button that opened this dialog; of a dialog opened from a cart line, the one in that line (null: the line is gone)
const openerOf = (el, sheet) => {
  const { editKey } = sheet.dataset;
  const owner = editKey === undefined ? el : lineOf(el, editKey);
  return (
    owner &&
    owner.querySelector('[command="show-modal"][commandfor="' + CSS.escape(sheet.id) + '"]')
  );
};
const openSheets = (el) => el.querySelectorAll('dialog[data-cart-tool][open]');

const showLoadError = (root) => {
  const line = root && root.querySelector('[data-cart-tool-error]');
  if (!line) return;
  line.textContent = root.dataset.textNetwork || '';
  root.dataset.state = 'error';
};

// Imports a tool module the first time its details or dialog opens, once per URL, and routes the tool forms to it.
function bindTools(el, signal, api) {
  // Keyed by path: redrawn HTML may name the same file on another host (theme dev does), and a second
  // import would attach the tool twice.
  const modules = new Map(); // path -> promise of the tool; null when the import failed (not retried)
  const load = (tool) => {
    const root = tool.querySelector('[data-cart-tool-src]');
    if (!root) return Promise.resolve(null);
    const src = root.dataset.cartToolSrc;
    const path = new URL(src, location.href).pathname;
    if (!modules.has(path)) {
      modules.set(
        path,
        import(new URL(src, location.href))
          .then((mod) => (signal.aborted ? null : mod.attach(el, api, signal)))
          .catch(() => null),
      ); // shown by open() and by the submit handler, each time
    }
    return modules.get(path);
  };
  const open = (tool) =>
    load(tool).then((handler) => {
      if (!handler) showLoadError(tool.querySelector('[data-cart-tool-src]'));
    });

  el.addEventListener(
    'toggle',
    (event) => {
      if (event.target.matches('[data-cart-tool]') && event.target.open) open(event.target);
    },
    { capture: true, signal },
  ); // toggle does not bubble
  // not every browser fires toggle on a dialog; where it does, open() running twice is harmless
  el.addEventListener(
    'overlay:open',
    (event) => {
      if (event.target.matches('[data-cart-tool]')) open(event.target);
    },
    { signal },
  );
  el.addEventListener(
    'submit',
    (event) => {
      const form = event.target;
      if (!form.matches('[data-cart-tool-form]')) return;
      event.preventDefault();
      // Enter clicks the FIRST button of the form, so the focused field names the instance before the submitter does
      const control = [document.activeElement, event.submitter].find(
        (node) => node && node.form === form,
      );
      const tool = control && control.closest('[data-cart-tool]');
      if (!tool) return;
      load(tool).then((handler) => {
        if (handler) handler.submit(control.id);
        else showLoadError(tool.querySelector('[data-cart-tool-src]'));
      });
    },
    { signal },
  );
  el.querySelectorAll('[data-cart-tool][open]').forEach(open);
}

export function attach(el, signal, scope = DRAWER) {
  if (!scope.content) return { refresh() {}, announce() {} };
  // Serialized queue: at most ONE Cart API request in flight (but the note sent on pagehide). While busy, new actions only overwrite the wanted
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
  let serverLines = null; // lines as the server last reported them; null: the same as the DOM
  let lastKey = null; // line of the last change request
  let notice = ''; // message that has no line to sit on; announced instead of the success string
  const renamed = new Map(); // key printed in the DOM -> current server key (null: lost, or REMOVED; until the next redraw)
  const merged = new Set(); // keys printed on a replaced line and on the one that took its place, until the next redraw
  const errors = new Map(); // key -> 422 message, written after the redraw
  const reports = new Map(); // key -> failure of a tool job, written once the queue is empty
  let running = null; // the entry of jobs being run
  const currentKey = (key) => (renamed.has(key) ? renamed.get(key) : key);
  const ctrl = { signal };
  let messages = { updated: '', removed: '', added: '' }; // live strings read from the NEW content of the last response
  let liveTimer = 0;
  let pending = ''; // latest sentence not written yet; an older one it replaces describes an older cart
  let isNoteFailed = false; // the last note write failed: its line is written again after each redraw
  let isNoteUnheard = false; // that failure has not been said yet

  const lineError = (key) => el.querySelector('#' + CSS.escape(scope.errorPrefix + key));

  const domLines = () =>
    Array.from(el.querySelectorAll('[data-key]'), (line) => {
      const field = line.querySelector('[data-quantity-field]');
      return { key: line.dataset.key, quantity: field ? Number(field.defaultValue) : null };
    });

  // Moves every key held here from the "before" lines to the "after" lines. change: the { key, quantity } just sent;
  // with heir, the removed line lives on as that one.
  const followKeys = (before, after, change) => {
    const isRemoval =
      Boolean(change) && change.quantity === 0 && !after.some((line) => line.key === change.key);
    const rest = isRemoval ? before.filter((line) => line.key !== change.key) : before;
    const next = matchKeys(rest, after, change);
    if (isRemoval) next.set(change.key, change.heir ? next.get(change.heir) || null : REMOVED);
    // a number asked for either line while they were being merged no longer means what the customer saw
    if (isRemoval && change.heir) {
      for (const key of [change.key, change.heir])
        if (want.delete(key)) notice = el.dataset.errorNetwork || '';
    }
    const follow = (key) => (next.has(key) ? next.get(key) : key);
    for (const { key } of domLines()) {
      const known = currentKey(key);
      if (isRemoval && change.heir && [change.key, change.heir].includes(known)) merged.add(key);
      renamed.set(key, follow(known));
    }
    // an action still waiting for a lost line is dropped below; the 422 message of a lost line says more, so it wins
    for (const key of want.keys()) if (follow(key) === null) notice = el.dataset.errorNetwork || '';
    for (const [key, text] of [...errors, ...reports]) if (follow(key) === null) notice = text;
    for (const map of [want, sent, errors, reports]) moveKeys(map, follow);
    for (const entry of running ? [running, ...jobs] : jobs) entry.key = follow(entry.key);
    if (focusTarget) focusTarget.key = follow(focusTarget.key);
    lastKey = follow(lastKey);
    return follow;
  };

  // For a response that lists the cart items while the DOM still shows the old lines. Without items the keys are
  // left as they are: the redraw that follows brings the server's.
  const followCart = (items, change) => {
    if (!Array.isArray(items)) return;
    const after = items.map(({ key, quantity }) => ({ key, quantity }));
    followKeys(serverLines || domLines(), after, change);
    serverLines = after;
  };

  // Clear, then write on a later tick so an identical repeated string is still announced.
  // A tool dialog locks the live region: nothing is written while one is open, and overlay:close calls again.
  // The note failure joins at write time, so it counts as said only once it is in the region.
  const say = (text) => {
    if (text) pending = text;
    const live = el.querySelector(scope.live);
    if (!live || openSheets(el).length || !(pending || isNoteUnheard)) return;
    clearTimeout(liveTimer);
    live.textContent = '';
    liveTimer = setTimeout(() => {
      if (signal.aborted || openSheets(el).length) return;
      const isNoteDue = isNoteUnheard && !busy; // while a request runs, the end of its chain says it
      live.textContent = [pending, isNoteDue && el.dataset.errorNote].filter(Boolean).join(' ');
      pending = '';
      if (isNoteDue) isNoteUnheard = false;
    }, 50);
  };
  signal.addEventListener('abort', () => clearTimeout(liveTimer), { once: true });

  // null when the cart cannot be read: that must not replace the refusal the customer is about to be shown.
  const readItems = async () => {
    const res = await request(root() + 'cart.js', { signal }).catch(() => null);
    const cart = res && res.ok ? await res.json().catch(() => null) : null;
    return cart && cart.items;
  };

  // for tool jobs, which must not go on without knowing the cart
  const readCart = async (change) => {
    const items = await readItems();
    if (!items) throw new Error('cart');
    followCart(items, change);
    return items;
  };

  const setBusy = (on) => {
    const content = el.querySelector(scope.content);
    if (content) {
      if (on) content.setAttribute('aria-busy', 'true');
      else content.removeAttribute('aria-busy');
    }
  };
  const fail = () => {
    focusTarget = null;
    committed = new WeakMap();
    for (const field of el.querySelectorAll('[data-quantity-field]'))
      field.value = field.defaultValue;
  };

  const focusOn = (target) => {
    if (!target) return;
    if (!target.hasAttribute('tabindex') && target.tabIndex < 0) target.tabIndex = -1;
    target.focus();
  };
  const focusCart = () => focusOn(el.querySelector(scope.items) || el.querySelector(scope.empty));

  const restoreFocus = ({ key, kind }) => {
    const line = lineOf(el, key);
    let target = null;
    if (line && kind !== 'remove') {
      target = line.querySelector(
        kind === 'field' ? '[data-quantity-field]' : '[data-quantity-action="' + kind + '"]',
      );
    }
    if (target) focusOn(target);
    else focusCart();
  };

  // Focus stays on the control the customer is on now; target (the line just changed) is only the way out.
  const returnFocus = (spot, target, isOnNoControl) => {
    if (target && target.force && isOnNoControl)
      restoreFocus(target); // a press that left focus on no control
    else if (!restoreSpot(el, spot) && target && spot) restoreFocus(target); // the new HTML lost that control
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
    for (const count of document.querySelectorAll('[data-cart-count]'))
      count.replaceWith(document.importNode(bubble, true));
  };

  const showNoteError = () => {
    if (!scope.noteError) return;
    const text = isNoteFailed ? el.dataset.errorNote || '' : '';
    for (const line of el.querySelectorAll(scope.noteError)) line.textContent = text;
  };

  const settleNote = (isSaved) => {
    isNoteFailed = isNoteUnheard = !isSaved;
    showNoteError();
  };

  // Writes the refusals on their lines (role="alert"). Returns those an open tool dialog keeps from being read.
  const showLineErrors = () => {
    const isLocked = openSheets(el).length > 0;
    const unread = [];
    for (const [key, text] of errors) {
      const error = lineError(key);
      if (!error) continue;
      error.textContent = text;
      if (isLocked) unread.push(text);
    }
    return unread;
  };

  const showReports = () => {
    const isLocked = openSheets(el).length > 0;
    const unread = [];
    for (const [key, text] of reports) {
      const line = domLines().find((printed) => currentKey(printed.key) === key);
      const error = line && lineError(line.key);
      if (error) error.textContent = text;
      if (!error || isLocked) unread.push(text);
    }
    reports.clear();
    if (unread.length) say(unread.join(' '));
  };

  const reportLine = (key, text) => {
    if (key) reports.set(key, text);
    else if (busy) notice = text;
    else say(text);
    if (!busy) showReports();
  };

  // A note field outside the redrawn content is not replaced: give it the server's text unless the customer changed it.
  const syncNote = (doc, content) => {
    const field = el.querySelector(scope.note);
    const next = doc.querySelector(scope.note);
    if (!field || !next || content.contains(field) || field.value !== field.defaultValue) return;
    field.value = field.defaultValue = next.defaultValue;
    committed.delete(field);
  };

  // the redraw removed the button that opens it: the cart is now empty, or the line being edited is gone
  const closeOrphanSheets = () => {
    for (const sheet of openSheets(el)) if (!openerOf(el, sheet)) sheet.close();
  };

  // Before the swap: the line each dialog edits, by its server key. The function returned prints the new keys after it.
  const rememberEdited = () => {
    const edited = Array.from(el.querySelectorAll('dialog[data-edit-key]'), (sheet) => [
      sheet,
      currentKey(sheet.dataset.editKey),
    ]);
    return (follow) => {
      for (const [sheet, key] of edited) sheet.dataset.editKey = follow(key) || '';
    };
  };

  const apply = (html, ctrl) => {
    if (ctrl.signal.aborted) return;
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const content = el.querySelector(scope.content);
    const next = doc.querySelector(scope.content);
    if (!content || !next) throw new Error('section');
    const body = el.querySelector('.overlay-dialog__body');
    const scrollTop = body ? body.scrollTop : 0;
    const active = document.activeElement;
    // WebKit does not focus a clicked button: focus is left on body, the dialog or the line list
    const isOnNoControl = !active || active.contains(content) || active.matches(scope.items);
    const spot = rememberSpot(
      [content, scope.footer && el.querySelector(scope.footer)],
      currentKey,
    );
    const view = rememberView(el, scope.note);
    const moveEdited = rememberEdited();
    const before = serverLines || domLines();

    isSwapping = true;
    content.replaceChildren(...copyNodes(next));
    sent.clear(); // after the swap: events fired while the old fields are removed still see `sent`
    applyOverlay(doc);
    isSwapping = false;
    const follow = followKeys(before, domLines());
    if (spot && spot.key) spot.key = follow(spot.key);
    moveEdited(follow);
    renamed.clear(); // the DOM shows the server keys again
    merged.clear();
    serverLines = null;
    restoreView(el, view);
    syncNote(doc, content);
    showNoteError();
    closeOrphanSheets();
    applyCount(doc);

    if (body) body.scrollTop = scrollTop;
    messages = {
      updated: next.dataset.liveUpdated || '',
      removed: next.dataset.liveRemoved || '',
      added: next.dataset.liveAdded || '',
    };

    returnFocus(spot, focusTarget, isOnNoControl);
    focusTarget = null;
  };

  const load = async (ctrl) => {
    const id = el.dataset.sectionId;
    const res = await request(root() + '?sections=' + encodeURIComponent(id), {
      signal: ctrl.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) throw new Error(res.status);
    const data = await res.json();
    if (!data[id]) throw new Error('section');
    apply(data[id], ctrl);
  };

  // Runs one tool job. A failed job redraws the cart BEFORE rejecting, so that the caller's error is not swapped away.
  const runJob = async (entry) => {
    const { job, resolve, reject } = entry;
    running = entry;
    let result = null; // still null in the catch below: the job failed; else only its redraw did
    let hasWritten = false; // a job may fail after one of its posts was saved: the other cart must still hear of it
    const send = async (path, body, heir) => {
      const res = await post(path, body, signal).catch((error) => {
        hasWritten = true; // no answer: it may have been saved
        throw error;
      });
      if (res.ok) {
        hasWritten = true;
        const cart = await res
          .clone()
          .json()
          .catch(() => null);
        const change =
          path === 'cart/change.js' ? { key: body.id, quantity: body.quantity, heir } : undefined;
        // a tool write can re-key lines too; the items of add.js are only the added ones, and it has no item_count
        if (cart && cart.item_count !== undefined) followCart(cart.items, change);
      }
      return res;
    };
    try {
      result = await job({
        post: send,
        readCart,
        lineKey: () => entry.key,
        sectionId: el.dataset.sectionId,
      });
      if (result.isChanged) {
        if (result.html) apply(result.html, ctrl);
        else await load(ctrl);
      }
      resolve();
      return result.isChanged;
    } catch (error) {
      let isRedrawn = !signal.aborted;
      if (isRedrawn)
        await load(ctrl).catch(() => {
          isRedrawn = false;
          fail();
          if (result) reportLine(entry.key, result.staleText || el.dataset.errorNetwork || '');
        });
      if (result && isRedrawn)
        resolve(); // the second redraw worked: nothing to report
      else reject(error);
      return hasWritten;
    } finally {
      running = null;
    }
  };

  // keepalive: the request outlives the page when the customer leaves right after closing the note
  const writeNote = async (note) => {
    // safe to ignore here: a failed save is shown and said below (settleNote)
    const saved = await post('cart/update.js', { note }, signal, true).catch(() => null);
    const isSaved = Boolean(saved && saved.ok);
    const field = el.querySelector(scope.note);
    // saved text is no longer "typed": the next redraw takes the server's
    if (field && isSaved) field.defaultValue = note;
    else if (field && committed.get(field) === note) committed.delete(field); // a newer text stays committed
    if (!signal.aborted) settleNote(isSaved);
    return isSaved;
  };

  const hasWork = () => want.size > 0 || wantNote !== null || reload || jobs.length > 0;

  const drain = async () => {
    setBusy(true);
    const id = el.dataset.sectionId;
    let liveKind = null; // 'updated' | 'removed' for the LAST successful user action of this chain; null = stay silent
    lastKey = null;
    let unread = []; // line refusals that could not be read as alerts
    let isUpdated = false; // at least one change/update succeeded in this chain
    try {
      for (;;) {
        let html = null;
        let changed = false;
        let stale = false;
        errors.clear();
        while (want.size || wantNote !== null) {
          if (wantNote !== null) {
            const note = wantNote;
            wantNote = null;
            // HTML received before this write holds the old note: draw from a new request
            if (await writeNote(note)) isUpdated = stale = true;
            continue;
          }
          const [key, w] = want.entries().next().value;
          want.delete(key);
          lastKey = key;
          focusTarget = { key, kind: w.kind, force: w.force };
          sent.set(key, w.quantity);
          const res = await post(
            'cart/change.js',
            { id: key, quantity: w.quantity, sections: [id], sections_url: location.pathname },
            signal,
          );
          const data = await res.json();
          changed = true;
          if (res.status === 422) {
            stale = true;
            sent.delete(key);
            errors.set(key, data.description || data.message || '');
            // a refusal can still cap the quantity (and so re-key the line) without listing the cart
            followCart(await readItems(), { key, quantity: w.quantity });
          } else if (!res.ok) {
            throw new Error(res.status);
          } else {
            errors.delete(key);
            followCart(data.items, { key, quantity: w.quantity });
            isUpdated = true;
            liveKind = w.quantity === 0 ? 'removed' : 'updated';
            html = data.sections && data.sections[id];
            stale = !html;
          }
        }
        if (changed || reload) {
          reload = false;
          if (html && !stale) apply(html, ctrl);
          else await load(ctrl); // only the LAST response is applied
          unread = showLineErrors();
        }
        if (jobs.length && !want.size && wantNote === null && (await runJob(jobs.shift())))
          isUpdated = true;
        if (!hasWork()) break;
      }
      say([notice || (liveKind && messages[liveKind]), ...unread].filter(Boolean).join(' ')); // once per chain
      notice = '';
    } catch (error) {
      if (!signal.aborted) {
        want.clear();
        sent.clear();
        reload = false; // wantNote stays: run() below still tries it, so typed text is never dropped unsaid
        focusTarget = null;
        try {
          await load(ctrl);
        } catch (e) {
          fail();
        } // resync the DOM with the server
        notice = ''; // the network message below covers it, and any line that resync could not tell apart
        if (!signal.aborted) {
          // network error: on the failing line if it survived the resync, else in the live region
          const text = el.dataset.errorNetwork || '';
          const failedLine = lastKey && lineError(lastKey);
          if (failedLine) failedLine.textContent = text;
          // the line's alert is enough unless a tool dialog locks it; say('') still reads a failed note
          say(failedLine && !openSheets(el).length ? '' : text);
        }
      }
    } finally {
      busy = false;
      setBusy(false);
      if (!signal.aborted && !hasWork()) showReports();
      // single emit point: the cart changed even if a later request in the chain failed
      if (isUpdated && !signal.aborted)
        document.dispatchEvent(new CustomEvent('cart:updated', { detail: { source: el.id } }));
    }
    // actions that arrived while the catch branch was reloading
    if (!signal.aborted && hasWork()) return run();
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

  const update = (domKey, quantity, kind, force) => {
    const key = currentKey(domKey);
    if (key === REMOVED) return; // pressed on a removed line that is still on screen
    // never guess which line was meant, nor count on from a number printed before a merge: redraw from the
    // server and say the action was not done
    if (key === null || merged.has(domKey)) {
      notice = el.dataset.errorNetwork || ''; // "Something went wrong. Please try again."
      reload = true;
      run();
      return;
    }
    // same quantity already wanted / in flight / just sent (Enter keydown + change on one field): skip
    if ((want.has(key) ? want.get(key).quantity : sent.get(key)) === quantity) return;
    want.set(key, { quantity, kind, force });
    run();
  };

  const enqueue = (job, domKey) =>
    new Promise((resolve, reject) => {
      jobs.push({ job, key: currentKey(domKey), resolve, reject });
      run();
    });

  // on change, on focusout for text put back by a redraw (which fires no change) and on closing the note dialog
  const saveNote = (field) => {
    if (isSwapping || committed.get(field) === field.value) return;
    committed.set(field, field.value);
    wantNote = field.value;
    run();
  };

  // committed: a text typed back to what it was while the earlier save is still on its way must be sent too
  const saveIfEdited = (field) => {
    if (committed.has(field) || field.value !== field.defaultValue) saveNote(field);
    else if (isNoteFailed) settleNote(true); // typed back to what the server has
  };

  // after overlay-dialog.js, which cannot give focus back to a button that a redraw replaced
  const returnToOpener = (sheet) => {
    const opener = openerOf(el, sheet);
    const drawer = opener && opener.closest('dialog');
    if (signal.aborted || openSheets(el).length || (drawer && !drawer.open)) return;
    if (opener) opener.focus();
    else focusCart(); // no-op when overlay-dialog.js already focused it
  };

  const commit = (field, force, kind = 'field') => {
    const line = field.closest('[data-key]');
    const qty = parseInt(field.value, 10);
    // late change/blur from a field already replaced by apply() is never a user action
    if (!line || !el.contains(field)) return;
    if (isNaN(qty) || qty < 0) {
      field.value = field.defaultValue;
      return;
    }
    if ((!force && committed.get(field) === qty) || (!busy && qty === Number(field.defaultValue)))
      return;
    committed.set(field, qty);
    update(line.dataset.key, qty, kind, force);
  };

  el.addEventListener(
    'click',
    (event) => {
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
        if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
          return;
        event.preventDefault();
        update(line.dataset.key, 0, 'remove', true);
      }
    },
    { signal },
  );
  el.addEventListener(
    'keydown',
    (event) => {
      const field =
        event.target instanceof Element && event.target.closest('[data-quantity-field]');
      if (event.key !== 'Enter' || !field) return;
      event.preventDefault(); // implicit submit would trigger the Checkout button
      commit(field, true);
    },
    { signal },
  );
  el.addEventListener(
    'change',
    (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;
      if (target.matches(scope.note)) {
        saveNote(target);
      } else if (target.matches('[data-quantity-field]')) {
        commit(target, false);
      }
    },
    { signal },
  );

  el.addEventListener(
    'focusout',
    (event) => {
      if (event.target.matches(scope.note)) saveIfEdited(event.target);
    },
    { signal },
  );
  // WebKit may fire no change when a dialog closes around the edited field
  el.addEventListener(
    'overlay:close',
    (event) => {
      const sheet = event.target;
      if (!sheet.matches('dialog[data-cart-tool]')) return;
      const field = el.querySelector(scope.note);
      if (field && sheet.contains(field)) saveIfEdited(field);
      say(); // what was held back while the dialog was open
      // the microtask queues our timer behind the one overlay-dialog.js sets after this event
      queueMicrotask(() => setTimeout(() => returnToOpener(sheet)));
    },
    { signal },
  );

  const announce = (kind) => {
    if (kind === 'added') say(messages.added);
  };

  const api = {
    refresh,
    announce,
    enqueue,
    say,
    commit: (field, kind) => commit(field, true, kind),
    currentKey,
    reportLine,
  };
  bindTools(el, signal, api);
  // Suggestions of the empty drawer, in their own module (the /cart page prints no element). Safe to ignore a failure:
  // the message and button stay.
  const more = el.querySelector('cart-drawer-empty');
  if (more) import(new URL(more.dataset.src, location.href)).catch(() => {});
  // The page is left before the queue reached the note: send it beside the request in flight (keepalive). It stays
  // queued: if the page comes back (bfcache), the queue sends the newest note once more and redraws from a new request.
  window.addEventListener(
    'pagehide',
    () => {
      if (wantNote !== null) writeNote(wantNote);
    },
    { signal },
  );
  // typed and closed before this module was listening; a dialog still open saves when it closes
  const early = el.querySelector(scope.note);
  const earlySheet = early && early.closest('dialog[data-cart-tool]');
  if (earlySheet && !earlySheet.open && early.value !== early.defaultValue) saveNote(early);
  return api;
}
