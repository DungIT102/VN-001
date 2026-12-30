/* slide-video: plays the muted video only while seen (slide shown, in viewport, tab visible, not paused, no reduced motion); reads no layout.
   The toggle's pref 'play' overrides reduced motion and carousel pause, 'pause' holds it; the button label must match the state. */
if (!customElements.get('slide-video')) {
  customElements.define('slide-video', class SlideVideo extends HTMLElement {
    connectedCallback() {
      const slide = this.closest('.carousel__slide');
      this.video = this.querySelector('video');
      if (!this.video || !slide) return;
      this.carousel = this.closest('carousel-slider');
      this.motion = matchMedia('(prefers-reduced-motion: reduce)');
      this.abort = new AbortController();
      const opts = { signal: this.abort.signal };
      this.btn = this.closest('.slide__media')?.querySelector('.slide__video-toggle');
      const on = (el, type, fn) => el && el.addEventListener(type, () => {
        this.pref = fn();
        this.sync();
      }, opts);
      on(this.btn, 'click', () => (this.isHeld() ? 'play' : 'pause'));
      on(this.motion, 'change', () => 0);
      document.addEventListener('visibilitychange', this, opts);
      const watch = (key, el, root, threshold) => {
        const io = new IntersectionObserver((entries) => {
          const e = entries.at(-1);
          this[key] = e.isIntersecting && e.intersectionRatio >= threshold - 0.001;
          this.sync();
        }, { root, threshold });
        io.observe(el);
        return io;
      };
      this.observers = [watch('isShown', slide, this.closest('.carousel__track'), 0.6), watch('isInView', this, null, 0.01)];
      if (this.carousel) {
        const mo = new MutationObserver(() => this.sync());
        mo.observe(this.carousel, { attributes: true, attributeFilter: ['data-paused'] });
        this.observers.push(mo);
      }
    }

    disconnectedCallback() {
      this.abort?.abort();
      this.observers?.forEach((o) => o.disconnect());
      this.abort = this.observers = null;
    }

    isHeld() {
      return this.pref === 'pause' || (this.pref !== 'play' && (this.motion.matches || this.carousel?.hasAttribute('data-paused')));
    }

    handleEvent() {
      this.sync();
    }

    sync() {
      const video = this.video;
      const isHeld = this.isHeld();
      const btn = this.btn;
      if (btn) {
        btn.toggleAttribute('data-paused', isHeld);
        btn.setAttribute('aria-label', btn.dataset[isHeld ? 'labelPlay' : 'labelPause']);
      }
      const isPlayable = this.isShown && this.isInView && !document.hidden && !isHeld;
      if (!isPlayable) video.pause();
      else if (video.paused) video.play().catch(() => {});
    }
  });
}
