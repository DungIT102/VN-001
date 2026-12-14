/* carousel-slider: prev/next/dots/keys over a scroll-snap track, loops around.
   Axis comes from the computed scroll-snap-type (CSS decides), read on connect and when 48em flips.
   Layout is read only inside go(); IntersectionObserver callbacks read no layout.
   Hooks for state code (autoplay): this.go(index, behavior), this.index, this.slides, this.signal.
   Follow: data-carousel-follow inside a <dialog> jumps on overlay:open to the slide (data-media-id) shown by the
   carousel next to the [commandfor=dialog.id] opener, read via its public index/slides; no match = slide 0. */
if (!customElements.get('carousel-slider')) {
  customElements.define('carousel-slider', class CarouselSlider extends HTMLElement {
    connectedCallback() {
      const track = this.querySelector('.carousel__track');
      this.track = track;
      this.slides = Array.from(this.querySelectorAll('.carousel__slide'));
      this.dots = Array.from(this.querySelectorAll('.carousel__dot'));
      this.index = 0;
      this.dotIndex = -1;
      this.until = 0;
      this.isRunning = false;
      this.status = this.querySelector('[data-carousel-status]');
      if (!track || this.slides.length < 2) return;

      const abort = (this.abort = new AbortController());
      const signal = (this.signal = abort.signal);
      const on = (el, type, fn, opts) => el && el.addEventListener(type, fn, { signal, ...opts });

      this.readAxis();
      const wide = matchMedia('(min-width: 48em)');
      on(wide, 'change', () => this.readAxis());
      this.motion = matchMedia('(prefers-reduced-motion: reduce)');

      on(this.querySelector('.carousel__prev'), 'click', () => this.go(this.index - 1));
      on(this.querySelector('.carousel__next'), 'click', () => this.go(this.index + 1));
      this.dots.forEach((dot, i) => on(dot, 'click', () => this.go(i)));
      on(this, 'keydown', (event) => this.onKey(event));

      this.observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (entry.intersectionRatio < 0.6) continue;
          const i = this.slides.indexOf(entry.target);
          // While go() scrolls, slides passed on the way (or stale entries from before it) are not "shown": only the target counts until the window ends
          if (Date.now() < this.until && i !== this.goal) continue;
          this.show(i, true);
        }
      }, { root: track, threshold: 0.6 });
      this.slides.forEach((slide) => this.observer.observe(slide));
      ['pointerdown', 'wheel', 'touchstart'].forEach((type) => on(track, type, this, { passive: true }));

      on(document, 'shopify:block:select', this);
      if (this.hasAttribute('data-carousel-follow')) on(this.closest('dialog'), 'overlay:open', this);
      if (!this.hasAttribute('data-autoplay')) return;
      // Autoplay state: user (Pause button), still (reduced motion / editor), hover (mouse), focus,
      // off (outside viewport), hid (tab hidden), sel (selected in editor). Any flag set = paused.
      this.f = { user: false, still: this.stillMode(), hover: false, focus: false, off: false, hid: document.hidden, sel: false };
      this.pause = this.querySelector('.carousel__pause');
      on(this.pause, 'click', this);
      ['focusin', 'focusout', 'pointerenter', 'pointerleave'].forEach((type) => on(this, type, this));
      ['visibilitychange', 'shopify:section:select', 'shopify:section:deselect', 'shopify:block:deselect']
        .forEach((type) => on(document, type, this));
      on(this.motion, 'change', this);
      this.viewObserver = new IntersectionObserver((entries) => {
        const entry = entries[entries.length - 1];
        this.f.off = !entry.isIntersecting;
        this.sync();
      });
      this.viewObserver.observe(this);
      this.sync();
    }

    disconnectedCallback() {
      clearTimeout(this.timer);
      if (this.abort) this.abort.abort();
      if (this.observer) this.observer.disconnect();
      if (this.viewObserver) this.viewObserver.disconnect();
      this.abort = this.observer = this.viewObserver = null;
    }

    stillMode() {
      return this.motion.matches || !!(window.Shopify && window.Shopify.designMode);
    }

    handleEvent(event) {
      const type = event.type;
      const f = this.f;
      if (type === 'pointerdown' || type === 'wheel' || type === 'touchstart') {
        this.until = 0; // user takes over the track: follow what they land on
        return;
      }
      if (type === 'overlay:open') {
        this.followSource();
        return;
      }
      if (type === 'shopify:block:select') {
        if (!this.contains(event.target)) return;
        const i = this.slides.findIndex((slide) => slide.contains(event.target));
        if (i >= 0) this.go(i, 'instant');
        if (!f) return;
        f.sel = true;
      } else if (type.endsWith('deselect') && !(this.contains(event.target) || event.target.contains(this))) {
        return;
      } else if (type === 'click') {
        // Play also clears hover/focus so it starts at once, they re-apply on the next enter
        const wasStopped = f.user || f.still;
        f.user = !wasStopped;
        if (wasStopped) f.still = f.hover = f.focus = f.sel = false;
      } else if (type === 'focusin' || type === 'focusout') {
        f.focus = type === 'focusin' || this.contains(event.relatedTarget);
      } else if (type.startsWith('pointer')) {
        if (event.pointerType === 'mouse') f.hover = type === 'pointerenter';
      } else if (type === 'visibilitychange') {
        f.hid = document.hidden;
      } else if (type === 'change') {
        f.still = this.stillMode();
      } else if (type === 'shopify:section:select') {
        f.sel = event.target.contains(this);
      } else {
        f.sel = false;
      }
      this.sync();
    }

    // Follow mode: land on the slide the opener's carousel shows, matched by data-media-id (video can shift indexes)
    followSource() {
      const opener = document.querySelector(`[commandfor="${CSS.escape(this.closest('dialog').id)}"]`);
      const source = opener?.parentElement.querySelector('carousel-slider');
      const id = source?.slides?.[source.index]?.dataset.mediaId;
      this.go(Math.max(this.slides.findIndex((slide) => slide.dataset.mediaId === id), 0), 'instant');
    }

    sync() {
      const f = this.f;
      const shown = f.user || f.still;
      const isRunning = !(shown || f.hover || f.focus || f.off || f.hid || f.sel);
      clearTimeout(this.timer);
      this.isRunning = isRunning;
      this.toggleAttribute('data-paused', shown);
      this.track.setAttribute('aria-live', isRunning ? 'off' : 'polite');
      if (this.pause) this.pause.setAttribute('aria-label', this.dataset[shown ? 'labelPlay' : 'labelPause']);
      if (isRunning) {
        this.timer = setTimeout(() => {
          this.go(this.index + 1, '', true);
          this.sync();
        }, parseInt(this.dataset.interval, 10) || 5000);
      }
    }

    readAxis() {
      const style = getComputedStyle(this.track);
      this.isVertical = style.scrollSnapType.startsWith('y');
      this.isRtl = style.direction === 'rtl';
    }

    show(index, isAuto) {
      if (index < 0 || index === this.dotIndex) return;
      const isFirst = this.dotIndex < 0;
      this.index = this.dotIndex = index;
      // Say the slide only for user moves or while stopped; never while autoplay runs (WCAG 2.2.2)
      const text = this.status && this.dataset.labelSlide.replace('[i]', index + 1);
      if (text && !isFirst && (!isAuto || !this.isRunning) && this.status.textContent !== text) this.status.textContent = text;
      if (!isAuto && this.f) this.sync();
      this.dots.forEach((dot, i) => dot.setAttribute('aria-current', i === index ? 'true' : 'false'));
    }

    go(index, behavior, isAuto) {
      const count = this.slides.length;
      const slide = this.slides[((index % count) + count) % count];
      const track = this.track;
      if (!slide || !track) return;
      const goal = this.slides.indexOf(slide);
      behavior = behavior || (this.motion.matches ? 'instant' : 'smooth');
      // Any move to another slide needs the "wait for target" window, instant too: the observer may still report the old slide
      this.goal = goal;
      this.until = goal !== this.dotIndex ? Date.now() + 1000 : 0;
      this.show(goal, isAuto);
      // offsetParent is .carousel, not the track: subtract the track offset
      const top = slide.offsetTop - track.offsetTop;
      let left = slide.offsetLeft - track.offsetLeft;
      if (this.isRtl) left -= track.scrollWidth - track.clientWidth;
      track.scrollTo({
        [this.isVertical ? 'top' : 'left']: this.isVertical ? top : left,
        behavior,
      });
    }

    onKey(event) {
      const target = event.target;
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (target.closest && target.closest('input, textarea, select, [contenteditable]')) return;
      const keys = this.isVertical ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight'];
      let step = keys.indexOf(event.key);
      if (step < 0) return;
      step = step ? 1 : -1;
      if (this.isRtl && !this.isVertical) step = -step;
      event.preventDefault();
      this.go(this.index + step);
    }
  });
}
