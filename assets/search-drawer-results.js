/* search-drawer-results: predictive search for <search-drawer> (imported once on first open).
   el.dataset.state = empty | busy | results | error drives `hidden` on Empty/Loading/Message, aria-busy on Results
   and the polite live region. [data-search-clear] shows while the input has text. New content and a tab change
   start at the top of the dialog body. A result reached by keyboard is scrolled fully into view. Strings come from the DOM (data-error-text, [data-live-text]), none live here. */
export function attach(el, signal) {
  const input = el.querySelector('#SearchDrawer-Input');
  const results = el.querySelector('#SearchDrawer-Results');
  if (!input || !results) return;
  let timer = 0;
  let ctrl = null;
  let latest = 0;
  const part = (id) => el.querySelector('#SearchDrawer-' + id);
  const status = part('Status');
  const empty = part('Empty');
  const loading = part('Loading');
  const message = part('Message');
  const clear = el.querySelector('[data-search-clear]');
  // the dialog body is the only scroller around the results; it is the focusable ancestor
  const scroller = results.closest('[tabindex="0"]');
  const toTop = () => { if (scroller) scroller.scrollTop = 0; };
  let liveTimer = 0;
  // clear, then write on a later task: the same string twice in a row is still announced
  const say = (text) => {
    clearTimeout(liveTimer);
    if (!status) return;
    status.textContent = '';
    if (text) liveTimer = setTimeout(() => { if (!signal.aborted) status.textContent = text; }, 50);
  };
  const state = (s) => {
    el.dataset.state = s;
    clearTimeout(liveTimer); // a pending say() must not write stale text after a state change
    if (empty) empty.hidden = s !== 'empty';
    if (loading) loading.hidden = s !== 'busy';
    if (message && s !== 'error') message.hidden = true;
    if (s === 'busy') results.setAttribute('aria-busy', 'true'); else results.removeAttribute('aria-busy');
    if (s !== 'busy') toTop(); // busy keeps the old results where the customer is reading them
  };
  const cancel = () => {
    clearTimeout(timer);
    if (ctrl) ctrl.abort();
    ctrl = null;
  };

  const run = async (q) => {
    const id = ++latest;
    const c = ctrl = new AbortController();
    state('busy');
    const params = new URLSearchParams({
      q,
      section_id: 'predictive-search',
      'resources[type]': 'product,collection,page,query',
      'resources[limit]': '8',
      'resources[limit_scope]': 'each'
    });
    try {
      const res = await fetch((window.Shopify?.routes?.root ?? '/') + 'search/suggest?' + params, { signal: c.signal });
      if (!res.ok) throw new Error(res.status);
      const html = await res.text();
      if (signal.aborted || c.signal.aborted || id !== latest) return;
      const doc = new DOMParser().parseFromString(html, 'text/html');
      // fragment has no <style>/<head> content (CSS lives in the search-drawer stylesheet), so body fallback is enough
      const src = doc.getElementById('shopify-section-predictive-search') || doc.body;
      results.replaceChildren(...src.childNodes);
      state('results');
      const live = results.querySelector('[data-live-text]');
      say(live ? live.textContent : '');
    } catch (e) {
      if (e.name === 'AbortError' || signal.aborted || c.signal.aborted || id !== latest) return;
      state('error');
      results.replaceChildren(); // error line stands alone, like "No results"; busy keeps old results
      const text = el.dataset.errorText || '';
      if (message) { message.textContent = text; message.hidden = false; }
      say(text);
    }
  };

  const onInput = () => {
    cancel();
    if (clear) clear.hidden = !input.value;
    const q = input.value.trim();
    if (!q) {
      latest++;
      results.replaceChildren();
      say('');
      state('empty');
      return;
    }
    if (message) message.hidden = true; // drop a stale error line while debouncing
    timer = setTimeout(() => run(q), 300);
  };
  input.addEventListener('input', onInput, { signal });
  // catch up with text typed before this module finished loading
  if (input.value) onInput();
  if (clear) clear.addEventListener('click', () => {
    input.focus(); // first: hiding the focused button would drop focus to the page
    input.value = '';
    onInput();
  }, { signal });

  // tabs: delegation on the results area (survives content replacement)
  const tabs = (t) => [...t.parentElement.querySelectorAll('[role=tab]')];
  const select = (tab, focus) => {
    const root = results;
    if (tab.getAttribute('aria-selected') !== 'true') toTop(); // before focus(), which may scroll to the tab
    for (const b of tabs(tab)) {
      const on = b === tab;
      b.setAttribute('aria-selected', on);
      if (on) b.removeAttribute('tabindex'); else b.tabIndex = -1;
      const p = root.querySelector('#' + b.getAttribute('aria-controls'));
      if (p) p.hidden = !on;
    }
    if (focus) tab.focus();
    reveal(tab);
  };
  // A clicked tab (no keyboard focus) or an arrowed one that focus() left clipped. Scrolls the swipe row only, never
  // the dialog body.
  const reveal = (tab) => {
    const row = tab.parentElement;
    const box = row.getBoundingClientRect();
    const own = tab.getBoundingClientRect();
    if (own.left < box.left) row.scrollBy({ left: own.left - box.left });
    else if (own.right > box.right) row.scrollBy({ left: own.right - box.right });
  };
  // focus() may leave a partly clipped target where it is (swipe rows, a card below the fold in Firefox). Keyboard
  // focus only, so a click never moves what is under the pointer. The page behind the modal dialog does not move.
  results.addEventListener('focusin', (e) => {
    if (e.target.matches(':focus-visible')) e.target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, { signal });
  results.addEventListener('click', (e) => {
    const t = e.target instanceof Element && e.target.closest('[role=tab]');
    if (t) select(t, false);
  }, { signal });
  results.addEventListener('keydown', (e) => {
    const t = e.target instanceof Element && e.target.closest('[role=tab]');
    if (!t || e.altKey || e.ctrlKey || e.metaKey) return;
    const list = tabs(t);
    const i = list.indexOf(t);
    const n = list.length;
    const next = e.key === 'ArrowRight' ? list[(i + 1) % n]
      : e.key === 'ArrowLeft' ? list[(i + n - 1) % n]
      : e.key === 'Home' ? list[0]
      : e.key === 'End' ? list[n - 1] : null;
    if (!next) return;
    e.preventDefault();
    select(next, true);
  }, { signal });

  signal.addEventListener('abort', () => { cancel(); clearTimeout(liveTimer); }, { once: true });
}
