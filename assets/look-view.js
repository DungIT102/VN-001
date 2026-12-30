/* look-view: the look window of one <shoppable-gallery>, imported on the first press of a look (shoppable-gallery.js).
   createLookView(root) -> { open(link, detail), destroy() }.
   The window opens at once with the media and product buttons of the look's <template>; the product column is, from
   48em, the .quick-view__info of <product url>?section_id=quick-view (its images never enter the page, so they are not
   requested) and, under it, the [data-look-product-info] of ?section_id=look-product. A product whose HTML the root
   keeps replaces the one shown in the same task; else the column is empty while it loads, and "Loading" is said only
   after LOADING_MS. It is bound with bindProductForm once per product shown; the select of look-product is handled here.
   Its ids get the dialog id as a prefix, because a quick view of the same product may be in the page. Anything that keeps a product from showing leads to its page
   instead. The root gives the looks of the window, templateLooks(), and the media of one, takeMedia(look); it keeps the
   product HTML, keptHtml(url) and productHtml(url), is told which look is shown, warm(look), and when an add is tried,
   dropProduct(url). The files are imported through its importAsset(src), which tries a failed one again. */
const SECTION_ID = 'quick-view';
const PHONE_SECTION_ID = 'look-product';
const WIDE_QUERY = '(min-width: 48em)'; // the breakpoint of the window's stylesheet
const VARIANT_SELECT = '[data-look-variant]';
const VARIANT_ID = '[data-product-form] [name="id"]';
const ADD = '[name="add"]';
const LINK = 'a[href]'; // "Choose options"
// where the focus goes, in this order, when the new column has no twin of the control it was on
const FOCUS_FALLBACKS = [VARIANT_SELECT, 'input[type="radio"]:checked', ADD, LINK];
const POSITION_MS = 3000; // the status is a visible box while it has text
const LOADING_MS = 400; // a shorter wait is not worth a message
const ID_REFERENCES = ['for', 'form', 'aria-labelledby', 'aria-describedby', 'aria-controls'];
// parts of the quick view column this window does not offer: quantity, "Buy it now", "View details"
const LEFT_OUT = '[data-quantity-input], [name="return_to"], [data-quick-view-details]';

/* product-card.js defines window.productCardQuickAdd, which product-form.js adds with. No other section of the page may
   have loaded it; without an attribute for it, it sits beside product-form.js. */
const loadQuickAdd = (root) => {
  if (window.productCardQuickAdd) return null;
  const { productCardSrc, productFormSrc } = root.dataset;
  const src = productCardSrc || new URL('product-card.js', new URL(productFormSrc, location.href)).href;
  // Safe to ignore a failure: the form then submits to /cart.
  return root.importAsset(src).catch(() => {});
};

const sameOrigin = (href) => {
  const url = new URL(href, location.href);
  return url.origin === location.origin ? url.href : null;
};

// pause() alone keeps downloading, and a closing dialog is still on screen: the poster stays
const stopVideos = (holder) => {
  holder.querySelectorAll('video').forEach((video) => {
    video.pause();
    video.querySelectorAll('source').forEach((source) => source.remove());
    video.removeAttribute('src');
    video.load();
  });
};

// before the column enters the page; without the quantity control the form still sends one
const trimColumn = (column) => {
  const quantity = column.querySelector('[data-quantity-field]');
  if (quantity) {
    const one = column.ownerDocument.createElement('input');
    one.type = 'hidden';
    one.name = quantity.name;
    one.setAttribute('value', '1');
    quantity.closest('[data-quantity-input]').before(one);
  }
  column.querySelectorAll(LEFT_OUT).forEach((part) => part.remove());
};

const prefixIds = (element, prefix) => {
  [element, ...element.querySelectorAll('*')].forEach((node) => {
    // the attribute, not node.id: on a <form> that is its <input name="id">
    const id = node.getAttribute('id');
    if (id) node.setAttribute('id', prefix + id);
    ID_REFERENCES.forEach((name) => {
      const value = node.getAttribute(name);
      if (value) node.setAttribute(name, value.trim().split(/\s+/).map((id) => prefix + id).join(' '));
    });
  });
};

class LookView {
  constructor(root) {
    this.root = root;
    this.dialog = root.querySelector('dialog');
    const find = (selector) => this.dialog.querySelector(selector);
    this.media = find('[data-look-slot="media"]');
    this.thumbs = find('[data-look-slot="thumbs"]');
    this.content = find('[data-look-product-content]');
    this.status = find('[data-look-status]');
    // text appended to the status is then read without what was there (restoreVariant)
    this.status.setAttribute('aria-atomic', 'false');
    this.abort = new AbortController();
    const { signal } = this.abort;
    this.dialog.addEventListener('click', (event) => this.onClick(event), { signal });
    this.dialog.addEventListener('close', () => this.onClose(), { signal });
    // the ring on the link after closing follows the last input in the window
    this.dialog.addEventListener('keydown', () => (this.usedPointer = false), { signal });
    this.dialog.addEventListener('pointerdown', () => (this.usedPointer = true), { signal });
    // product-form.js marks "Add to cart" with data-loading while it adds
    this.addWatcher = new MutationObserver(() => this.afterAdd());
    this.addWatcher.observe(this.content, { subtree: true, attributeFilter: ['data-loading'] });
    this.content.addEventListener('change', (event) => event.target.matches(VARIANT_SELECT) && this.changeVariant(event.target), { signal });
    // also covers a rejected add, even one that answers after the window is closed
    this.content.addEventListener('submit', () => this.root.dropProduct(this.productUrl), { signal });
    this.wide = matchMedia(WIDE_QUERY);
    this.wide.addEventListener('change', () => this.redraw(), { signal });
  }

  open(link, detail) {
    if (this.dialog.open) return; // a second press while this module was loading
    this.link = link;
    this.usedPointer = detail > 0;
    this.say();
    this.showLook(link.closest('[data-look]'));
    this.dialog.showModal();
    this.scrollToTop();
  }

  destroy() {
    this.abort.abort();
    this.addWatcher.disconnect();
    this.reset();
    if (this.dialog.open) this.dialog.close();
  }

  reset() {
    this.product?.abort();
    this.cancelVariant();
    this.content.removeAttribute('tabindex');
    stopVideos(this.media);
    this.say();
  }

  onClose() {
    if (this.dialog.open) return; // opened again before this event arrived
    this.reset();
    if (this.link.isConnected) this.link.focus(this.usedPointer ? { focusVisible: false } : undefined);
  }

  say(key, text) {
    clearTimeout(this.statusTimer);
    clearTimeout(this.loadingTimer);
    this.statusKey = key;
    this.status.textContent = key ? text || this.status.dataset[key] || '' : '';
  }

  // clears the status now; "Loading" follows unless something else is said or the wait ends first
  sayLoadingLater() {
    this.say();
    this.loadingTimer = setTimeout(() => this.say('loading'), LOADING_MS);
  }

  endLoading() {
    clearTimeout(this.loadingTimer);
    if (this.statusKey === 'loading') this.say(); // a position being shown stays
  }

  scrollToTop() {
    for (let box = this.content.parentElement; box && box !== this.dialog; box = box.parentElement) box.scrollTop = 0;
  }

  /* ---- the look: media and product buttons, from its <template> ---- */

  showLook(look) {
    this.looks = this.root.templateLooks();
    this.look = look;
    this.root.warm(look);
    const media = this.root.takeMedia(look);
    const thumbs = look.querySelector('[data-look-template]').content.querySelector('[data-look-thumbs]')?.cloneNode(true);
    stopVideos(this.media);
    this.media.replaceChildren(media);
    this.thumbs.replaceChildren(...(thumbs ? [thumbs] : []));
    this.loadVideoPlayer();
    this.markSteps();
    const first = thumbs?.querySelector('[data-look-product]');
    this.showProduct(first ? first.dataset.productUrl : look.querySelector('[data-look-open]').href);
  }

  loadVideoPlayer() {
    if (!this.media.querySelector('video-player') || customElements.get('video-player')) return;
    // without it the video keeps the native controls of the server markup
    this.root.importAsset(this.root.dataset.videoPlayerSrc).catch(() => {});
  }

  // aria-disabled, not disabled: the button keeps the focus at either end
  markSteps() {
    const index = this.looks.indexOf(this.look);
    this.dialog.querySelectorAll('[data-look-step]').forEach((button) => {
      const next = index + Number(button.dataset.lookStep);
      button.setAttribute('aria-disabled', String(next < 0 || next >= this.looks.length));
    });
  }

  onClick(event) {
    const step = event.target.closest('[data-look-step]');
    const thumb = event.target.closest('[data-look-product]');
    if (!step && !thumb) return;
    const change = step ? () => this.step(Number(step.dataset.lookStep)) : () => this.chooseProduct(thumb);
    // a switch ends the binding that reports a running add: the last press waits for the outcome
    if (this.isAdding()) this.waiting = change;
    else change();
  }

  isAdding() {
    return !!this.content.querySelector(ADD + '[data-loading]');
  }

  // what had to wait for the add: the switch pressed, the variant answer, the other layout
  afterAdd() {
    if (this.isAdding()) return;
    const change = this.waiting;
    this.waiting = null;
    // rejected: its message stays, nothing moves by itself
    if (change && this.statusKey === 'added') this.switchAfterAdd(change);
    this.settleVariant();
    this.redraw();
  }

  switchAfterAdd(change) {
    const added = this.status.textContent;
    change();
    if (this.statusKey === 'added') return; // the press changed nothing
    // said together with what the switch says, or the new text would replace it at once
    this.sayBriefly(this.statusKey === 'position' ? added + ' ' + this.status.textContent : added);
  }

  // 'position' is no data- key of the status: the text is given, and it goes after a while
  sayBriefly(text) {
    this.say('position', text);
    this.statusTimer = setTimeout(() => this.say(), POSITION_MS);
  }

  step(by) {
    const index = this.looks.indexOf(this.look) + by;
    if (!this.looks[index]) return;
    this.showLook(this.looks[index]);
    this.scrollToTop();
    this.announcePosition(index);
  }

  announcePosition(index) {
    const text = this.status.dataset.position.replace('[index]', index + 1).replace('[count]', this.looks.length);
    this.sayBriefly(text);
  }

  chooseProduct(thumb) {
    if (thumb.getAttribute('aria-current') === 'true') return;
    this.thumbs.querySelectorAll('[data-look-product]').forEach((other) => other.setAttribute('aria-current', String(other === thumb)));
    this.say(); // what was said about the product before does not hold for this one
    this.showProduct(thumb.dataset.productUrl);
  }

  /* ---- the product column ---- */

  showProduct(href) {
    this.product?.abort(); // also ends the form binding of the product shown before
    this.cancelVariant();
    this.waiting = null;
    const { signal } = (this.product = new AbortController());
    const focused = this.focusedControl();
    const url = sameOrigin(href);
    if (!url) return location.assign(this.link.href);
    this.productUrl = url;
    this.sectionId = this.wantedSection();
    const html = this.form && this.root.keptHtml(this.form.productSectionUrl(url, this.sectionId));
    if (focused) this.holdFocus(focused); // on the column while its controls are replaced
    // kept: swapped in this task, so no frame shows an empty column
    if (html) {
      loadQuickAdd(this.root); // asked again if it failed before
      return this.fill(url, html, signal, focused);
    }
    this.content.replaceChildren(); // never the old "Add to cart" under the new choice
    if (!this.statusKey) this.sayLoadingLater();
    this.loadProduct(url, signal, focused);
  }

  async loadProduct(url, signal, focused) {
    try {
      const [form] = await Promise.all([this.root.importAsset(this.root.dataset.productFormSrc), loadQuickAdd(this.root)]);
      if (signal.aborted) return;
      this.form = form;
      const html = await this.root.productHtml(form.productSectionUrl(url, this.sectionId));
      if (signal.aborted) return;
      if (html === null) throw new Error('product request failed');
      this.fill(url, html, signal, focused);
    } catch {
      if (!signal.aborted) location.assign(url);
    }
  }

  fill(url, html, signal, focused) {
    try {
      this.render(this.form, html);
      this.bind(this.form, url, signal);
    } catch {
      return location.assign(url); // as for a failed request: the product page
    }
    this.refocus(focused);
    this.endLoading();
  }

  // used for the product and again for each variant of it
  render(form, html) {
    const doc = new DOMParser().parseFromString(html, 'text/html'); // inert: nothing in it is requested or run
    const source = this.sectionId === SECTION_ID ? this.quickViewColumn(doc) : doc.querySelector('[data-look-product-info]');
    if (!source) throw new Error('product markup missing');
    const info = document.importNode(source, true);
    prefixIds(info, this.dialog.id + '-');
    this.content.replaceChildren(info);
    form.installStyle(this.root, doc);
  }

  quickViewColumn(doc) {
    const column = doc.querySelector('[id^="QuickViewTitle-"]')?.parentElement;
    if (column) trimColumn(column);
    return column;
  }

  bind(form, url, signal) {
    form.bindProductForm(this.content, {
      signal,
      sectionUrl: (optionValues) => form.productSectionUrl(url, this.sectionId, optionValues),
      render: (html) => this.render(form, html),
      // the option change of the wide column says "loading" too: the same wait applies
      say: (key, text) => (key === 'loading' ? this.sayLoadingLater() : this.say(key, text)),
      opener: this.link, // the cart drawer returns the focus there
      // an add of a product no longer on screen leaves the window open
      onAdded: () => signal.aborted || this.dialog.close()
    });
  }

  /* ---- the select of the phone column: one value per variant ---- */

  changeVariant(select) {
    const input = this.content.querySelector(VARIANT_ID);
    if (!input) return;
    input.value = select.value; // in the same event: "Add to cart" sends the new choice
    this.cancelVariant();
    const request = (this.variant = new AbortController());
    // the price on screen is the old one until the answer: the column is busy
    this.content.setAttribute('aria-busy', 'true');
    // "adding" stays; a "loading" already there is not said again
    if (!this.isAdding() && this.statusKey !== 'loading') this.sayLoadingLater();
    const url = this.variantUrl(select.value);
    this.form
      .fetchHtml(this.form.productSectionUrl(url, PHONE_SECTION_ID), request.signal)
      .then((html) => () => this.swapVariant(url, html), () => () => this.restoreVariant())
      .then((settle) => {
        if (request.signal.aborted) return;
        this.settle = settle;
        this.settleVariant();
      });
  }

  cancelVariant() {
    this.variant?.abort();
    this.settle = null;
    this.content.removeAttribute('aria-busy');
  }

  // waits for a running add: a swap would take its button away, and with it the outcome
  settleVariant() {
    if (!this.settle || this.isAdding()) return;
    const settle = this.settle;
    this.settle = null;
    this.content.removeAttribute('aria-busy');
    settle();
  }

  swapVariant(url, html) {
    const focused = this.focusedControl();
    try {
      this.render(this.form, html);
    } catch {
      return this.restoreVariant(); // says "error": the old variant stays
    }
    this.productUrl = url;
    this.refocus(focused);
    this.endLoading();
  }

  // back to the variant whose price is on screen: the option the server marked
  restoreVariant() {
    const select = this.content.querySelector(VARIANT_SELECT);
    const shown = Array.from(select.options).find((option) => option.defaultSelected);
    select.value = shown.value;
    this.content.querySelector(VARIANT_ID).value = shown.value;
    if (this.statusKey === 'failed') return; // a rejected add stays readable
    if (this.statusKey !== 'added') return this.say('error');
    // appended, not rewritten: "Added" stays on screen and is not read a second time
    this.statusKey = 'error';
    this.status.append(' ' + this.status.dataset.error);
  }

  variantUrl(variantId) {
    const url = new URL(this.productUrl);
    url.searchParams.set('variant', variantId);
    return url.href;
  }

  /* ---- the other layout, and the focus across a swap ---- */

  wantedSection() {
    return this.wide.matches ? SECTION_ID : PHONE_SECTION_ID;
  }

  // the window crossed the breakpoint: the same product and variant in the other layout
  redraw() {
    if (!this.dialog.open || this.isAdding() || this.sectionId === this.wantedSection()) return;
    const variantId = this.content.querySelector(VARIANT_ID)?.value;
    this.showProduct(variantId ? this.variantUrl(variantId) : this.productUrl);
  }

  // the control of the column the customer is on, as a selector its replacement matches
  focusedControl() {
    const active = document.activeElement;
    if (!this.content.contains(active)) return null;
    if (active === this.content) return this.heldFocus; // still waiting since an earlier swap
    const id = active.getAttribute('id');
    if (id) return '#' + CSS.escape(id);
    return active.matches(LINK) ? LINK : ADD;
  }

  // while the column is empty it has the focus itself, which so stays in the window
  holdFocus(selector) {
    this.heldFocus = selector;
    this.content.tabIndex = -1;
    this.content.focus({ preventScroll: true });
  }

  refocus(selector) {
    const active = document.activeElement;
    // anywhere else: the customer moved on meanwhile
    if (selector && [document.body, this.dialog, this.content].includes(active)) {
      const twins = [selector, ...FOCUS_FALLBACKS].map((one) => this.content.querySelector(one + ':not(:disabled)'));
      twins.find(Boolean)?.focus();
    }
    // taking tabindex from a focused element would drop the focus
    if (document.activeElement !== this.content) this.content.removeAttribute('tabindex');
  }
}

export const createLookView = (root) => new LookView(root);
