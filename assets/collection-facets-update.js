/* collection-facets-update (ES module, loaded by collection-facets.js): asks the server for the section at the URL of the
   form state and copies the answer into the page. The filter form is updated in place (the same nodes keep focus, scroll
   and open groups); results and chips are replaced; all markup comes from the server. Any failure ends in a full load of
   the same URL, so the customer still gets the right page.
   While an answer is awaited the results carry aria-busy, and --stf-main-collection-results-hold keeps their height. */

const part = (root, name) => root.querySelector(`[data-facets-${name}]`);
const REQUIRED = ['results', 'count', 'active', 'form', 'selected', 'sort-label', 'sort', 'apply-label'];
const DATA_SCRIPTS = ':not([type="application/json"]):not([type="application/ld+json"])';
const FETCH_TIMEOUT_MS = 10000; // covers both attempts; a request that hangs ends like a failed one
const ANNOUNCE_DELAY_MS = 100; // between emptying a live region and filling it, so the same sentence is read again
const HOLD = '--stf-main-collection-results-hold';
// card zones are decorative links out of the tab order
const RESULT_LINKS = 'a[href]:not([tabindex="-1"])';
const clone = (node) => [...node.childNodes].map((child) => document.importNode(child, true));

const parse = (html) => {
  const doc = new DOMParser().parseFromString(html, 'text/html'); // inert: nothing loads or runs
  // some section responses repeat section_id in their links
  doc.querySelectorAll('a[href*="section_id="]').forEach((link) => {
    const url = new URL(link.getAttribute('href'), location.href);
    url.searchParams.delete('section_id');
    link.setAttribute('href', url.pathname + url.search);
  });
  return doc.querySelector('collection-facets');
};

// scripts of the new cards (product-card.js when the page opened with no result) are added once, by URL
const takeScripts = (results) => {
  const loaded = new Set([...document.scripts].map((script) => script.src));
  results.querySelectorAll('script' + DATA_SCRIPTS).forEach((script) => {
    const src = script.getAttribute('src');
    const url = src && new URL(src, location.href).href;
    if (url && !loaded.has(url)) {
      loaded.add(url);
      document.head.append(Object.assign(document.createElement('script'), { src: url }));
    }
    script.remove();
  });
};

// images, including the ones the cards keep in <template> for hover and swatches
const setSizes = (root, value) => {
  const scopes = [root, ...[...root.querySelectorAll('template')].map((template) => template.content)];
  for (const scope of scopes) {
    scope.querySelectorAll('img[sizes]').forEach((image) => {
      if (image.getAttribute('sizes') !== value) image.setAttribute('sizes', value);
    });
  }
};

// a product link stays the same control whatever query follows: Shopify changes its "?variant=" with the filters. Other
// links keep theirs, it is what tells the page numbers apart
const PRODUCT_QUERY = /(\/products\/[^?#]*).*/;
const focusKey = (node) => {
  const href = node.getAttribute('href')?.replace(PRODUCT_QUERY, '$1');
  return node.tagName + (node.id || node.getAttribute('aria-label') || href || `${node.name}=${node.value}`);
};

// until the answer is drawn the page links still carry the previous filters: they go to page 1 of the new URL, which
// always exists, unlike the same page number under narrower filters
const retargetPages = (results, page) => {
  const first = new URL(page);
  first.searchParams.delete('page');
  results.querySelectorAll('a[href]:not([data-facets-clear])').forEach((link) => {
    const isPageLink = new URL(link.getAttribute('href'), location.href).pathname === first.pathname;
    if (isPageLink) link.setAttribute('href', first.pathname + first.search);
  });
};

// apart from locate(), so that the function it returns does not keep the old control, and with it the replaced content
const countBefore = (region, selector, control) =>
  [...region.querySelectorAll(selector)].filter((node) => node.compareDocumentPosition(control) & Node.DOCUMENT_POSITION_FOLLOWING).length;

// remembers where a control of a region is. The returned function, run on new content, finds "kept" (the same control)
// and "target": that one, else the "selector" match now at the same position, else the last one
const locate = (region, control, selector) => {
  const key = focusKey(control);
  const tag = control.tagName;
  const same = () => [...region.querySelectorAll(tag)].filter((node) => focusKey(node) === key);
  const index = same().indexOf(control);
  const position = countBefore(region, selector, control);
  return () => {
    const kept = same()[index];
    const others = region.querySelectorAll(selector);
    return { kept, target: kept ?? others[Math.min(position, others.length - 1)] };
  };
};

// replaces the content of a region; focus the customer has inside it goes to the same control of the new content (see
// locate), else to the region. false = that focus was lost
const swap = (region, source, selector) => {
  const active = region.contains(document.activeElement) && document.activeElement !== region ? document.activeElement : null;
  const find = active && locate(region, active, selector);
  region.replaceChildren(...clone(source));
  if (!active) return true;
  const { kept, target } = find();
  // a region that is not focusable ignores focus(). Another control may be off screen, so only the same one stays put
  (target ?? region).focus({ preventScroll: Boolean(kept) });
  return region.contains(document.activeElement);
};

// puts the wanted children in order without moving the focused one (moving a node blurs it)
const arrange = (parent, wanted) => {
  const current = [...parent.children].filter((child) => wanted.includes(child));
  if (current.length === wanted.length && current.every((child, index) => child === wanted[index])) return;
  const anchor = wanted.findIndex((node) => node.contains(document.activeElement));
  if (anchor > -1) wanted.slice(0, anchor).forEach((node) => parent.insertBefore(node, wanted[anchor]));
  parent.append(...wanted.slice(anchor + 1));
};

// '' for an HTTP error: there is no markup in it, so render() fails like on a broken answer
const download = async (url, signal) => {
  const response = await fetch(url, { signal });
  return response.ok ? response.text() : '';
};

class Updater {
  constructor(host, signal) {
    this.host = host;
    this.running = null; // AbortController of the running fetch
    this.pendingDisable = new WeakSet(); // focused inputs the server disabled
    this.announceTimer = 0;
    this.used = null; // control of the results the customer activated last: a dialog it opens returns focus to it
    this.findUsed = null; // set when an answer removed that control while its dialog was open or loading
    const stop = () => {
      this.running?.abort();
      this.running = null;
      clearTimeout(this.announceTimer);
      this.setBusy(false);
      this.used = this.findUsed = null;
    };
    signal.addEventListener('abort', stop, { once: true });
    // a fetch cut by leaving the page must not send the customer back
    window.addEventListener('pagehide', stop, { signal });
    host.addEventListener('focusout', (event) => {
      const input = event.target;
      // still the active element: only the window lost focus
      // a box ticked again since then stays enabled, or the form would no longer send it
      if (this.pendingDisable.has(input) && !input.checked && document.activeElement !== input) input.disabled = true;
    }, { signal });
    // closing the filters is the customer's own action, so the shift that follows does not count. "close" does not bubble
    host.addEventListener('close', (event) => {
      if (event.target.contains(part(host, 'form'))) this.release();
    }, { capture: true, signal });
    // "click", not "focusin": WebKit does not focus what the mouse clicks. A control clicked outside every dialog is a
    // new action: a return still owed to an earlier one is dropped (its dialog may never have opened)
    document.addEventListener('click', (event) => {
      const control = event.target.closest?.('a[href], button');
      if (!control || control.closest('dialog')) return;
      this.findUsed = null;
      if (part(host, 'results')?.contains(control)) this.used = control;
    }, { capture: true, signal });
    // dialogs outside the host too. Two tasks later: the dialog's own owner restores focus one task after "close"
    document.addEventListener('close', () => setTimeout(() => setTimeout(() => {
      if (!signal.aborted) this.restoreUsed();
    })), { capture: true, signal });
  }

  // current URL without what the form manages, plus the non-empty form values.
  // keep = [name, value] sent instead of what that field shows (a price still being typed)
  buildUrl(sort, keep) {
    const url = new URL(location.href);
    const form = part(this.host, 'form');
    const managed = ['page', 'section_id', ...[...(form?.elements ?? [])].map((input) => input.name)];
    managed.forEach((name) => url.searchParams.delete(name));
    if (form) {
      for (const [name, value] of new FormData(form)) if (value !== '') url.searchParams.append(name, value);
    }
    if (sort) url.searchParams.set('sort_by', sort);
    if (keep?.[1]) url.searchParams.set(...keep);
    else if (keep) url.searchParams.delete(keep[0]);
    url.hash = '';
    return url;
  }

  // true when the form state is a new URL: it goes to history at once and is fetched
  commit(sort, keep) {
    const url = this.buildUrl(sort, keep);
    if (url.pathname + url.search === location.pathname + location.search) return false;
    history.pushState(null, '', url.href);
    this.request(url.href);
    return true;
  }

  restore() {
    this.request(location.href);
  }

  async request(href) {
    this.running?.abort();
    clearTimeout(this.announceTimer); // a count not yet read is out of date
    const request = (this.running = new AbortController());
    const page = new URL(href);
    page.hash = ''; // location.replace() to a URL with a "#..." would not load anything
    this.host.targetUrl = page.href;
    this.markPending(page);
    const url = new URL(page);
    url.searchParams.set('section_id', this.host.dataset.sectionId);
    const deadline = setTimeout(() => request.abort(), FETCH_TIMEOUT_MS);
    try {
      // a rejected request is tried once more: Firefox cancels the running fetch as soon as a navigation starts, before
      // "pagehide", and a second one goes through (WebKit: see host.isLeaving). An aborted signal rejects it at once
      const html = await download(url, request.signal).catch(() => download(url, request.signal));
      if (this.running !== request) return;
      const next = parse(html);
      this.render(next);
      this.host.renderedUrl = page.href;
      this.setBusy(false);
      this.announce(part(next, 'count').textContent.trim());
    } catch {
      // a newer request owns the page, or it is being left and stop() has run
      if (this.running !== request) return;
      this.setBusy(false);
      // Leaving: a load here would override the customer's navigation. Otherwise (error, timeout) a full load of the
      // same URL shows the right result
      if (!this.host.isLeaving) location.replace(page.href);
    } finally {
      clearTimeout(deadline);
    }
  }

  // the results on screen belong to the previous URL until the answer arrives
  markPending(page) {
    const results = part(this.host, 'results');
    if (!results) return;
    this.holdHeight(results); // first: it reads the layout
    this.setBusy(true);
    retargetPages(results, page);
  }

  setBusy(isBusy) {
    const results = part(this.host, 'results');
    if (isBusy) results?.setAttribute('aria-busy', 'true');
    else results?.removeAttribute('aria-busy');
  }

  // the filter panel is a modal dialog: while it is open the page behind it is inert
  isPanelOpen() {
    return Boolean(part(this.host, 'form')?.closest('dialog')?.open);
  }

  // a shorter answer must not pull up what follows (CLS). With the panel open the region is measured, so the hold never
  // shrinks before the panel closes; without it the content is, so an earlier hold ends with this action.
  // All reads come before the write
  holdHeight(results) {
    const last = results.lastElementChild;
    if (!last) return;
    const box = results.getBoundingClientRect();
    let height = this.isPanelOpen() ? box.height : last.getBoundingClientRect().bottom - box.top;
    // the empty line (its "Clear all" is the only one in the results) is short: a screen is held at once, so what follows
    // moves right after the customer's action and not when the cards arrive
    if (part(results, 'clear')) height = Math.max(height, window.innerHeight);
    results.style.setProperty(HOLD, `${height}px`);
  }

  // not while an answer is awaited: the hold is for that swap
  release() {
    const results = part(this.host, 'results');
    if (!results?.hasAttribute('aria-busy')) results?.style.removeProperty(HOLD);
  }

  // one live region per update, picked when the text is written (the panel can close in between): the one in the filter
  // panel while it is open, else the one on the page
  announce(message) {
    clearTimeout(this.announceTimer);
    this.host.querySelectorAll('[data-facets-status]').forEach((region) => (region.textContent = ''));
    this.announceTimer = setTimeout(() => {
      const region = this.host.querySelector(`[data-facets-status="${this.isPanelOpen() ? 'drawer' : 'page'}"]`);
      if (region) region.textContent = message;
    }, ANNOUNCE_DELAY_MS);
  }

  render(next) {
    // checked before the first write, so a broken answer never leaves a half updated page
    if (!next || REQUIRED.some((name) => part(this.host, name) && !part(next, name))) throw new Error('markup');
    for (const name of ['count', 'sort-label', 'apply-label']) {
      const target = part(this.host, name);
      if (target) target.textContent = part(next, name).textContent.trim();
    }
    const selected = part(this.host, 'selected');
    selected?.replaceChildren(...clone(part(next, 'selected')));
    this.renderSort(next);
    this.renderForm(part(next, 'form'));
    this.host.syncPrice();
    const active = part(this.host, 'active');
    if (active) swap(active, part(next, 'active'), '[data-facets-chip]');
    this.renderResults(part(next, 'results'));
  }

  renderResults(source) {
    takeScripts(source);
    this.applySizes(source);
    const results = part(this.host, 'results');
    const used = this.used?.isConnected ? this.used : null;
    const find = used && locate(results, used, RESULT_LINKS);
    // the customer is away in a dialog (not the filter panel), or the control is still loading one: this relies on
    // quick-view.js keeping aria-busy on its link until the dialog is open
    const dialog = document.activeElement?.closest('dialog[open]');
    const isAwaited = dialog ? !dialog.contains(part(this.host, 'form')) : used?.hasAttribute('aria-busy');
    // the empty line's "Clear all" (the only one in the results)
    const isOnClear = part(results, 'clear') === document.activeElement;
    // Filter button: no link can take the lost focus, or that "Clear all" left and a card link would be a guess
    if (!swap(results, source, RESULT_LINKS) || (isOnClear && !part(results, 'clear'))) this.focusFilterButton();
    if (!used || used.isConnected) return;
    if (isAwaited) this.findUsed = find;
    this.used = null;
  }

  focusFilterButton() {
    this.host.querySelector('[command="show-modal"]')?.focus();
  }

  // a dialog closed and the control it would return focus to is gone. Only focus that is really lost is moved
  restoreUsed() {
    const active = document.activeElement;
    // another dialog took over: decided when that one closes
    if (!this.findUsed || active?.closest('dialog[open]')) return;
    const find = this.findUsed;
    this.findUsed = null;
    if (active && active !== document.body && !active.closest('dialog')) return;
    const { target } = find();
    if (target) target.focus();
    else this.focusFilterButton();
  }

  renderSort(next) {
    const sortOf = (link) => new URL(link.getAttribute('href'), location.href).searchParams.get('sort_by');
    const fresh = [...next.querySelectorAll('[data-facets-sort] a')];
    for (const link of this.host.querySelectorAll('[data-facets-sort] a')) {
      const source = fresh.find((other) => sortOf(other) === sortOf(link));
      if (!source) continue;
      link.setAttribute('href', source.getAttribute('href'));
      for (const name of ['aria-current', 'autofocus']) {
        if (source.hasAttribute(name)) link.setAttribute(name, source.getAttribute(name));
        else link.removeAttribute(name);
      }
    }
  }

  renderForm(source) {
    const form = part(this.host, 'form');
    if (!form) return;
    const sort = part(source, 'sort-input');
    Object.assign(part(form, 'sort-input'), { value: sort.getAttribute('value') ?? '', disabled: sort.hasAttribute('disabled') });
    this.reconcile(form, source, ':scope > [data-filter]', (group) => group.dataset.filter, (group, fresh) => {
      const list = group.querySelector('ul');
      if (!list) return this.renderPrice(group, fresh);
      const keyOf = (item) => {
        const input = item.querySelector('input');
        return `${input.name}=${input.value}`;
      };
      this.reconcile(list, fresh.querySelector('ul'), ':scope > li', keyOf, (item, other) => this.renderValue(item, other));
    });
  }

  // children matched by key are updated in place; a focused one the server dropped stays until focus leaves it
  reconcile(parent, source, selector, keyOf, update) {
    const current = new Map([...parent.querySelectorAll(selector)].map((node) => [keyOf(node), node]));
    const wanted = [...source.querySelectorAll(selector)].map((fresh) => {
      const key = keyOf(fresh);
      const node = current.get(key);
      if (!node) return document.importNode(fresh, true);
      current.delete(key);
      update(node, fresh);
      return node;
    });
    current.forEach((node) => {
      if (!node.contains(document.activeElement)) return node.remove();
      this.setDisabled(document.activeElement, true);
    });
    arrange(parent, wanted);
  }

  renderValue(item, fresh) {
    const input = item.querySelector('input');
    const source = fresh.querySelector('input');
    const label = item.querySelector('label');
    const sourceLabel = document.importNode(fresh.querySelector('label'), true);
    // ids are numbered by position, so they follow the server order
    input.id = source.id;
    label.htmlFor = source.id;
    input.checked = source.hasAttribute('checked');
    this.setDisabled(input, source.hasAttribute('disabled'));
    if (!label.isEqualNode(sourceLabel)) label.replaceChildren(...sourceLabel.childNodes);
  }

  // a focused input disabled now would lose focus: it is disabled when focus leaves it
  setDisabled(input, isDisabled) {
    if (isDisabled && input === document.activeElement) return this.pendingDisable.add(input);
    this.pendingDisable.delete(input);
    input.disabled = isDisabled;
  }

  renderPrice(group, fresh) {
    for (const input of group.querySelectorAll('input[type="number"]')) {
      const source = fresh.querySelector(`input[name="${CSS.escape(input.name)}"]`);
      if (!source) continue;
      input.max = source.max;
      input.placeholder = source.placeholder;
      // never overwrite what is being typed, dragged or stepped
      if (!this.host.isPriceDirty && input !== document.activeElement) input.value = source.getAttribute('value') ?? '';
    }
    const hint = part(group, 'price-hint');
    if (hint) hint.textContent = part(fresh, 'price-hint')?.textContent ?? '';
    const range = part(group, 'range');
    const freshRange = part(fresh, 'range');
    if (range && freshRange) range.dataset.highestPrice = freshRange.dataset.highestPrice;
  }

  // image sizes of the checked grid size, on the page or on markup about to be inserted
  applySizes(results) {
    const size = this.host.querySelector('[data-columns]:checked');
    if (!size) return;
    const { sizesLarge, sizesSmall } = part(this.host, 'results').dataset;
    setSizes(results, size.value === 'large' ? sizesLarge : sizesSmall);
  }

  // a new grid size is a next action too
  sizes() {
    this.release();
    this.applySizes(part(this.host, 'results'));
  }
}

export const attach = (host, signal) => new Updater(host, signal);
