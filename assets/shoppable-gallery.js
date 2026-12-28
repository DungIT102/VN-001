/* shoppable-gallery: what a look grid needs on load. Without it every look is a plain link to its first product.
   The links become buttons of the look window (look-view.js, imported on the first press); a mouse over a look plays its
   video, marked with data-playing on [data-look] for the stylesheet. */
const TAG = 'shoppable-gallery';

if (!customElements.get(TAG)) {
  customElements.define(TAG, class ShoppableGallery extends HTMLElement {
    connectedCallback() {
      this.abort = new AbortController();
      this.motion = matchMedia('(prefers-reduced-motion: reduce)');
      this.querySelectorAll('[data-look-open]').forEach((link) => {
        link.setAttribute('role', 'button');
        link.setAttribute('aria-haspopup', 'dialog');
      });
      this.listen(this, 'click', (event) => this.onClick(event));
      this.listen(this, 'keydown', (event) => this.onSpace(event));
      this.listen(this, 'keyup', (event) => this.onSpace(event));
      this.listen(this, 'pointerover', (event) => this.onHover(event, true));
      this.listen(this, 'pointerout', (event) => this.onHover(event, false));
      // media events do not bubble: capture
      this.listen(this, 'playing', (event) => this.markPlaying(event, true), true);
      this.listen(this, 'pause', (event) => this.markPlaying(event, false), true);
      this.listen(this.motion, 'change', () => this.stopPreviews());
    }

    disconnectedCallback() {
      this.abort.abort();
      this.stopPreviews();
      this.view?.destroy();
      this.view = null;
      // back to the server markup; the "pause" listener is gone with the signal
      this.querySelectorAll('[data-look]').forEach((look) => look.removeAttribute('data-playing'));
      this.querySelectorAll('[data-look-open]').forEach((link) => {
        link.removeAttribute('role');
        link.removeAttribute('aria-haspopup');
      });
    }

    listen(target, type, handler, capture = false) {
      target.addEventListener(type, handler, { capture, signal: this.abort.signal });
    }

    onClick(event) {
      const link = event.target.closest('[data-look-open]');
      // a modified or middle click keeps its meaning: the product in another tab or window
      if (!link || event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      this.openLook(link, event.detail);
    }

    // role="button" promises Space; like a native button it acts on release
    onSpace(event) {
      const link = event.key === ' ' && event.target.closest('[data-look-open]');
      if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (event.type === 'keydown') this.spaceLink = link;
      else if (this.spaceLink === link) {
        this.spaceLink = null;
        link.click();
      }
    }

    openLook(link, detail) {
      const { signal } = this.abort;
      this.stopPreviews();
      import(new URL(this.dataset.lookViewSrc, location.href))
        .then(({ createLookView }) => {
          if (signal.aborted) return;
          this.view ||= createLookView(this);
          this.view.open(link, detail);
        })
        .catch(() => location.assign(link.href)); // the link still leads to the product
    }

    onHover(event, isEntering) {
      if (event.pointerType !== 'mouse') return; // a tap opens the look, it is not a hover
      const look = event.target.closest('[data-look]');
      if (!look || look.contains(event.relatedTarget)) return;
      const video = look.querySelector('[data-look-video]');
      if (!video) return;
      if (!isEntering) video.pause();
      // refused or interrupted: the cover image stays, nothing else depends on the video
      else if (!this.motion.matches) video.play().catch(() => {});
    }

    markPlaying(event, isPlaying) {
      if (!event.target.matches('[data-look-video]')) return;
      event.target.closest('[data-look]')?.toggleAttribute('data-playing', isPlaying);
    }

    stopPreviews() {
      this.querySelectorAll('[data-look-video]').forEach((video) => video.pause());
    }
  });
}
