/* collection-facets: loader of the collection filters and sorting; the update logic is collection-facets-update.js,
   import()ed on the first intent on a filter or sort control. This file owns every listener and turns each action into
   the state of the filter form, so nothing is lost while the module loads: actions are queued and replayed in order.
   The two price sliders (0-100) have no name: they only drive the two price fields, which are what is sent.
   isPriceDirty = a price was edited and not sent yet; the module then leaves the price fields alone.
   api: undefined = not ready, null = import failed (the form is submitted and links are followed natively).
   renderedUrl = the URL the markup on screen was made from; targetUrl = the URL last asked for. The module updates both.
   The import gets a full URL: the theme editor serves assets from another origin, where a classic script has no base URL. */
if (!customElements.get('collection-facets')) {
  const FORM = '[data-facets-form]';
  const SIZE = '[data-columns]';
  const INTENT = '[command="show-modal"], [data-facets-form], [data-facets-sort], [data-facets-active]';
  // sort, chip and "Clear all" links; pagination and product links stay native
  const LINKS = '[data-facets-sort] a, [data-facets-chip], [data-facets-clear]';
  const IMPORT_TIMEOUT_MS = 8000; // an import that never settles must not swallow the actions held for it
  const STEP_SETTLE_MS = 600; // longer than the delay before a held key starts repeating
  const STEP_KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'];
  const THUMB = '[data-facets-thumb]';
  const PRICE = THUMB + ', input[type="number"]';
  const pageKey = (href) => {
    const url = new URL(href, location.href);
    return url.pathname + url.search;
  };

  // a modified or non-primary click opens elsewhere
  const isModified = (event) => event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;

  // true for a click or submit the browser answers by loading another document in this window
  const leavesPage = (event) => {
    if (event.defaultPrevented) return false;
    const { target } = event;
    if (event.type === 'submit') return target.getAttribute('method') !== 'dialog' && !target.getAttribute('target');
    const link = target.closest?.('a[href]'); // the target of a scripted event may be the document
    if (!link || isModified(event) || link.hasAttribute('download') || !['', '_self'].includes(link.target)) return false;
    const isJump = link.href.includes('#') && pageKey(link.href) === pageKey(location.href);
    return /^https?:$/.test(link.protocol) && !isJump;
  };

  // null when the form has no price sliders
  const priceParts = (root) => {
    const range = root.querySelector('[data-facets-range]');
    if (!range) return null;
    const form = range.closest(FORM);
    return {
      range,
      highest: Number(range.dataset.highestPrice),
      min: { thumb: range.querySelector('[data-facets-thumb="min"]'), field: form.querySelector('[name$=".price.gte"]') },
      max: { thumb: range.querySelector('[data-facets-thumb="max"]'), field: form.querySelector('[name$=".price.lte"]') },
    };
  };

  const formats = new Map(); // one per currency: painting runs on every "input" event
  const moneyFormat = (currency) => {
    const options = { style: 'currency', currency };
    if (!formats.has(currency)) formats.set(currency, new Intl.NumberFormat(document.documentElement.lang || undefined, options));
    return formats.get(currency);
  };

  // the filled part of the track and the value read out for each handle
  const paintPrice = ({ range, highest, min, max }) => {
    const format = moneyFormat(range.dataset.currency);
    for (const [{ thumb, field }, end] of [[min, 0], [max, highest]]) {
      thumb.setAttribute('aria-valuetext', format.format(field.value === '' ? end : Number(field.value)));
    }
    const ends = [Number(min.thumb.value), Number(max.thumb.value)];
    range.style.setProperty('--stf-facet-filters-from', Math.min(...ends) + '%');
    range.style.setProperty('--stf-facet-filters-to', Math.max(...ends) + '%');
  };

  const placeThumbs = (parts) => {
    const percent = (field, end) => (field.value === '' ? end : Math.round((Number(field.value) / parts.highest) * 100));
    // the range input itself keeps the value within 0-100
    parts.max.thumb.value = percent(parts.max.field, 100);
    parts.min.thumb.value = Math.min(percent(parts.min.field, 0), Number(parts.max.thumb.value));
    paintPrice(parts);
  };

  // a handle at its own end of the track means "no limit": an empty field
  const priceAt = ({ highest }, percent, end) => (percent === end ? '' : String(Number(((percent * highest) / 100).toFixed(2))));

  // tie = the value both handles shared when the pointer went down. The handle on top is then the one dragged whichever
  // way the pointer goes, so the two values give the range in either order; releasing puts the handles back in order.
  const slide = (parts, thumb, tie) => {
    const side = thumb.dataset.facetsThumb;
    const other = parts[side === 'min' ? 'max' : 'min'];
    const value = Number(thumb.value);
    if (tie !== null) {
      other.thumb.value = tie;
      parts.min.field.value = priceAt(parts, Math.min(value, tie), 0);
      parts.max.field.value = priceAt(parts, Math.max(value, tie), 100);
    } else {
      const isMin = side === 'min';
      const kept = isMin ? Math.min(value, Number(other.thumb.value)) : Math.max(value, Number(other.thumb.value));
      thumb.value = kept;
      let price = priceAt(parts, kept, isMin ? 0 : 100);
      // a typed price between two steps of the other handle is not crossed either
      if (price !== '' && other.field.value !== '') price = String(Math[isMin ? 'min' : 'max'](Number(price), Number(other.field.value)));
      parts[side].field.value = price;
    }
    paintPrice(parts);
  };

  // a typed price stays within 0 and the highest price and does not cross the other one; anything else is no limit
  const tidyPrice = (parts, field) => {
    const value = field.value === '' ? NaN : Number(field.value);
    if (!(value >= 0)) {
      field.value = '';
      return;
    }
    const isMin = field === parts.min.field;
    const other = (isMin ? parts.max : parts.min).field.value;
    let next = Math.min(value, parts.highest);
    if (other !== '') next = isMin ? Math.min(next, Number(other)) : Math.max(next, Number(other));
    if (next !== value) field.value = String(next);
  };

  customElements.define('collection-facets', class CollectionFacets extends HTMLElement {
    connectedCallback() {
      this.abort = new AbortController();
      const options = { signal: this.abort.signal };
      this.api = undefined;
      this.pending = null;
      this.held = []; // [control, checked, value] or [link]
      this.isStale = false; // history moved before the module was ready
      this.isPriceDirty = false;
      this.isLeaving = false; // the customer is on the way to another page: no fallback may navigate. The module reads it
      this.isStepping = false; // the last key was one that steps a value
      this.stepTimer = 0;
      this.redrawTimer = 0; // the redraw after a BFCache return
      this.tie = null;
      this.renderedUrl = location.href;
      this.targetUrl = location.href;
      this.listen(options);
      // connected after the page had loaded (theme editor): no pageshow will come
      if (document.readyState === 'complete') this.syncSize();
      // the panel opens without this script, so the customer may already have used the form. The form has
      // autocomplete="off": the browser restores nothing into it, so what differs from the markup is the customer's
      else this.holdEarlyActions();
      this.syncPrice();
    }

    listen(options) {
      this.addEventListener('pointerover', (event) => this.onIntent(event), options);
      this.addEventListener('focusin', (event) => this.onIntent(event), options);
      this.addEventListener('change', (event) => this.onChange(event.target), options);
      this.addEventListener('click', (event) => this.onClick(event), options);
      // a native submit (the Show button, Enter in a price field) must carry the actions still queued
      this.addEventListener('submit', (event) => {
        if (!event.target.matches(FORM) || this.api) return;
        if (this.api === undefined) this.flushStep();
        this.applyHeld();
      }, options);
      window.addEventListener('popstate', () => {
        // a link to "#..." also fires popstate
        if (pageKey(location.href) !== pageKey(this.targetUrl)) this.onHistory();
      }, options);
      window.addEventListener('pageshow', (event) => this.onPageShow(event), options);
      // WebKit rejects every request from the moment a navigation starts, long before "pagehide", so the click or submit
      // is the only early sign. On window: whoever handles the event instead has called preventDefault() by then
      for (const type of ['click', 'submit']) {
        window.addEventListener(type, (event) => (this.isLeaving ||= leavesPage(event)), options);
      }
      this.addEventListener('input', (event) => this.onInput(event.target), options);
      this.addEventListener('keydown', (event) => this.onKeyDown(event), options);
      this.addEventListener('pointerdown', (event) => this.onPointerDown(event.target), options);
      this.addEventListener('focusout', (event) => {
        if (event.target.matches(PRICE)) this.flushStep();
      }, options);
    }

    holdEarlyActions() {
      for (const input of this.querySelector(FORM)?.elements ?? []) {
        const isTicked = input.type === 'checkbox' && input.checked !== input.defaultChecked;
        const isTyped = input.type === 'number' && input.value !== input.defaultValue;
        if (!isTicked && !isTyped) continue;
        // a field still being typed in sends its own change event
        if (isTyped && input === document.activeElement) this.isPriceDirty = true;
        else this.held.push([input, input.checked, input.value]);
      }
      if (this.held.length) this.load();
    }

    disconnectedCallback() {
      this.abort.abort();
      clearTimeout(this.stepTimer);
      clearTimeout(this.redrawTimer);
      this.drag?.abort();
    }

    onIntent(event) {
      if (event.target.closest(INTENT) || event.target.closest(LINKS)) this.load();
    }

    onChange(control) {
      if (control.matches(SIZE)) return this.syncSize();
      if (!control.closest(FORM)) return;
      this.isLeaving = false; // filtering again: the customer stayed
      if (control.matches(PRICE)) return this.onPriceChange(control);
      if (this.api === undefined) this.held.push([control, control.checked, control.value]);
      this.send();
    }

    onInput(control) {
      if (!control.matches(PRICE)) return;
      this.isPriceDirty = true;
      const parts = priceParts(this);
      if (!parts) return;
      if (control.matches(THUMB)) slide(parts, control, this.tie);
      else placeThumbs(parts);
    }

    onPriceChange(control) {
      this.endDrag();
      if (!this.isPriceDirty) return; // already sent by Enter, by the release of a handle or along with another filter
      if (control.type === 'number') this.tidy(control);
      if (!this.isStepping) return this.send();
      clearTimeout(this.stepTimer);
      this.stepTimer = setTimeout(() => this.send(), STEP_SETTLE_MS);
    }

    onKeyDown(event) {
      this.isStepping = STEP_KEYS.includes(event.key);
      this.tie = null;
      const input = event.target;
      if (event.key !== 'Enter' || event.isComposing || this.api === null || !input.matches('input') || !input.closest(FORM)) return;
      event.preventDefault(); // implicit submission would press the Show button
      if (!this.isPriceDirty) return;
      if (input.type === 'number') this.tidy(input);
      this.send();
    }

    onPointerDown(target) {
      this.isStepping = false;
      if (!target.matches(THUMB)) return;
      const { min, max } = priceParts(this);
      this.tie = min.thumb.value === max.thumb.value ? Number(min.thumb.value) : null;
      this.drag?.abort();
      this.drag = new AbortController();
      const end = () => {
        this.drag.abort();
        this.endDrag();
        if (this.isPriceDirty) this.send();
      };
      // no "change" follows a drag that leaves the grabbed handle where it started, as a tied drag can
      for (const type of ['pointerup', 'pointercancel']) window.addEventListener(type, end, { signal: this.drag.signal });
    }

    // a tied drag can leave the two handles swapped
    endDrag() {
      if (this.tie === null) return;
      this.tie = null;
      this.syncPrice();
    }

    tidy(field) {
      const parts = priceParts(this);
      if (!parts) return;
      tidyPrice(parts, field);
      placeThumbs(parts);
    }

    // shows the sliders (hidden without this script) and moves them to what the fields say
    syncPrice() {
      const parts = priceParts(this);
      if (!parts) return;
      parts.range.hidden = false;
      placeThumbs(parts);
    }

    // sends the form state: to the module, as a page load without it, or queued while it loads
    send() {
      this.isLeaving = false; // filtering again: the customer stayed
      const hasPrice = this.isPriceDirty;
      this.clearPriceEdit();
      if (this.api) return this.api.commit();
      const form = this.querySelector(FORM);
      if (this.api === null) return form.submit();
      if (hasPrice) {
        for (const field of form.querySelectorAll('input[type="number"]')) this.held.push([field, false, field.value]);
      }
      this.load();
    }

    clearPriceEdit() {
      clearTimeout(this.stepTimer);
      this.stepTimer = 0;
      this.isPriceDirty = false;
    }

    // a price still waiting for the keys to rest goes now
    flushStep() {
      if (this.stepTimer) this.send();
    }

    onApply(event) {
      // not ready or unavailable: the native submit carries the form
      if (!this.api) return;
      event.preventDefault();
      if (this.isPriceDirty) this.send();
      const dialog = event.target.closest('dialog');
      if (!dialog) return this.revealResults();
      // overlay-dialog returns focus to the opener in a task after "close": scroll after it, or focusing undoes the scroll
      dialog.addEventListener('close', () => setTimeout(() => this.revealResults()), { once: true, signal: this.abort.signal });
      dialog.close();
    }

    revealResults() {
      const results = this.querySelector('[data-facets-results]');
      if (results.getBoundingClientRect().top < 0) results.scrollIntoView({ block: 'start' });
    }

    onClick(event) {
      if (event.target.closest('[data-facets-apply]')) return this.onApply(event);
      const link = event.target.closest(LINKS);
      if (!link || isModified(event) || event.defaultPrevented || this.api === null) return;
      event.preventDefault();
      this.isLeaving = false;
      if (link.closest('[data-facets-sort]')) link.closest('dialog')?.close();
      if (this.api) return this.api.commit(this.applyLink(link));
      this.held.push([link]);
      this.load();
    }

    // writes what the link asks for into the form; returns the sort value for a sort link
    applyLink(link, write = (field, value) => (field.value = value)) {
      const wanted = new URL(link.href).searchParams;
      const form = this.querySelector(FORM);
      if (link.closest('[data-facets-sort]')) {
        const sort = wanted.get('sort_by');
        this.setSort(sort);
        return sort;
      }
      // a chip removes what it drops from the drawn state, "Clear all" removes everything
      const drawn = link.matches('[data-facets-chip]') ? new URL(this.renderedUrl).searchParams : null;
      for (const input of form?.elements ?? []) {
        if (input.type === 'checkbox') {
          const isDropped = !drawn || (drawn.getAll(input.name).includes(input.value) && !wanted.getAll(input.name).includes(input.value));
          if (isDropped) input.checked = false;
        } else if (input.type === 'number') {
          if (!drawn || (drawn.has(input.name) && !wanted.has(input.name))) write(input, '');
        }
      }
      this.syncPrice();
      return null;
    }

    // the price field the customer is still typing in
    typedField() {
      const field = document.activeElement;
      return this.isPriceDirty && field.type === 'number' && this.contains(field) ? field : null;
    }

    // "typed" is left alone; keep = [its name, the last complete value], to be sent instead of the half-typed one
    applyHeld(typed) {
      let sort = null;
      const keep = typed && [typed.name, new URL(this.targetUrl).searchParams.get(typed.name) ?? ''];
      const write = (field, value) => {
        if (field === typed) keep[1] = value;
        else field.value = value;
      };
      for (const [node, checked, value] of this.held.splice(0)) {
        if (node.matches('a')) sort = this.applyLink(node, write) ?? sort;
        else if (node.type === 'checkbox') node.checked = checked;
        else write(node, value);
      }
      return { sort, keep };
    }

    syncForm() {
      const params = new URL(location.href).searchParams;
      for (const input of this.querySelector(FORM)?.elements ?? []) {
        if (input.type === 'checkbox') {
          input.checked = params.getAll(input.name).includes(input.value);
          if (input.checked) input.disabled = false;
        } else if (input.type === 'number') {
          input.value = params.get(input.name) ?? '';
        }
      }
      this.setSort(params.get('sort_by'));
    }

    // the hidden input is disabled without a sort, so that no empty sort_by is sent
    setSort(value) {
      const input = this.querySelector(FORM)?.elements.sort_by;
      if (input) Object.assign(input, { value: value ?? '', disabled: !value });
    }

    onHistory() {
      this.isLeaving = false;
      this.held = []; // the customer left that state
      this.clearPriceEdit();
      this.syncForm();
      this.syncPrice();
      this.targetUrl = location.href;
      this.isStale = true;
      if (this.api) this.api.restore();
      else if (this.api === null) location.reload();
      else this.load();
    }

    onPageShow(event) {
      if (event.persisted) {
        this.isLeaving = false;
        const here = pageKey(location.href);
        // targetUrl differs when the request for it was cut by leaving the page
        if (here !== pageKey(this.renderedUrl) || here !== pageKey(this.targetUrl)) this.onHistory();
        // WebKit resets an autocomplete="off" form on this kind of return, in a task of its own: write the state after it
        this.redrawTimer = setTimeout(() => {
          this.clearPriceEdit(); // the fields are overwritten, so an edit never sent is gone with them
          this.syncForm();
          this.syncPrice();
        });
        return;
      }
      this.syncPrice();
      this.syncSize();
    }

    // the server printed image sizes for the default grid size only
    syncSize() {
      const size = this.querySelector(SIZE + ':checked');
      if (this.api) this.api.sizes();
      else if (size && !size.defaultChecked) this.load();
    }

    // one import per element; a failure is not retried
    load() {
      const { signal } = this.abort;
      this.pending ??= Promise.race([
        import(new URL(this.dataset.updateSrc, location.href)),
        new Promise((resolve, reject) => setTimeout(reject, IMPORT_TIMEOUT_MS)),
      ])
        // only the winner of the race is attached: a module that arrives after the timeout does nothing
        .then((module) => module.attach(this, signal))
        // safe: null switches to full page loads in start() and in the listeners above
        .catch(() => null)
        .then((api) => {
          if (!signal.aborted) this.start(api);
        });
    }

    start(api) {
      const { isLeaving } = this; // the waiting step is older than any click that left the page: keep what that click said
      this.flushStep(); // queued before the older queued values are replayed over the fields
      this.isLeaving = isLeaving;
      this.api = api;
      if (!api) return this.fallBack();
      api.sizes();
      const isPushed = this.held.length > 0 && this.replayHeld(api);
      if (this.isStale && !isPushed) api.restore();
    }

    replayHeld(api) {
      const { sort, keep } = this.applyHeld(this.typedField());
      return api.commit(sort, keep);
    }

    // the module is unavailable: reach the same result with one full page load
    fallBack() {
      // the import was cancelled by that navigation, or a full load would override it
      if (this.isLeaving) return;
      const last = this.held.at(-1)?.[0];
      if (!last) {
        if (this.isStale) location.reload();
        return;
      }
      const typed = this.typedField();
      const { keep } = this.applyHeld(typed);
      // the page is being left: the half-typed price must not go with it
      if (keep) typed.value = keep[1];
      const form = this.querySelector(FORM);
      if (form) form.submit();
      else location.assign(last.href);
    }
  });
}
