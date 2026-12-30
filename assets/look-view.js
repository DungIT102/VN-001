/* look-view: the look window of one <shoppable-gallery>, imported on the first press of a look (shoppable-gallery.js).
   createLookView(root) -> { open(link, detail), destroy() }.
   The window shows the media of the look and its set (outfit-set, sent by product-set.js), both from the <template> of
   the look: nothing is fetched as HTML. Within one opening each look keeps its set, so the variants chosen are still
   there on the way back. A set still sending is never thrown away: next and previous wait for its answer, and one that
   another look takes the place of after closing is kept in [data-look-parked], outside the dialog, where product-set.js
   holds its result until the window is closed.
   The link of the look opened last carries data-dialog-opener, for product-set.js to give the focus back to it.
   The root gives the looks of the window, templateLooks(), and the media of one, takeMedia(look). The files are imported
   through its importAsset(src), which tries a failed one again. */
const SET = '[data-product-set]';
const SENDING_SET = SET + '[data-loading]';
const POSITION_MS = 3000; // the status is a visible box while it has text

// pause() alone keeps downloading, and a closing dialog is still on screen: the poster stays
const stopVideos = (holder) => {
  holder.querySelectorAll('video').forEach((video) => {
    video.pause();
    video.querySelectorAll('source').forEach((source) => source.remove());
    video.removeAttribute('src');
    video.load();
  });
};

class LookView {
  constructor(root) {
    this.root = root;
    this.dialog = root.querySelector('dialog');
    const find = (selector) => this.dialog.querySelector(selector);
    this.media = find('[data-look-slot="media"]');
    this.setSlot = find('[data-look-slot="set"]');
    this.status = find('[data-look-status]');
    this.parked = root.querySelector('[data-look-parked]');
    this.sets = new Map(); // look -> its <outfit-set>, for this opening
    this.abort = new AbortController();
    const { signal } = this.abort;
    this.dialog.addEventListener('click', (event) => this.onClick(event), { signal });
    this.dialog.addEventListener('close', () => this.onClose(), { signal });
    // the ring on the link after closing follows the last input in the window
    this.dialog.addEventListener('keydown', () => (this.usedPointer = false), { signal });
    this.dialog.addEventListener('pointerdown', () => (this.usedPointer = true), { signal });
    // product-set.js marks a sending form with data-loading
    this.addWatcher = new MutationObserver(() => this.afterAdd());
    this.addWatcher.observe(this.setSlot, { subtree: true, attributeFilter: ['data-loading'] });
  }

  open(link, detail) {
    if (this.dialog.open) return; // a second press while this module was loading
    this.link?.removeAttribute('data-dialog-opener');
    this.link = link;
    link.dataset.dialogOpener = this.dialog.id;
    this.usedPointer = detail > 0;
    this.say();
    this.dropSets();
    this.showLook(link.closest('[data-look]'));
    this.dialog.showModal();
    this.scrollToTop();
  }

  destroy() {
    this.abort.abort();
    this.addWatcher.disconnect();
    this.reset();
    this.link?.removeAttribute('data-dialog-opener');
    if (this.dialog.open) this.dialog.close();
  }

  reset() {
    this.waiting = null;
    stopVideos(this.media);
    this.say();
  }

  onClose() {
    if (this.dialog.open) return; // opened again before this event arrived
    this.reset();
    if (this.link.isConnected) this.link.focus(this.usedPointer ? { focusVisible: false } : undefined);
  }

  say(text = '') {
    clearTimeout(this.statusTimer);
    this.status.textContent = text;
  }

  sayBriefly(text) {
    this.say(text);
    this.statusTimer = setTimeout(() => this.say(), POSITION_MS);
  }

  // every box around the set that may be the one that scrolls, itself included
  scrollToTop() {
    for (let box = this.setSlot; box && box !== this.dialog; box = box.parentElement) box.scrollTop = 0;
  }

  showLook(look, by) {
    this.looks = this.root.templateLooks();
    this.look = look;
    const media = this.root.takeMedia(look);
    stopVideos(this.media);
    this.media.replaceChildren(media);
    this.showSet(look, by);
    this.loadVideoPlayer();
    this.markSteps();
  }

  // a new opening starts from what the server printed; a set still sending stays, product-set.js writes into it
  dropSets() {
    this.sets.forEach((set, look) => {
      if (set.querySelector(SENDING_SET)) return;
      set.remove();
      this.sets.delete(look);
    });
  }

  // by: the direction of the step; a focus inside the set being replaced goes to that button (WebKit leaves it there
  // on a mouse press)
  showSet(look, by) {
    const shown = this.setSlot.firstElementChild;
    const next = this.sets.get(look) || this.copySet(look);
    if (shown === next) return;
    const hadFocus = this.setSlot.contains(document.activeElement);
    if (shown?.querySelector(SENDING_SET)) this.parked.append(shown);
    this.setSlot.replaceChildren(next);
    this.sets.set(look, next);
    if (hadFocus) this.dialog.querySelector(`[data-look-step="${by}"]`)?.focus();
  }

  // cloneNode, not importNode, as for the media (shoppable-gallery.js)
  copySet(look) {
    const source = look.querySelector('[data-look-template]').content.querySelector('outfit-set');
    return document.adoptNode(source.cloneNode(true));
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
    const button = event.target.closest('[data-look-step]');
    if (!button) return;
    const by = Number(button.dataset.lookStep);
    // the last press waits for the outcome of a running add, which the look on screen reports
    if (this.setSlot.querySelector(SENDING_SET)) this.waiting = by;
    else this.step(by);
  }

  // A switch pressed during an add happens once it has succeeded and the window is still open. A rejected add stays, with
  // its message; with the cart drawer the window closes instead.
  afterAdd() {
    const form = this.setSlot.querySelector(SET);
    if (!form || form.hasAttribute('data-loading')) return;
    const by = this.waiting;
    this.waiting = null;
    if (by && form.hasAttribute('data-success')) this.step(by, form.querySelector('[data-set-status]').textContent);
  }

  // added: what the set left behind said of its add, said again since it leaves the screen
  step(by, added = '') {
    const index = this.looks.indexOf(this.look) + by;
    if (!this.looks[index]) return;
    this.showLook(this.looks[index], by);
    this.scrollToTop();
    const position = this.status.dataset.position.replace('[index]', index + 1).replace('[count]', this.looks.length);
    this.sayBriefly([added, position].filter(Boolean).join(' '));
  }
}

export const createLookView = (root) => new LookView(root);
