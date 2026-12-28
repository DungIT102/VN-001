/* look-view: the look window of one <shoppable-gallery>, imported on the first press of a look (shoppable-gallery.js).
   createLookView(root) -> { open(link, detail), destroy() }.
   The window opens at once with the media and product buttons of the look's <template>; the product column is the
   .quick-view__info of <product url>?section_id=quick-view (its images never enter the page, so they are not requested),
   bound with bindProductForm, once per product shown. Its ids get the dialog id as a prefix, because a quick view of the
   same product may be in the page. Anything that keeps a product from showing leads to its page instead. */
const SECTION_ID = 'quick-view';
const POSITION_MS = 3000; // the status is a visible box while it has text
const ID_REFERENCES = ['for', 'form', 'aria-labelledby', 'aria-describedby', 'aria-controls'];

const importAsset = (src) => import(new URL(src, location.href));

/* product-card.js defines window.productCardQuickAdd, which product-form.js adds with. No other section of the page may
   have loaded it; without an attribute for it, it sits beside product-form.js. If it fails the form submits to /cart. */
const loadQuickAdd = ({ productCardSrc, productFormSrc }) => {
  if (window.productCardQuickAdd) return null;
  const src = productCardSrc || new URL('product-card.js', new URL(productFormSrc, location.href)).href;
  return importAsset(src).catch(() => {});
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
  }

  open(link, detail) {
    if (this.dialog.open) return; // a second press while this module was loading
    this.link = link;
    this.usedPointer = detail > 0;
    this.say();
    this.showLook(link.closest('[data-look]'));
    this.dialog.showModal();
    this.scrollToTop();
    this.say('loading');
  }

  destroy() {
    this.abort.abort();
    this.addWatcher.disconnect();
    this.reset();
    if (this.dialog.open) this.dialog.close();
  }

  reset() {
    this.product?.abort();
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
    this.statusKey = key;
    this.status.textContent = key ? text || this.status.dataset[key] || '' : '';
  }

  scrollToTop() {
    for (let box = this.content.parentElement; box && box !== this.dialog; box = box.parentElement) box.scrollTop = 0;
  }

  /* ---- the look: media and product buttons, from its <template> ---- */

  showLook(look) {
    this.looks = Array.from(this.root.querySelectorAll('[data-look]'));
    this.look = look;
    // cloneNode, not importNode: WebKit can leave imported elements (<video-player>) never upgraded by a later define
    const parts = look.querySelector('[data-look-template]').content.cloneNode(true);
    const media = parts.querySelector('[data-look-media]');
    const thumbs = parts.querySelector('[data-look-thumbs]');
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
    importAsset(this.root.dataset.videoPlayerSrc).catch(() => {});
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
    return !!this.content.querySelector('[name="add"][data-loading]');
  }

  afterAdd() {
    if (!this.waiting || this.isAdding()) return;
    const change = this.waiting;
    this.waiting = null;
    if (this.statusKey !== 'added') return; // rejected: its message stays, nothing moves by itself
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
    this.showProduct(thumb.dataset.productUrl);
    this.say('loading');
  }

  /* ---- the product column ---- */

  async showProduct(href) {
    this.product?.abort(); // also ends the form binding of the product shown before
    this.waiting = null;
    const request = (this.product = new AbortController());
    const { signal } = request;
    this.content.replaceChildren(); // never the old "Add to cart" under the new choice
    const url = sameOrigin(href);
    if (!url) return location.assign(this.link.href);
    try {
      const [form] = await Promise.all([importAsset(this.root.dataset.productFormSrc), loadQuickAdd(this.root.dataset)]);
      const html = await form.fetchHtml(form.productSectionUrl(url, SECTION_ID), signal);
      if (signal.aborted) return;
      this.render(form, html);
      this.bind(form, url, signal);
      if (this.statusKey === 'loading') this.say(); // a position being shown stays
    } catch {
      if (!signal.aborted) location.assign(url);
    }
  }

  // used for the product and again for each variant of it
  render(form, html) {
    const doc = new DOMParser().parseFromString(html, 'text/html'); // inert: nothing in it is requested or run
    const title = doc.querySelector('[id^="QuickViewTitle-"]');
    if (!title) throw new Error('quick view markup missing');
    const info = document.importNode(title.parentElement, true);
    prefixIds(info, this.dialog.id + '-');
    this.content.replaceChildren(info);
    form.installStyle(this.root, doc);
  }

  bind(form, url, signal) {
    form.bindProductForm(this.content, {
      signal,
      sectionUrl: (optionValues) => form.productSectionUrl(url, SECTION_ID, optionValues),
      render: (html) => this.render(form, html),
      say: (key, text) => this.say(key, text),
      opener: this.link, // the cart drawer returns the focus there
      // an add of a product no longer on screen leaves the window open
      onAdded: () => signal.aborted || this.dialog.close()
    });
  }
}

export const createLookView = (root) => new LookView(root);
