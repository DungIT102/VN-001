/* carousel-slider: prev/next/dots/keys over a scroll-snap track, loops around.
   Axis comes from the computed scroll-snap-type (CSS decides), read on connect and when 48em flips (a carousel may change axis per viewport).
   Layout is read on a step, wheel, touch move, key press and when the autoplay timer fires; IntersectionObserver callbacks
   read none. Autoplay stops, shown like the Pause button, once the visitor scrolls a slide taller than the frame by hand
   (touch, wheel, keys), until the slide changes or Play is pressed.
   Current slide: SHOWN_SHARE of the slide, or of the frame, in view (a slide may be taller than the frame), see SHOWN_STEPS.
   Glide: data-glide on the root = every step slides exactly one frame (CSS keyframes, JS only writes state). go() sets
   data-sliding on the root (CSS turns snap off), jumps the track to the target, then puts data-slide-move plus
   --stf-carousel-move-from/-to (full translate values) on the leaving and arriving slide. A vertical track moves both by the
   same px distance, edge to edge, as a slide may be taller than the frame. endSlide() removes all of it;
   it runs on animationend/animationcancel of the arriving slide, any user input, a new step, instant moves,
   axis change, reduced motion and disconnect. Reduced motion, 'instant' and gallery (no data-glide) keep plain scrolling.
   Progress (data-progress, every viewport): the current dot bar shows time to the next slide. JS writes --stf-carousel-interval
   and data-running (CSS animates / holds). Pauses keep the time left (this.remaining) and resume from it; any slide change
   or Play restarts the full interval. Mouse focus does not pause here (a click leaves focus on the button, the bar would
   stand still for good); only :focus-visible does. Without data-progress the timer restarts in full on every sync, as before.
   Wheel: on a vertical track (CSS decides) the wheel listener is not passive and one gesture moves one slide; at the first
   and last slide the event is left alone (once that slide is read, see below), so the page scrolls on. CSS alone is not enough:
   Chromium snaps a 100px notch back, so the visitor is stuck and the page does not move either. See onWheel(). Other tracks
   keep a passive listener.
   Reading (vertical track): a slide that cannot be seen at once (taller than the frame, or the frame taller than the window,
   see isReadInParts()) is scrolled through by the wheel and the arrow keys on the track before they change slides, see
   scrollThroughSlide(); a step back lands on its end. What the sticky header covers (the root's scroll-padding-top) does not
   count as seen. Autoplay is held only for a slide taller than the frame. On the track, PageUp/PageDown/Space at its
   first/last position scroll the page. Keys on the dots and buttons only step.
   Hooks for state code (autoplay): this.go(index, behavior), this.index, this.slides, this.signal.
   Follow: data-carousel-follow inside a <dialog> jumps on overlay:open to the slide (data-media-id) holding the clicked
   [commandfor=dialog.id] opener; an opener outside any slide: the slide shown by the carousel next to it, read via its
   public index/slides; no match = slide 0.
   Static: data-static-wide from 48em = a plain list laid out by CSS. No observer, go() and keys do nothing, the track
   is not a Tab stop and nothing is announced as a carousel or slide; below 48em it is a carousel again.
   Players and 3D models: a slide holding an iframe, a <video controls> or a <product-model> is inert while it is not the current
   one, so Tab never lands on a control out of view (the browser would scroll to it and change the slide). Leaving such a slide
   hands the focus it held to the track and pauses its player in place (the visitor presses play to go on); an open model closes
   itself once out of view (product-model.js). Background videos (no controls, slide-video.js) are left alone.
   Images ahead: data-preload-ahead on the root, see SlidePreload. */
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
  // One arrow press inside a slide taller than the frame, as far as the browser scrolls for it
  const ARROW_PX = 40;
  // Share of the window one PageUp/PageDown/Space moves the page
  const PAGE_KEY_SHARE = 0.875;
  // A slide is shown once this share of it, or of the frame, is in view
  const SHOWN_SHARE = 0.6;
  // The observer reports a slide each time its own visible share crosses one of these. A slide k frames high never shows more
  // than 1/k of itself and fills SHOWN_SHARE of the frame at SHOWN_SHARE/k: the three steps leave no gap up to k = 4.5
  const SHOWN_STEPS = [0.22, 0.36, SHOWN_SHARE];
  // Keys the browser scrolls a vertical track with on its own; the arrows go through go()
  const SCROLL_KEYS = ['PageUp', 'PageDown', 'Home', 'End', ' '];
  // Slides whose images are asked for, counted from the one shown: itself, the two after it, the one before
  const PRELOAD_OFFSETS = [0, 1, 2, -1];
  // ms: an image that never answers holds the next ones back no longer than this
  const IMAGE_WAIT = 5000;

  // Resolves once the image is loaded and decoded (an old phone shows no blank frame then), has failed or took too long
  const loadImage = (image) => {
    if (image.loading === 'lazy') image.loading = 'eager';
    let timer;
    const late = new Promise((resolve) => {
      timer = setTimeout(resolve, IMAGE_WAIT);
    });
    // a broken image keeps its alt text on screen; the ones after it are still asked for
    return Promise.race([image.decode().catch(() => {}), late]).finally(() => clearTimeout(timer));
  };

  /* Asks for the images of the slides around the current one before they are swiped to: after "load", while the carousel
     is one screen away or nearer (never in a closed dialog), one slide after another; a new slide shown starts a new wave,
     which takes over. Only <img>: no video or model file. Not for a static list, and never with data saver. */
  class SlidePreload {
    constructor(carousel, signal) {
      this.carousel = carousel;
      this.signal = signal;
      this.wave = 0;
      this.isNear = false;
      this.hasMoved = false; // until it has, the slide before the first one is the far end of the loop: left out
      if (document.readyState === 'complete') this.watch();
      else window.addEventListener('load', () => this.watch(), { once: true, signal });
    }

    watch() {
      this.observer = new IntersectionObserver((entries) => {
        this.isNear = entries[entries.length - 1].isIntersecting;
        this.ask();
      }, { rootMargin: `${window.innerHeight}px 0px` });
      this.observer.observe(this.carousel);
    }

    // No layout read in here: it runs while the track scrolls
    async ask() {
      const wave = ++this.wave;
      const { slides, index, isStatic } = this.carousel;
      if (!this.isNear || isStatic) return;
      this.hasMoved = this.hasMoved || index > 0;
      for (const offset of PRELOAD_OFFSETS) {
        if (offset < 0 && !this.hasMoved) continue;
        const slide = slides[(index + offset + slides.length) % slides.length];
        // Not the fallback <img> inside a <video>: the browser never shows it, so it is not to be fetched
        const images = [...slide.querySelectorAll('img')].filter((image) => !image.closest('video'));
        await Promise.all(images.map(loadImage));
        if (wave !== this.wave || this.signal.aborted) return;
      }
    }

    disconnect() {
      this.observer?.disconnect();
    }
  }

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
      this.isByHand = false; // the track was scrolled by hand since the last step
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
        // Nothing of a slide read on the old layout is left to wait for
        if (this.f?.read) {
          this.f.read = false;
          this.sync();
        }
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
          const { intersectionRatio: share, intersectionRect: seen, rootBounds: frame } = entry;
          const area = seen.width * seen.height;
          // The frame test is for a slide taller than the frame; area > 0: a hidden carousel has an empty frame
          if (share < SHOWN_SHARE && !(area > 0 && area >= SHOWN_SHARE * frame.width * frame.height)) continue;
          const i = this.slides.indexOf(entry.target);
          // While go() scrolls, slides passed on the way (or stale entries from before it) are not "shown": only the target counts until the window ends
          if (Date.now() < this.until && i !== this.goal) continue;
          this.show(i, true);
        }
      }, { root: track, threshold: SHOWN_STEPS });
      if (this.hasAttribute('data-preload-ahead') && !navigator.connection?.saveData) this.preload = new SlidePreload(this, signal);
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
      // off (outside viewport), hid (tab hidden), sel (selected in editor), read (tall slide scrolled by hand). Any flag set = paused.
      this.f = { read: false, user: false, still: this.stillMode(), hover: false, focus: false, off: false, hid: document.hidden, sel: false };
      if (this.hasAttribute('data-progress')) this.style.setProperty('--stf-carousel-interval', this.interval + 'ms');
      this.pause = this.querySelector('.carousel__pause');
      on(this.pause, 'click', this);
      on(track, 'touchmove', this, { passive: true });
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
      this.preload?.disconnect();
      this.abort = this.observer = this.viewObserver = this.preload = null;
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
      const isPastEnd = goal < 0 || goal >= this.slides.length;
      // Mostly out of view: a change would go unseen. Move the page by hand, natively the track would take the wheel
      if ((!isPastEnd || this.isReadInParts()) && !this.isMostlyInView() && this.canPageScroll(direction)) {
        this.scrollPageByHand(event, delta);
        return;
      }
      const left = this.scrollThroughSlide(direction, Math.abs(delta));
      if (left !== null) {
        event.preventDefault();
        // The edge is reached: the rest of this gesture is held, so it cannot run on into the slides after this one
        this.wheelStep = left > 1 ? null : { at: performance.now(), direction, isRead: true };
        return;
      }
      if (isPastEnd) {
        // Same gesture that just stepped slides: Firefox keeps it on the track until a long pause, so the page is moved by hand
        if (this.wheelStep) this.scrollPageByHand(event, delta);
        return;
      }
      event.preventDefault();
      this.wheelStep = { at: performance.now(), direction };
      this.stepThrough(goal, direction);
    }

    // Instead of the default action of the event
    scrollPageByHand(event, top) {
      event.preventDefault();
      window.scrollBy({ top, behavior: 'instant' });
    }

    // A step of the wheel or of the arrows on the track: backwards it lands on the end of a slide, to be read upwards
    stepThrough(goal, direction) {
      const wasInParts = this.isReadInParts();
      this.go(goal, '', false, direction < 0);
      const isInParts = this.isReadInParts();
      // Between two slides seen at once the page stays where it is
      if (!wasInParts && !isInParts) return;
      // A frame that does not fit under the header: show the top of the new slide, or its end when it is read upwards
      const inset = this.topInset();
      const frame = this.track.getBoundingClientRect();
      if (frame.height <= window.innerHeight - inset) return;
      const isFromEnd = direction < 0 && isInParts;
      const off = isFromEnd ? Math.max(frame.bottom - window.innerHeight, 0) : Math.min(frame.top - inset, 0);
      if (off) window.scrollBy({ top: off, behavior: 'instant' });
    }

    // What the sticky header takes off the top of the window while it shows: it sets scroll-padding-top on the root
    topInset() {
      return parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    }

    isTallSlide() {
      return this.slides[this.index].getBoundingClientRect().height > this.track.clientHeight + 1;
    }

    // The slide cannot be seen at once. The window is taken whole: less the header, a 100svh frame would be read in parts
    isReadInParts() {
      return this.isTallSlide() || this.track.clientHeight > window.innerHeight + 1;
    }

    // Scrolls on through such a slide: the track first, then the page while the frame edge is off screen or under the
    // header. Returns the px still unread after this move, or null when there was nothing left to read that way
    scrollThroughSlide(direction, distance) {
      this.endSlide(); // a slide in mid glide would be measured where it is not
      if (!this.isReadInParts()) return null;
      const slide = this.slides[this.index].getBoundingClientRect();
      const frame = this.track.getBoundingClientRect();
      const inTrack = Math.max(0, direction > 0 ? slide.bottom - frame.bottom : frame.top - slide.top);
      const inset = this.topInset();
      const offScreen = Math.max(0, direction > 0 ? frame.bottom - window.innerHeight : inset - frame.top);
      const isInTrack = inTrack > 1;
      if (!isInTrack && !(offScreen > 1 && this.canPageScroll(direction))) return null;
      // Never more than what is on screen at once, so no line is jumped over
      const seen = Math.min(frame.bottom, window.innerHeight) - Math.max(frame.top, inset);
      const move = Math.min(distance, seen > 0 ? seen : distance, isInTrack ? inTrack : offScreen);
      this.holdWhileReading();
      (isInTrack ? this.track : window).scrollBy({ top: direction * move, behavior: 'instant' });
      return inTrack + offScreen - move;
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
      // After reading to an edge only a growing delta (a new swipe) counts: a wheel that keeps spinning waits there
      const isPushed = step.isRead ? size > last.size : size >= last.size;
      return !(isLong && isPushed && size >= WHEEL_MIN_DELTA);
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
      if (type === 'touchmove') {
        this.holdWhileReading();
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
        const wasStopped = f.user || f.still || f.read;
        f.user = !wasStopped;
        if (wasStopped) {
          this.isByHand = false;
          f.read = f.still = f.hover = f.focus = f.sel = false;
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

    // The visitor scrolls the track: a slide taller than the frame is being read, autoplay waits for another slide or Play
    holdWhileReading() {
      this.isByHand = true;
      if (!this.f || this.f.read || !this.isVertical || !this.isTallSlide()) return;
      this.f.read = true;
      this.sync();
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
      const shown = f.user || f.still || f.read;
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
          // Scrolled by hand: the momentum may have ended on a tall slide after the last input
          if (this.isByHand) this.holdWhileReading();
          if (f.read) return;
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
      this.preload?.ask();
      if (this.counter) this.counter.textContent = index + 1 + '/' + this.slides.length;
      // Say the slide only for user moves or while stopped; never while autoplay runs (WCAG 2.2.2)
      const text = this.status && this.dataset.labelSlide.replace('[i]', index + 1);
      if (text && !isFirst && (!isAuto || !this.isRunning) && this.status.textContent !== text) this.status.textContent = text;
      this.dots.forEach((dot, i) => dot.setAttribute('aria-current', i === index ? 'true' : 'false'));
      // Every way of changing slide restarts the count, also when paused; auto moves outside the progress mode keep the old timer flow
      // The first observer report (isAuto) is the start state: the CSS bar of dot 0 already runs since connect
      if (!this.f) return;
      const wasReading = this.f.read;
      this.f.read = false; // the slide being read is gone
      if (wasReading || (isAuto ? this.isProgress && !isFirst : true)) this.sync(true);
    }

    // Progress mode: the dot bar needs the timer to keep its time left, so the sync rules differ from the plain restart flow
    get isProgress() {
      return this.hasAttribute('data-progress');
    }

    // isAtEnd: on a vertical track, land on the end of a slide taller than the frame instead of its start
    go(index, behavior, isAuto, isAtEnd) {
      const count = this.slides.length;
      const slide = this.slides[((index % count) + count) % count];
      const track = this.track;
      if (!slide || !track || this.isStatic) return;
      const goal = this.slides.indexOf(slide);
      const direction = Math.sign(index - this.index);
      const from = this.index;
      if (goal !== from) this.isByHand = false;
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
      const past = isAtEnd ? Math.max(0, slideBox.height - trackBox.height) : 0;
      const top = track.scrollTop + slideBox.top - trackBox.top + past;
      const left = track.scrollLeft + slideBox.left - trackBox.left;
      // Snap off before the jump, so the instant scrollTo is not undone by the browser
      // A hidden carousel/slide has an empty box: no animation would start and no end event come, so scroll plainly
      const isGliding = canGlide && slideBox.width > 0 && slideBox.height > 0;
      if (isGliding) this.setAttribute('data-sliding', '');
      const leftBox = isGliding && this.isVertical ? this.slides[from].getBoundingClientRect() : null;
      track.scrollTo({
        [this.isVertical ? 'top' : 'left']: this.isVertical ? top : left,
        behavior: isGliding ? 'instant' : behavior,
      });
      if (isGliding) this.startMove(from, goal, direction, leftBox);
    }

    // Horizontal, in slide widths. Leaving: (to-from) -> (to-from-dir); arriving: dir -> 0. RTL flips the sign.
    // Vertical (leftBox = the leaving slide before the jump), in px, as slide heights differ: see verticalRanges()
    startMove(from, to, direction, leftBox) {
      const translate = (steps) => {
        if (this.isVertical) return '0 ' + steps + 'px';
        return (this.isRtl ? -steps : steps) * 100 + '%';
      };
      const ranges = this.isVertical
        ? this.verticalRanges(from, to, direction, leftBox)
        : [[this.slides[from], to - from, to - from - direction], [this.slides[to], direction, 0]];
      this.moving = ranges.map(([slide, start, end]) => {
        slide.style.setProperty('--stf-carousel-move-from', translate(start));
        slide.style.setProperty('--stf-carousel-move-to', translate(end));
        slide.setAttribute('data-slide-move', '');
        return slide;
      });
    }

    // Both slides travel the same distance, the arriving one touching the leaving one: no gap, no overlap at any frame
    verticalRanges(from, to, direction, leftBox) {
      const leaving = this.slides[from];
      const arriving = this.slides[to];
      const rest = arriving.getBoundingClientRect();
      const distance = direction > 0 ? leftBox.bottom - rest.top : rest.bottom - leftBox.top;
      const offset = leftBox.top - leaving.getBoundingClientRect().top;
      return [[leaving, offset, offset - direction * distance], [arriving, direction * distance, 0]];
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
      if (this.isVertical && SCROLL_KEYS.includes(event.key) && this.track.contains(target)) {
        this.yieldToUser();
        if (target === this.track) this.scrollPagePastEnd(event);
        // Not prevented: the track scrolls. Space on a button only presses it
        if (!event.defaultPrevented && !(event.key === ' ' && target.closest('button'))) this.holdWhileReading();
      }
      if (event.shiftKey) return;
      // A video seeks with the arrows; an open 3D model keeps them to itself (product-model.js)
      if (target.closest && target.closest('input, textarea, select, video, [contenteditable]')) return;
      const keys = this.isVertical ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight'];
      let step = keys.indexOf(event.key);
      if (step < 0) return;
      step = step ? 1 : -1;
      if (this.isRtl && !this.isVertical) step = -step;
      event.preventDefault();
      if (!this.isVertical || !this.track.contains(target)) this.go(this.index + step);
      else if (this.scrollThroughSlide(step, ARROW_PX) === null) this.stepThrough(this.index + step, step);
    }

    // The browser keeps these keys on a focused scroll container even at its first or last position
    scrollPagePastEnd(event) {
      const { key, shiftKey } = event;
      const isBack = key === 'PageUp' || (key === ' ' && shiftKey);
      if (!isBack && key !== 'PageDown' && key !== ' ') return; // Home and End stay with the track
      const track = this.track;
      const isAtEnd = isBack ? track.scrollTop <= 1 : track.scrollTop + track.clientHeight >= track.scrollHeight - 1;
      if (!isAtEnd) return;
      event.preventDefault();
      window.scrollBy({ top: (isBack ? -1 : 1) * window.innerHeight * PAGE_KEY_SHARE, behavior: 'instant' });
    }
  });
}
