/* late-scripts: inlined in <head> on the home page. Runs the <script type="text/late" data-late="module|classic" src>
   tags (snippets/late-script.liquid) in HTML order, after "load" or after the frame that answers the first held press.
   A press that needs a file which is not ready is held and sent again once: when it is ready, when the file fails, or
   after 5 s; with nothing listening then, the browser submits the form or follows the link.
   An add is never sent for another color than the chosen one: it goes to that color's product page instead.
   Known limit: when held adds of two products fall back (file failed, or 5 s), only the later one reaches the cart.
   Classic script, nothing global; its listeners and timers are gone when there is nothing left to wait for, except
   when product-card.js failed on a page with swatches (the colors stay watched). */
(() => {
  const LATE_TAG = 'script[type="text/late"][data-late]';
  const HOLD_LIMIT_MS = 5000;
  const CHECK_MS = 50; // the tabs upgrade after an import() of their own: no event tells when
  const ERROR_GRACE_MS = 300;
  const NO_FRAME_MS = 300; // a tab in the background draws no frame
  const WIDE_QUERY = '(min-width: 48em)'; // quick view, as product-card.js
  const FORMS = 'form[data-product-card-form], form[data-product-set]';
  const SWATCH = '[data-swatch-url]';
  const CHOSEN = SWATCH + ':checked';
  const TYPING = 'textarea, select, [contenteditable], input:not([type="radio"], [type="checkbox"], [type="submit"], [type="button"])';
  const SHELL = '[data-quick-view-root]';
  // [link, element that gets data-upgraded, its file]
  const TAB_KINDS = [
    ['[data-collection-tab]', 'collection-tabs', 'collection-tabs.js'],
    ['[data-section-tabs] a', 'section-tabs', 'section-tabs.js'],
    ['[data-outfit-tabs] a', 'outfit-set', 'outfit-set.js'],
  ];
  const NOT_UPGRADED = TAB_KINDS.map(([link, host]) => host + ':not([data-upgraded]) ' + link).join();

  const triggers = new AbortController(); // what starts the files
  const guard = new AbortController(); // what holds presses
  const held = new Map(); // key -> press, sent in the order of the map
  const waiting = new Set(); // names of the files added and not answered yet
  const failed = new Set();
  const sources = new Map(); // src -> kind
  const retried = new Set(); // src
  const drawn = new WeakSet(); // radios whose change product-card.js has heard
  let isParsed = document.readyState === 'complete';
  let isAsked = false;
  let isAdded = false;
  let isSending = false; // a press sent by this file passes its own listeners
  let staysOnPage = false; // the last click was on a link that does not leave the page
  let giveUpAt = 0; // for elements that never upgrade
  let ticker;

  const fileName = (src) => new URL(src, location.href).pathname.split('/').pop();
  const has = (selector) => !!document.querySelector(selector);
  const isDrawerReady = () => !has('cart-drawer') || !!customElements.get('cart-drawer');
  const isCardReady = () => !!window.productCardQuickAdd && isDrawerReady();
  // a plain tag has run before DOMContentLoaded, and the files are added only after it
  const hasRun = (name) => isAdded && !waiting.has(name);
  const isSettled = () => isAdded && !waiting.size;
  // product-card.js has not drawn the chosen color: the card's grid and "+" are still the printed color's
  const isColorPending = (card) => {
    const color = card?.querySelector(CHOSEN);
    return !!color && (held.has(color) || (!window.productCardQuickAdd && !color.defaultChecked));
  };
  const sendChange = (radio) => radio.dispatchEvent(new Event('change', { bubbles: true }));

  /* ---- running the files ---- */

  // chosen colors neither held nor heard by product-card.js: drawn now. A second draw would wipe the result line
  const drawColors = () => document.querySelectorAll(CHOSEN).forEach((radio) => {
    if (!radio.defaultChecked && !held.has(radio) && !drawn.has(radio)) sendChange(radio);
  });

  const settle = (name, isError) => {
    waiting.delete(name);
    if (isError) failed.add(name);
    else if (name === 'product-card.js' && window.productCardQuickAdd) drawColors();
    if (!waiting.size) giveUpAt = Date.now() + HOLD_LIMIT_MS;
    tick();
  };

  // WebKit stops the files on their way at a mail or phone link too: the page stays, so they are asked for once more
  const failOrRetry = (kind, src) => {
    if (!staysOnPage || retried.has(src)) return settle(fileName(src), true);
    retried.add(src);
    addScript(kind, src);
  };

  // async = false: classic and module files run in the order they are added; a failed one does not stop the next
  const addScript = (kind, src) => {
    const script = document.createElement('script');
    const name = fileName(src);
    if (kind === 'module') script.type = 'module';
    script.async = false;
    script.onload = script.onerror = (event) => {
      script.onload = script.onerror = null;
      // leaving the page stops the files first: wait, so that leave() can drop the presses
      if (event.type === 'error') setTimeout(failOrRetry, ERROR_GRACE_MS, kind, src);
      else settle(name, false);
    };
    waiting.add(name);
    script.src = src;
    document.head.append(script);
  };

  const addScripts = () => {
    document.querySelectorAll(LATE_TAG).forEach((tag) => sources.set(tag.getAttribute('src'), tag.dataset.late));
    // a plain tag has it already (a section above the fold)
    document.querySelectorAll('script[src]:not([type="text/late"])').forEach((tag) => sources.delete(tag.getAttribute('src')));
    isAdded = true;
    if (window.productCardQuickAdd) drawColors(); // a plain product-card.js may run after a color gave up
    sources.forEach(addScript);
    if (!sources.size) giveUpAt = Date.now() + HOLD_LIMIT_MS;
    tick();
  };

  // back from the back/forward cache: leaving may have stopped files on their way, so they are added again
  const retry = () => sources.forEach((kind, src) => {
    if (failed.delete(fileName(src))) addScript(kind, src);
  });

  const run = () => {
    if (isAsked) return;
    isAsked = true;
    triggers.abort();
    if (isParsed) addScripts();
  };

  // files added at once would run before the press shows as busy
  const runAfterFrame = () => {
    if (isAsked) return;
    requestAnimationFrame(() => setTimeout(run));
    setTimeout(run, NO_FRAME_MS);
  };

  /* ---- held presses ---- */

  // nothing may be added by a page the customer is leaving; mail, phone and download links do not leave it
  const leave = (event) => {
    if (event.type === 'beforeunload' && staysOnPage) return;
    held.forEach((press, key) => {
      if (!press.isKept) drop(key);
    });
  };

  function drop(key) {
    const press = held.get(key);
    clearTimeout(press.timer);
    press.release?.();
    held.delete(key);
    if (!held.size) window.removeEventListener('beforeunload', leave);
  }

  const send = (key) => {
    const press = held.get(key);
    drop(key);
    const wasSending = isSending; // a held color is sent from within a held add
    isSending = true;
    try {
      press.replay();
    } finally {
      isSending = wasSending;
    }
  };

  const stop = () => {
    triggers.abort();
    // without product-card.js a chosen color is never drawn: on a page with swatches its adds stay watched
    if (!failed.has('product-card.js') || !has(SWATCH)) guard.abort();
    clearTimeout(ticker);
  };

  function tick() {
    clearTimeout(ticker);
    held.forEach((press, key) => {
      if (press.isReady() || press.isLost()) send(key);
    });
    if (isSettled() && !held.size && (Date.now() > giveUpAt || !has(NOT_UPGRADED))) return stop();
    if (held.size || isSettled()) ticker = setTimeout(tick, CHECK_MS);
  }

  const swallow = (event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
  };

  // a later press with the same key replaces the earlier one and goes to the end of the line
  const keep = (key, press) => {
    if (held.has(key)) drop(key);
    press.timer = setTimeout(send, HOLD_LIMIT_MS, key);
    held.set(key, press);
    // only while a press waits: Firefox stops the files as soon as a navigation starts, long before pagehide
    window.addEventListener('beforeunload', leave, { signal: guard.signal });
    // in a later task: a form cannot be submitted again from within its own submit event
    clearTimeout(ticker);
    ticker = setTimeout(tick);
    runAfterFrame();
  };

  /* ---- add to cart ---- */

  /* A color chosen before product-card.js ran replaces the size grid when sent: the same size of the new grid is
     pressed. None there (sold out, no such grid), or the color cannot be drawn: nothing is added, the customer goes to
     that color's product page. */
  const submitAgain = (form, button, card) => {
    const color = card?.querySelector(CHOSEN);
    if (color && held.has(color) && window.productCardQuickAdd) send(color); // chosen after this add: drawn first
    if (isColorPending(card)) return location.assign(color.dataset.swatchUrl);
    let target = button.isConnected && !form.hidden ? button : null;
    if (!button.isConnected) {
      const grid = card?.querySelector('form[data-product-card-form]:not([hidden])');
      const label = button.textContent.trim();
      target = [...(grid?.querySelectorAll('[type="submit"]:enabled') ?? [])].find((other) => other.textContent.trim() === label);
    }
    if (!target && color && card.isConnected) return location.assign(color.dataset.swatchUrl);
    if (document.activeElement === document.body) target?.focus({ preventScroll: true });
    target?.form.requestSubmit(target);
  };

  const onSubmit = (event) => {
    const form = event.target;
    if (isSending || event.defaultPrevented || !form.matches(FORMS)) return;
    const button = event.submitter || form.querySelector('[type="submit"]');
    if (!button) return;
    const isSet = form.matches('[data-product-set]');
    const key = isSet ? form : button; // product-set.js adds one at a time per form, product-card.js per button
    if (held.has(key)) return swallow(event);
    const isReady = () => isCardReady() && (!isSet || hasRun('product-set.js'));
    const isLost = () => failed.has('product-card.js') || (isSet && failed.has('product-set.js'));
    const card = button.closest('[data-product-card]');
    if (!isColorPending(card) && (isReady() || isLost())) return;
    swallow(event);
    button.setAttribute('data-loading', '');
    button.setAttribute('aria-disabled', 'true');
    const release = () => {
      button.removeAttribute('data-loading');
      button.removeAttribute('aria-disabled');
    };
    keep(key, { isReady, isLost, release, replay: () => submitAgain(form, button, card) });
  };

  // only the radio changes until product-card.js runs; kept when the page is left, the choice is still on screen
  const onChange = (event) => {
    const radio = event.target;
    if (!radio.matches?.(SWATCH)) return;
    if (window.productCardQuickAdd) drawn.add(radio); // it draws from this event
    if (isSending) return;
    // only the color chosen last counts on a card
    held.forEach((press, key) => {
      if (press.isKept && key.name === radio.name) drop(key);
    });
    const isReady = () => !!window.productCardQuickAdd;
    const isLost = () => failed.has('product-card.js');
    if (isReady() || isLost()) return;
    event.stopImmediatePropagation();
    keep(radio, { isReady, isLost, isKept: true, replay: () => sendChange(radio) });
  };

  /* ---- links ---- */

  // the shell of the page, or the one outfit-set.js takes from a section's <template>
  const quickViewPress = (link) => {
    const isMissing = () => isParsed && !has(SHELL + ', template[data-quick-view-template]');
    if (!matchMedia(WIDE_QUERY).matches || isMissing()) return null;
    return {
      link,
      key: 'dialog',
      isReady: () => isCardReady() && has(SHELL),
      isLost: () => failed.has('product-card.js') || isMissing() || (!has(SHELL) && failed.has('outfit-set.js')),
    };
  };

  const tabPress = (target) => {
    for (const [selector, tag, file] of TAB_KINDS) {
      const link = target.closest(selector);
      const host = link?.closest(tag);
      if (host) return { link, key: host, isReady: () => host.hasAttribute('data-upgraded'), isLost: () => failed.has(file) };
    }
    return null;
  };

  const linkPress = (target) => {
    const look = target.closest('[data-look-open]');
    if (look) {
      return { link: look, key: 'dialog', isReady: () => !!customElements.get('shoppable-gallery'), isLost: () => failed.has('shoppable-gallery.js') };
    }
    const view = target.closest('a[data-quick-view]');
    return view ? quickViewPress(view) : tabPress(target);
  };

  // the customer has moved on to a modal dialog or a field: a late dialog would cover it
  const isElsewhere = (link) => !!document.activeElement?.matches(TYPING)
    || [...document.querySelectorAll('dialog:modal')].some((dialog) => !dialog.contains(link));

  const noteLink = (target) => {
    const anchor = target.closest?.('a[href]');
    staysOnPage = !!anchor && (anchor.hasAttribute('download') || !/^https?:$/.test(anchor.protocol));
  };

  // a middle or modified click keeps its meaning: the link in another tab or window
  const onClick = (event) => {
    if (!isSending) noteLink(event.target);
    if (isSending || event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const press = event.target instanceof Element && linkPress(event.target);
    if (!press || press.isReady() || press.isLost()) return;
    swallow(event);
    const { link, key } = press;
    const { detail, clientX, clientY } = event; // detail 0 is a key press: look-view.js and quick-view.js read it
    press.replay = () => {
      if (!link.isConnected || (key === 'dialog' && isElsewhere(link))) return;
      link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, composed: true, view: window, detail, clientX, clientY }));
    };
    press.release = () => link.removeAttribute('aria-busy');
    keep(key, press);
    link.setAttribute('aria-busy', 'true'); // after keep(): it releases the press this one replaces
  };

  const holding = { capture: true, signal: guard.signal }; // on window: before every listener of the theme
  window.addEventListener('submit', onSubmit, holding);
  window.addEventListener('click', onClick, holding);
  window.addEventListener('change', onChange, holding);
  window.addEventListener('pagehide', leave, holding);
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) setTimeout(retry, 2 * ERROR_GRACE_MS); // after the errors of the stopped files
  }, holding);

  window.addEventListener('load', run, { signal: triggers.signal });
  document.addEventListener('DOMContentLoaded', () => {
    isParsed = true;
    if (isAsked && !isAdded) addScripts();
  }, { once: true });
})();
