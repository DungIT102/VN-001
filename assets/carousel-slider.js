/* carousel-slider: prev/next/dots/keys over a scroll-snap track, loops around.
   Axis comes from the computed scroll-snap-type (CSS decides), read on connect and when 48em flips.
   Layout is read only inside go(); IntersectionObserver callbacks read no layout.
   Glide: data-glide on the root = every step slides exactly one frame (CSS keyframes, JS only writes state). go() sets
   data-sliding on the root (CSS turns snap off), jumps the track to the target, then puts data-slide-move plus
   --stf-carousel-move-from/-to (full translate values) on the leaving and arriving slide. endSlide() removes all of it;
   it runs on animationend/animationcancel of the arriving slide, any user input, a new step, instant moves,
   axis change, reduced motion and disconnect. Reduced motion, 'instant' and gallery (no data-glide) keep plain scrolling.
   Progress (data-progress, wide only): the current dot bar shows time to the next slide. JS writes --stf-carousel-interval
   and data-running (CSS animates / holds). Pauses keep the time left (this.remaining) and resume from it; any slide change
   or Play restarts the full interval. Mouse focus does not pause here (a click leaves focus on the button, the bar would
   stand still for good); only :focus-visible does. Under 48em or without data-progress the timer restarts in full on every sync, as before.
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
      this.interval = parseInt(this.dataset.interval, 10) || 5000;
      this.remaining = this.interval;
      this.startedAt = 0;
      this.status = this.querySelector('[data-carousel-status]');
      if (!track || this.slides.length < 2) return;

      const abort = (this.abort = new AbortController());
      const signal = (this.signal = abort.signal);
      const on = (el, type, fn, opts) => el && el.addEventListener(type, fn, { signal, ...opts });

      this.readAxis();
      const wide = (this.wide = matchMedia('(min-width: 48em)'));
      // endSlide first: while snap is off scroll-snap-type reads as none, which would give the wrong axis
      on(wide, 'change', () => {
        this.endSlide();
        this.readAxis();
        this.go(this.index, 'instant');
        if (this.f && this.hasAttribute('data-progress')) {
          // The rule depends on the mode: a button focused by mouse at narrow width must not hold the bar once wide
          const active = document.activeElement;
          this.f.focus = this.contains(active) && this.isKeyFocus(active);
          this.sync(true);
        }
      });
      this.motion = matchMedia('(prefers-reduced-motion: reduce)');
      on(this.motion, 'change', () => this.endSlide());
      ['animationend', 'animationcancel'].forEach((type) => on(this, type, this));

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
      if (this.hasAttribute('data-progress')) this.style.setProperty('--stf-carousel-interval', this.interval + 'ms');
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
      this.startedAt = 0;
      this.endSlide();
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
        this.endSlide();
        return;
      }
      if (type === 'animationend' || type === 'animationcancel') {
        // Child animations bubble up. A cancel from the previous step can arrive after a new step started and name the same
        // slide (it left in step 1, arrives in step 2): it only counts once that slide has no animation running
        const slide = this.moving && this.moving[1];
        if (event.target !== slide) return;
        if (type === 'animationend' ? event.animationName === 'carousel-slide-move' : !slide.getAnimations().length) this.endSlide();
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
        if (wasStopped) {
          f.still = f.hover = f.focus = f.sel = false;
          this.remaining = this.interval;
        }
      } else if (type === 'focusin' || type === 'focusout') {
        // Progress mode: a mouse click leaves focus on the button and would hold the bar for good, so only keyboard focus pauses
        f.focus = type === 'focusin' ? this.isKeyFocus(event.target) : this.contains(event.relatedTarget);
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

    isKeyFocus(element) {
      return !this.isProgress || element.matches(':focus-visible');
    }

    // Follow mode: land on the slide the opener's carousel shows, matched by data-media-id (video can shift indexes)
    followSource() {
      const opener = document.querySelector(`[commandfor="${CSS.escape(this.closest('dialog').id)}"]`);
      const source = opener?.parentElement.querySelector('carousel-slider');
      const id = source?.slides?.[source.index]?.dataset.mediaId;
      this.go(Math.max(this.slides.findIndex((slide) => slide.dataset.mediaId === id), 0), 'instant');
    }

    // isRestart: the slide changed (or 48em flipped), so the full interval counts again
    sync(isRestart) {
      const f = this.f;
      const shown = f.user || f.still;
      const isRunning = !(shown || f.hover || f.focus || f.off || f.hid || f.sel);
      const hasProgress = this.hasAttribute('data-progress');
      const isKeeping = this.isProgress;
      const wasRunning = this.startedAt > 0;
      this.isRunning = isRunning;
      this.toggleAttribute('data-paused', shown);
      if (hasProgress) this.toggleAttribute('data-running', isRunning);
      this.track.setAttribute('aria-live', isRunning ? 'off' : 'polite');
      if (this.pause) this.pause.setAttribute('aria-label', this.dataset[shown ? 'labelPlay' : 'labelPause']);
      // Same state again (observer, focus moving between buttons): the running timer is left alone
      if (isKeeping && !isRestart && wasRunning === isRunning) return;
      if (isRestart || !isKeeping) this.remaining = this.interval;
      else if (wasRunning) this.remaining = Math.max(0, this.remaining - (Date.now() - this.startedAt));
      clearTimeout(this.timer);
      this.startedAt = isRunning ? Date.now() : 0;
      if (isRunning) {
        this.timer = setTimeout(() => {
          // This timer is spent: sync() below must see "not running" and start a fresh full-interval one, even when go() did not sync
          this.startedAt = 0;
          this.remaining = this.interval;
          this.go(this.index + 1, '', true);
          this.sync();
        }, this.remaining);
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
      this.dots.forEach((dot, i) => dot.setAttribute('aria-current', i === index ? 'true' : 'false'));
      // Every way of changing slide restarts the count, also when paused; auto moves outside the progress mode keep the old timer flow
      // The first observer report (isAuto) is the start state: the CSS bar of dot 0 already runs since connect
      if (this.f && (isAuto ? this.isProgress && !isFirst : true)) this.sync(true);
    }

    // Progress mode: the dot bar needs the timer to keep its time left, so the sync rules differ from the plain restart flow
    get isProgress() {
      return this.hasAttribute('data-progress') && this.wide.matches;
    }

    go(index, behavior, isAuto) {
      const count = this.slides.length;
      const slide = this.slides[((index % count) + count) % count];
      const track = this.track;
      if (!slide || !track) return;
      const goal = this.slides.indexOf(slide);
      const direction = Math.sign(index - this.index);
      const from = this.index;
      const canGlide = this.hasAttribute('data-glide') && !behavior && !this.motion.matches && goal !== from;
      this.endSlide();
      behavior = behavior || (this.motion.matches ? 'instant' : 'smooth');
      // Any move to another slide needs the "wait for target" window, instant too: the observer may still report the old slide
      this.goal = goal;
      this.until = goal !== this.dotIndex ? Date.now() + 1000 : 0;
      this.show(goal, isAuto);
      // Rect delta plus current scroll works in LTR and RTL alike (Chromium reports negative offsetLeft in RTL)
      const slideBox = slide.getBoundingClientRect();
      const trackBox = track.getBoundingClientRect();
      const top = track.scrollTop + slideBox.top - trackBox.top;
      const left = track.scrollLeft + slideBox.left - trackBox.left;
      // Snap off before the jump, so the instant scrollTo is not undone by the browser
      // A hidden carousel/slide has an empty box: no animation would start and no end event come, so scroll plainly
      const isGliding = canGlide && slideBox.width > 0 && slideBox.height > 0;
      if (isGliding) this.setAttribute('data-sliding', '');
      track.scrollTo({
        [this.isVertical ? 'top' : 'left']: this.isVertical ? top : left,
        behavior: isGliding ? 'instant' : behavior,
      });
      if (isGliding) this.startMove(from, goal, direction);
    }

    // Leaving slide: (to-from)*100% -> (to-from-dir)*100%; arriving slide: dir*100% -> 0. Horizontal RTL flips the sign
    startMove(from, to, direction) {
      const translate = (steps) => {
        if (this.isVertical) return '0 ' + steps * 100 + '%';
        return (this.isRtl ? -steps : steps) * 100 + '%';
      };
      const ranges = [[this.slides[from], to - from, to - from - direction], [this.slides[to], direction, 0]];
      this.moving = ranges.map(([slide, start, end]) => {
        slide.style.setProperty('--stf-carousel-move-from', translate(start));
        slide.style.setProperty('--stf-carousel-move-to', translate(end));
        slide.setAttribute('data-slide-move', '');
        return slide;
      });
    }

    // Safe to call any number of times
    endSlide() {
      this.removeAttribute('data-sliding');
      if (!this.moving) return;
      this.moving.forEach((slide) => {
        slide.removeAttribute('data-slide-move');
        slide.style.removeProperty('--stf-carousel-move-from');
        slide.style.removeProperty('--stf-carousel-move-to');
      });
      this.moving = null;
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
