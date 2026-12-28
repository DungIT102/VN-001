/* carousel-slider: prev/next/dots/keys over a scroll-snap track, loops around.
   Axis comes from the computed scroll-snap-type (CSS decides), read on connect and when 48em flips (a carousel may change axis per viewport).
   Layout is read only inside go(); IntersectionObserver callbacks read no layout.
   Glide: data-glide on the root = every step slides exactly one frame (CSS keyframes, JS only writes state). go() sets
   data-sliding on the root (CSS turns snap off), jumps the track to the target, then puts data-slide-move plus
   --stf-carousel-move-from/-to (full translate values) on the leaving and arriving slide. endSlide() removes all of it;
   it runs on animationend/animationcancel of the arriving slide, any user input, a new step, instant moves,
   axis change, reduced motion and disconnect. Reduced motion, 'instant' and gallery (no data-glide) keep plain scrolling.
   Progress (data-progress, every viewport): the current dot bar shows time to the next slide. JS writes --stf-carousel-interval
   and data-running (CSS animates / holds). Pauses keep the time left (this.remaining) and resume from it; any slide change
   or Play restarts the full interval. Mouse focus does not pause here (a click leaves focus on the button, the bar would
   stand still for good); only :focus-visible does. Without data-progress the timer restarts in full on every sync, as before.
   Wheel: on a vertical track (CSS decides) the wheel listener is not passive and one gesture moves one slide; at the first
   and last slide the event is left alone, so the page scrolls on. CSS alone is not enough: Chromium snaps a 100px notch
   back, so the visitor is stuck and the page does not move either. See onWheel(). Other tracks keep a passive listener.
   Hooks for state code (autoplay): this.go(index, behavior), this.index, this.slides, this.signal.
   Follow: data-carousel-follow inside a <dialog> jumps on overlay:open to the slide (data-media-id) holding the clicked
   [commandfor=dialog.id] opener; an opener outside any slide: the slide shown by the carousel next to it, read via its
   public index/slides; no match = slide 0.
   Static: data-static-wide from 48em = a plain list laid out by CSS. No observer, go() and keys do nothing, the track
   is not a Tab stop and nothing is announced as a carousel or slide; below 48em it is a carousel again.
   Players and 3D models: a slide holding an iframe, a <video controls> or a <product-model> is inert while it is not the current
   one, so Tab never lands on a control out of view (the browser would scroll to it and change the slide). Leaving such a slide
   hands the focus it held to the track and pauses its player in place (the visitor presses play to go on); an open model closes
   itself once out of view (product-model.js). Background videos (no controls, slide-video.js) are left alone. */
if (!customElements.get('carousel-slider')) {
  const PLAYER = 'iframe, video[controls]';
  const MODEL = 'product-model';
  // YouTube and Vimeo: each player ignores the command of the other
  const EMBED_PAUSE_COMMANDS = ['{"event":"command","func":"pauseVideo","args":""}', '{"method":"pause"}'];
  // Wheel stepping: a pause this long ends a gesture (mouse notches, trackpad swipe and its momentum)
  const WHEEL_QUIET_MS = 200;
  // Longest a gesture that does not fade (spinning wheel, new swipe) waits before the next step
  const WHEEL_HOLD_MS = 500;
  // Smaller deltas after the hold are taken for the flat end of trackpad momentum
  const WHEEL_MIN_DELTA = 30;
  // Share of the frame (or of the window, if the frame is taller) that must be on screen before the wheel changes slides
  const WHEEL_VIEW_SHARE = 0.75;
  const WHEEL_LINE_PX = 40;
  // Keys the browser scrolls a vertical track with on its own; the arrows go through go()
  const SCROLL_KEYS = ['PageUp', 'PageDown', 'Home', 'End', ' '];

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
      this.wheelStep = null;
      this.lastWheel = { at: 0, size: 0 };
      this.status = this.querySelector('[data-carousel-status]');
      this.counter = this.querySelector('[data-carousel-counter]');
      if (!track || this.slides.length < 2) return;

      const abort = (this.abort = new AbortController());
      const signal = (this.signal = abort.signal);
      const on = (el, type, fn, opts) => el && el.addEventListener(type, fn, { signal, ...opts });

      this.readAxis();
      const wide = (this.wide = matchMedia('(min-width: 48em)'));
      // endSlide first: while snap is off scroll-snap-type reads as none, which would give the wrong axis
      on(wide, 'change', () => {
        this.endSlide();
        if (this.hasAttribute('data-static-wide')) this.applyMode();
        this.readAxis();
        this.listenWheel();
        // Same slide: show() returns early, so no sync() runs and the progress timer is not restarted or doubled
        this.go(this.usedPlayerIndex() ?? this.index, 'instant');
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
      this.applyMode();
      ['pointerdown', 'touchstart'].forEach((type) => on(track, type, this, { passive: true }));
      this.listenWheel();

      on(document, 'shopify:block:select', this);
      if (this.hasAttribute('data-carousel-follow')) {
        on(this.closest('dialog'), 'overlay:open', this);
        // Capture: runs before anything opens the dialog, so the opener is known when overlay:open arrives
        on(document, 'click', (event) => this.rememberOpener(event), { capture: true });
      }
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
      // Server attributes back, so a reconnect saves them again
      this.setStaticAttributes(false);
      this.setMediaInert(false);
      if (this.abort) this.abort.abort();
      if (this.observer) this.observer.disconnect();
      if (this.viewObserver) this.viewObserver.disconnect();
      this.abort = this.observer = this.viewObserver = null;
    }

    get isStatic() {
      return this.hasAttribute('data-static-wide') && !!this.wide && this.wide.matches;
    }

    // A blocking wheel listener only where the wheel steps slides; added again when the axis changes, as passive is fixed per listener
    listenWheel() {
      this.isWheelStepping = this.isVertical && !this.isStatic;
      this.track.removeEventListener('wheel', this);
      this.track.addEventListener('wheel', this, { passive: !this.isWheelStepping, signal: this.signal });
    }

    // One gesture, one slide. Left alone (native scroll): zoom, sideways swipes, the first and last slide
    onWheel(event) {
      const unit = [1, WHEEL_LINE_PX, window.innerHeight][event.deltaMode];
      const delta = event.deltaY * unit;
      // Not cancelable: the browser is already scrolling, a step on top of it would move twice
      if (!delta || event.ctrlKey || !event.cancelable || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      if (this.holdsWheel(delta)) {
        event.preventDefault();
        return;
      }
      const direction = Math.sign(delta);
      const goal = this.index + direction;
      if (goal < 0 || goal >= this.slides.length) {
        // Same gesture that just stepped slides: Firefox keeps it on the track until a long pause, so the page is moved by hand
        if (!this.wheelStep) return;
        event.preventDefault();
        window.scrollBy({ top: delta, behavior: 'instant' });
        return;
      }
      event.preventDefault();
      // Mostly out of view: the change would go unseen. Move the page by hand, natively the track would take the wheel
      if (!this.isMostlyInView() && this.canPageScroll(direction)) {
        window.scrollBy({ top: delta, behavior: 'instant' });
        return;
      }
      this.wheelStep = { at: performance.now(), direction };
      this.go(goal);
    }

    // True while the event still belongs to the last step: the slide is moving, or the same gesture goes on
    holdsWheel(delta) {
      const now = performance.now();
      const last = this.lastWheel;
      const size = Math.abs(delta);
      this.lastWheel = { at: now, size };
      const step = this.wheelStep;
      if (!step) return false;
      const isLong = now - step.at >= WHEEL_HOLD_MS;
      if (this.moving && !isLong) return true;
      if (Math.sign(delta) !== step.direction || now - last.at >= WHEEL_QUIET_MS) {
        this.wheelStep = null; // a new gesture
        return false;
      }
      // Momentum only fades; a delta that holds or grows is the visitor still scrolling
      return !(isLong && size >= last.size && size >= WHEEL_MIN_DELTA);
    }

    isMostlyInView() {
      const box = this.track.getBoundingClientRect();
      const visible = Math.min(box.bottom, window.innerHeight) - Math.max(box.top, 0);
      return visible >= Math.min(box.height, window.innerHeight) * WHEEL_VIEW_SHARE;
    }

    canPageScroll(direction) {
      const page = document.scrollingElement;
      return direction < 0 ? page.scrollTop > 0 : page.scrollTop + page.clientHeight < page.scrollHeight - 1;
    }

    // Also the first observe of every carousel: without data-static-wide nothing else here has an effect
    applyMode() {
      const isStatic = this.isStatic;
      this.setStaticAttributes(isStatic);
      // As a carousel the first show() decides: index 0 is a guess here and would stop a player started before this file ran
      if (isStatic) this.setMediaInert(false);
      this.observer.disconnect();
      if (isStatic) {
        if (this.status) this.status.textContent = '';
        return;
      }
      this.dotIndex = -1; // the next show() rewrites the counter and announces nothing
      this.watchSlides();
    }

    // Observing (again) always makes the observer report every slide as it is now
    watchSlides() {
      this.slides.forEach((slide) => this.observer.observe(slide));
    }

    setStaticAttributes(isStatic) {
      if (isStatic === !!this.savedAttributes) return;
      const write = ([element, name, value]) => (value === null ? element.removeAttribute(name) : element.setAttribute(name, value));
      if (!isStatic) {
        this.savedAttributes.forEach(write);
        this.savedAttributes = null;
        return;
      }
      const changes = [this, ...this.slides].map((element) => [element, 'aria-roledescription', null]);
      changes.push([this.track, 'tabindex', null]);
      this.savedAttributes = changes.map((change) => {
        const [element, name] = change;
        const saved = [element, name, element.getAttribute(name)];
        write(change);
        return saved;
      });
    }

    // Only slides with a player or a 3D model: image, link and background video slides keep their behavior
    setMediaInert(isCarousel) {
      this.slides.forEach((slide, i) => {
        // The model comes before anything its viewer puts inside it, so nothing in there is taken for a player
        const media = slide.querySelector(`${PLAYER}, ${MODEL}`);
        if (!media) return;
        const isHidden = isCarousel && i !== this.index;
        if (isHidden && !slide.hasAttribute('inert')) this.leaveMedia(slide, media);
        slide.toggleAttribute('inert', isHidden);
      });
    }

    leaveMedia(slide, media) {
      // Before inert, which would drop the focus to the body
      if (slide.contains(document.activeElement)) this.track.focus({ preventScroll: true });
      if (!media.matches(MODEL)) this.pausePlayer(media);
    }

    pausePlayer(player) {
      if (player.localName === 'video') {
        player.pause();
        return;
      }
      // '*': a lazy iframe may still be blank, and the command carries no data
      EMBED_PAUSE_COMMANDS.forEach((command) => player.contentWindow?.postMessage(command, '*'));
    }

    // In a static list any player can be in use, not only the one of this.index: a phone turned upright keeps it on screen.
    // Several can play at once: the one holding focus wins. Accepted limit: a YouTube or Vimeo iframe that lost focus is not
    // recognized as playing, since its state is not readable from here
    usedPlayerIndex() {
      if (!this.hasAttribute('data-static-wide')) return null;
      const findPlayer = (isUsed) => this.slides.findIndex((slide) => {
        const player = slide.querySelector(PLAYER);
        return !!player && isUsed(player);
      });
      const focused = findPlayer((player) => player === document.activeElement);
      const index = focused < 0 ? findPlayer((player) => player.paused === false) : focused;
      return index < 0 ? null : index;
    }

    stillMode() {
      return this.motion.matches || !!(window.Shopify && window.Shopify.designMode);
    }

    handleEvent(event) {
      const type = event.type;
      const f = this.f;
      // A stepping wheel must not end the glide or drop the observer window of the step it just made
      if (type === 'wheel' && this.isWheelStepping) {
        this.onWheel(event);
        return;
      }
      if (type === 'pointerdown' || type === 'wheel' || type === 'touchstart') {
        this.yieldToUser();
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
        // A theme block fires on the wrapper Shopify prints around the slide, a block inside a slide fires from within it
        const i = this.slides.findIndex((slide) => slide.contains(event.target) || event.target.contains(slide));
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

    // The user scrolls the track their own way: follow what they land on
    yieldToUser() {
      // Reports for other slides were dropped during the window. They may land back where they were, which crosses no
      // threshold, so ask for the real state again
      if (Date.now() < this.until && !this.isStatic) {
        this.observer.disconnect();
        this.watchSlides();
      }
      this.until = 0;
      this.endSlide();
    }

    isKeyFocus(element) {
      return !this.isProgress || element.matches(':focus-visible');
    }

    rememberOpener(event) {
      const button = event.target.closest?.('[command="show-modal"]');
      if (button && button.getAttribute('commandfor') === this.closest('dialog')?.id) this.opener = button;
    }

    // Follow mode: land on the media the opener stands for, matched by data-media-id (video can shift indexes)
    followSource() {
      const opener = this.opener || document.querySelector(`[commandfor="${CSS.escape(this.closest('dialog').id)}"]`);
      const own = opener?.closest('.carousel__slide');
      const source = own ? null : opener?.parentElement.querySelector('carousel-slider');
      const id = (own || source?.slides?.[source.index])?.dataset.mediaId;
      this.go(Math.max(this.slides.findIndex((slide) => slide.dataset.mediaId === id), 0), 'instant');
    }

    // isRestart: the slide changed, so the full interval counts again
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
      this.setMediaInert(true);
      if (this.counter) this.counter.textContent = index + 1 + '/' + this.slides.length;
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
      return this.hasAttribute('data-progress');
    }

    go(index, behavior, isAuto) {
      const count = this.slides.length;
      const slide = this.slides[((index % count) + count) % count];
      const track = this.track;
      if (!slide || !track || this.isStatic) return;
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
      if (this.isStatic) return; // nothing to step through: the keys keep their default
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      // Before the Shift check: Shift+Space scrolls too
      if (this.isVertical && SCROLL_KEYS.includes(event.key) && this.track.contains(target)) this.yieldToUser();
      if (event.shiftKey) return;
      // A video seeks with the arrows; an open 3D model keeps them to itself (product-model.js)
      if (target.closest && target.closest('input, textarea, select, video, [contenteditable]')) return;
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
