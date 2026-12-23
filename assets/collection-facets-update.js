/* collection-facets-update (ES module, loaded by collection-facets.js): asks the server for the section at the URL of the
   form state and copies the answer into the page. The filter form is updated in place (the same nodes keep focus, scroll
   and open groups); results and chips are replaced; all markup comes from the server. Any failure ends in a full load of
   the same URL, so the customer still gets the right page. */

const part = (root, name) => root.querySelector(`[data-facets-${name}]`);
const REQUIRED = ['results', 'count', 'active', 'form', 'selected', 'sort-label', 'sort', 'apply-label'];
const DATA_SCRIPTS = ':not([type="application/json"]):not([type="application/ld+json"])';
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

const focusKey = (node) =>
  node.tagName + (node.id || node.getAttribute('aria-label') || node.getAttribute('href') || `${node.name}=${node.value}`);

// replaces the content of a region; focus the customer has inside it goes to the same control of the new content
const swap = (region, source) => {
  const active = region.contains(document.activeElement) && document.activeElement !== region ? document.activeElement : null;
  const key = active && focusKey(active);
  const same = () => [...region.querySelectorAll(active.tagName)].filter((node) => focusKey(node) === key);
  const index = active ? same().indexOf(active) : 0;
  region.replaceChildren(...clone(source));
  if (!active) return;
  // a region that is not focusable ignores focus()
  (same()[index] ?? region).focus({ preventScroll: true });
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
    const stop = () => this.running?.abort();
    signal.addEventListener('abort', stop, { once: true });
    // a fetch cut by leaving the page must not send the customer back
    window.addEventListener('pagehide', stop, { signal });
    host.addEventListener('focusout', (event) => {
      const input = event.target;
      // still the active element: only the window lost focus
      // a box ticked again since then stays enabled, or the form would no longer send it
      if (this.pendingDisable.has(input) && !input.checked && document.activeElement !== input) input.disabled = true;
    }, { signal });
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
    const request = (this.running = new AbortController());
    const page = new URL(href);
    page.hash = ''; // location.replace() to a URL with a "#..." would not load anything
    this.host.targetUrl = page.href;
    const url = new URL(page);
    url.searchParams.set('section_id', this.host.dataset.sectionId);
    // Task.04: mark the results busy here
    try {
      // a rejected request is tried once more: Firefox cancels the running fetch as soon as a navigation starts, before
      // "pagehide", and a second one goes through (WebKit: see host.isLeaving). An aborted signal rejects it at once
      const html = await download(url, request.signal).catch(() => download(url, request.signal));
      if (request.signal.aborted) return;
      this.render(parse(html));
      this.host.renderedUrl = page.href;
      // Task.04: clear busy, announce the count in the live region of the open layer
    } catch {
      // aborted: a newer request owns the page. Leaving: a load here would override the customer's navigation.
      // Otherwise a full load of the same URL shows the right result
      if (!request.signal.aborted && !this.host.isLeaving) location.replace(page.href);
    }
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
    if (active) swap(active, part(next, 'active'));
    const results = part(next, 'results');
    takeScripts(results);
    this.applySizes(results);
    swap(part(this.host, 'results'), results);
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

  sizes() {
    this.applySizes(part(this.host, 'results'));
  }
}

export const attach = (host, signal) => new Updater(host, signal);
