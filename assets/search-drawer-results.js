/* search-drawer-results: predictive search for <search-drawer> (imported once on first open).
   Hook for Task.04: el.dataset.state = 'empty' | 'busy' | 'results' | 'error' (no strings here). */
export function attach(el, signal) {
  const input = el.querySelector('#SearchDrawer-Input');
  const results = el.querySelector('#SearchDrawer-Results');
  if (!input || !results) return;
  let timer = 0;
  let ctrl = null;
  let latest = 0;
  const state = (s) => { el.dataset.state = s; };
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
      'resources[type]': 'product,collection,page',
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
    } catch (e) {
      if (e.name === 'AbortError' || signal.aborted || c.signal.aborted || id !== latest) return;
      state('error');
    }
  };

  const onInput = () => {
    cancel();
    const q = input.value.trim();
    if (!q) {
      latest++;
      results.replaceChildren();
      state('empty');
      return;
    }
    timer = setTimeout(() => run(q), 300);
  };
  input.addEventListener('input', onInput, { signal });
  // catch up with text typed before this module finished loading
  if (input.value.trim()) onInput();

  // tabs: delegation on the results area (survives content replacement)
  const tabs = (t) => [...t.parentElement.querySelectorAll('[role=tab]')];
  const select = (tab, focus) => {
    const root = results;
    for (const b of tabs(tab)) {
      const on = b === tab;
      b.setAttribute('aria-selected', on);
      if (on) b.removeAttribute('tabindex'); else b.tabIndex = -1;
      const p = root.querySelector('#' + b.getAttribute('aria-controls'));
      if (p) p.hidden = !on;
    }
    if (focus) tab.focus();
  };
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

  signal.addEventListener('abort', cancel, { once: true });
}
