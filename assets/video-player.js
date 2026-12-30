/* video-player: <video-player data-mode="click|auto"> around a Shopify-hosted <video> and one
   button[data-video-toggle]. The server output works without this file (cover image, native
   controls); JS takes the controls away, shows the button, writes data-state (idle, loading,
   playing, paused), keeps the button name matched to it and writes the status live region.
   click: plays on a press, with the sound the <video> already has (its muted attribute, or what the
   customer set; this mode never writes it), and a press during a start that has not played yet
   cancels it; "video-player:play" (bubbles) pauses the other click players. auto: always muted,
   a loop that plays only while seen, until the customer pauses it.
   A file that cannot play leaves the button, which tries again; data-error is on the element
   while the error message is current, so CSS can show it.
   A click player also fetches the metadata ahead once it is near (whenNear); a failure of that
   fetch alone is silent, and the press loads the file again.
   Anything the customer did with the native controls before this file ran is kept.
   Loaded by a classic <script> or by import(). */
if (!customElements.get('video-player')) {
  const PLAY_EVENT = 'video-player:play';
  const SEEN_RATIO = 0.25;
  const RATIO_ROUNDING = 0.001;
  // A faster start than this is not announced: the message would only talk over the video.
  const LOADING_NOTICE_DELAY = 500;

  /* Calls run() once: after "load" and the first scroll, when the element is one screen away or nearer. Never with
     data saver. The signal takes every listener and the observer away. The same gate is in collection-tabs.js and
     shoppable-gallery.js; only shoppable-gallery.js leaves data saver to run(). */
  const whenNear = (element, signal, run) => {
    if (navigator.connection?.saveData) return;
    const gate = new AbortController();
    const options = { passive: true, signal: gate.signal };
    let observer = null;
    let margin = 0;
    let hasScrolled = false;
    const stop = () => {
      observer?.disconnect();
      gate.abort();
    };
    // In px of the screen height ("%" would follow the width), so a new height needs a new observer.
    const watch = () => {
      if (margin === innerHeight) return;
      margin = innerHeight;
      observer?.disconnect();
      observer = new IntersectionObserver((entries) => {
        if (!entries.at(-1).isIntersecting) return;
        stop();
        run();
      }, { rootMargin: `${margin}px 0px` });
      observer.observe(element);
    };
    const arm = () => {
      if (document.readyState === 'complete' && (hasScrolled || scrollY > 0)) watch();
    };
    window.addEventListener('load', arm, options);
    window.addEventListener('scroll', () => {
      hasScrolled = true;
      arm();
    }, options);
    window.addEventListener('resize', () => observer && watch(), options);
    signal.addEventListener('abort', stop, { signal: gate.signal });
    arm();
  };

  customElements.define('video-player', class VideoPlayer extends HTMLElement {
    connectedCallback() {
      this.video = this.querySelector('video');
      this.toggle = this.querySelector('[data-video-toggle]');
      this.status = this.querySelector('[data-video-status]');
      this.isAuto = this.dataset.mode === 'auto';
      if (!this.video || !this.toggle) return;
      this.abort = new AbortController();
      this.listen(window, 'pagehide', () => this.leave());
      this.listen(matchMedia('(max-width: 47.99em)'), 'change', () => {
        this.isStale = true;
      });
      // The width can have been crossed before that listener existed: a file loaded late, a moved element.
      if (this.hasOtherWidthSource()) this.isStale = true;
      // A missing file reports on the last <source>, a decoding fault on the video; neither bubbles.
      this.listen(this.video.querySelector('source:last-of-type'), 'error', () => this.fail());
      this.listen(this.video, 'error', () => this.fail());
      this.takeOverControls();
      if (this.isAuto) this.startAuto();
      else this.startClick();
      if (this.hasNoSource()) this.fail();
      if (!this.isAuto && !this.hasPreloaded) whenNear(this, this.abort.signal, () => this.preloadAhead());
    }

    preloadAhead() {
      this.hasPreloaded = true;
      // A video the customer has started is left alone: load() would lose its position.
      if (this.dataset.state !== 'idle' || this.video.played.length || this.isBroken) return;
      this.isAhead = true;
      // load() first, after a change of width: the fetch it queues already reads the new preload.
      this.reselectSource();
      this.video.preload = 'metadata';
    }

    disconnectedCallback() {
      this.abort?.abort();
      this.observer?.disconnect();
      this.abort = this.observer = null;
      this.stopNotice();
      this.video?.pause();
    }

    listen(target, type, handler) {
      target?.addEventListener(type, handler, { signal: this.abort.signal });
    }

    takeOverControls() {
      const hadFocus = document.activeElement === this.video;
      this.video.controls = false;
      // Firefox keeps a <video> without controls as a tab stop where no key does anything.
      this.video.tabIndex = -1;
      this.toggle.hidden = false;
      if (hadFocus) this.toggle.focus({ preventScroll: true });
    }

    // The name always says what the icon shows: "Pause" only in the playing state.
    render(state) {
      this.dataset.state = state;
      this.toggle.setAttribute('aria-label', this.toggle.dataset[state === 'playing' ? 'labelPause' : 'labelPlay']);
    }

    say(key) {
      if (this.status) this.status.textContent = key ? this.status.dataset[key] : '';
    }

    // The spinner is visual only: a slow start is also said in the live region.
    startNotice() {
      this.stopNotice();
      if (this.video.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) return;
      this.noticeTimer = setTimeout(() => this.say('labelLoading'), LOADING_NOTICE_DELAY);
    }

    // An error message stays until the next try.
    stopNotice() {
      clearTimeout(this.noticeTimer);
      if (!this.isBroken) this.say();
    }

    // Picks the <source> for the current width just before playing, never on resize: Chromium
    // downloads after load() even with preload="none".
    reselectSource() {
      if (!this.isStale) return;
      this.isStale = false;
      this.video.load();
    }

    // The <source> picked earlier is not the one for this width. currentSrc is empty until the browser has picked.
    hasOtherWidthSource() {
      const { currentSrc } = this.video;
      if (!currentSrc || !this.video.querySelector('source[media]')) return false;
      const own = [...this.video.querySelectorAll('source')].find((s) => !s.media || matchMedia(s.media).matches);
      return Boolean(own) && own.src !== currentSrc;
    }

    // Every <source> failed before the listeners above existed. currentSrc tells this apart from a
    // just-inserted video, which also reads NO_SOURCE until the browser has picked one.
    hasNoSource() {
      const { error, networkState, currentSrc } = this.video;
      return Boolean(error) || (networkState === HTMLMediaElement.NETWORK_NO_SOURCE && currentSrc !== '');
    }

    // Reached from the error events and from a rejected play(): the message is written once.
    fail() {
      if (this.isBroken) return;
      // Nobody asked for this file yet: say nothing, and let the press load it again.
      if (this.isAhead) {
        this.isStale = true;
        return;
      }
      this.stopNotice();
      this.isBroken = true;
      this.video.pause();
      if (this.isAuto) this.sync();
      else this.render('idle');
      this.setAttribute('data-error', '');
      this.say('labelError');
    }

    // A failed video only picks its sources again after load().
    retry() {
      this.isBroken = false;
      this.isStale = true;
      this.removeAttribute('data-error');
      this.stopNotice();
    }

    leave() {
      // Not the customer's pause: auto drops "playing" first, so onNativePause() ignores the event.
      if (this.isAuto && this.dataset.state === 'playing') this.render('idle');
      this.video.pause();
    }

    startClick() {
      const video = this.video;
      this.listen(this.toggle, 'click', () => this.pressClick());
      this.listen(video, 'play', () => {
        this.isAhead = false; // also a start from the browser's own menu
        this.dispatchEvent(new CustomEvent(PLAY_EVENT, { bubbles: true }));
      });
      this.listen(video, 'playing', () => this.onPlaying());
      this.listen(video, 'pause', () => this.onPause());
      this.listen(video, 'ended', () => this.render('idle'));
      this.listen(document, PLAY_EVENT, (event) => {
        if (event.target !== this) video.pause();
      });
      this.render(this.initialState());
    }

    initialState() {
      const { paused, ended, played } = this.video;
      if (ended || this.isBroken) return 'idle';
      if (!paused) return 'playing';
      return played.length ? 'paused' : 'idle';
    }

    pressClick() {
      const state = this.dataset.state;
      this.isAhead = false; // from here on a failure is the customer's to hear
      // Not paused: playing, or a start or resume still on its way, which this press cancels.
      if (!this.video.paused) {
        this.stopPlayback(state);
        return;
      }
      if (this.isBroken) this.retry();
      // A resume stays "paused", with its frame on screen, until the video says it is playing.
      // Only a start from the cover may change source: load() would lose a paused position.
      if (state === 'idle') {
        this.render('loading');
        this.reselectSource();
      }
      this.startNotice();
      // play() stays in the click's own call stack: after an await or a timer, a browser may refuse
      // a video that has sound, and iOS in Low Power Mode even a muted one.
      this.video.play().catch((error) => this.onRefused(error));
    }

    // A first start that is cancelled goes back to the cover; anything else keeps its frame.
    stopPlayback(state) {
      this.render(state === 'loading' ? 'idle' : 'paused');
      this.stopNotice();
      this.video.pause();
    }

    onPlaying() {
      if (this.video.paused) return;
      this.stopNotice();
      this.render('playing');
    }

    // AbortError: paused on purpose (another player, leaving the page). NotAllowedError: blocked.
    // Both leave the button, and a press tries again.
    onRefused(error) {
      if (error.name === 'NotSupportedError') {
        this.fail();
        return;
      }
      this.stopNotice();
      if (this.dataset.state === 'loading') this.render('idle');
    }

    onPause() {
      // While loading, the rejected play() decides; at the end, "ended" does.
      if (this.dataset.state === 'playing' && !this.video.ended) this.render('paused');
    }

    startAuto() {
      const video = this.video;
      this.motion = matchMedia('(prefers-reduced-motion: reduce)');
      if (this.choice === undefined) this.choice = this.earlyChoice();
      this.isSeen = null;
      // A video cloned from a <template> can ignore its muted attribute, and then may not autoplay.
      video.muted = true;
      this.listen(this.toggle, 'click', () => this.pressAuto());
      // A new motion preference replaces an earlier "play", never the customer's pause.
      this.listen(this.motion, 'change', () => this.choose(this.choice === 'pause' ? 'pause' : null));
      this.listen(document, 'visibilitychange', () => this.sync());
      this.listen(window, 'pageshow', () => this.sync());
      this.listen(video, 'playing', () => this.stopNotice());
      this.listen(video, 'pause', () => this.onNativePause());
      this.listen(video, 'play', () => this.onNativePlay());
      this.observer = new IntersectionObserver((entries) => this.see(entries.at(-1)), { threshold: [0, SEEN_RATIO] });
      this.observer.observe(this);
      this.sync();
    }

    pressAuto() {
      if (this.dataset.state === 'playing') {
        this.choose('pause');
        return;
      }
      if (this.isBroken) this.retry();
      this.choose('play');
      this.startNotice();
    }

    // sync() writes data-state before it calls pause() or play(), so an event that contradicts the
    // state was not asked for here: it is the customer (context menu, media keys).
    onNativePause() {
      if (this.video.paused && this.dataset.state === 'playing' && !document.hidden) this.choose('pause');
    }

    onNativePlay() {
      if (!this.video.paused && this.dataset.state === 'paused') this.choose('play');
    }

    earlyChoice() {
      if (!this.video.paused) return 'play';
      return this.video.played.length ? 'pause' : null;
    }

    // Starts at a quarter in view, stops only when fully out; in between nothing changes.
    see(entry) {
      if (entry.intersectionRatio >= SEEN_RATIO - RATIO_ROUNDING) this.isSeen = true;
      else if (!entry.isIntersecting || this.isSeen === null) this.isSeen = false;
      this.sync();
    }

    choose(choice) {
      this.choice = choice;
      if (choice === 'play') this.isSeen = true;
      this.sync();
    }

    isHeld() {
      return this.isBroken || this.choice === 'pause' || (this.motion.matches && this.choice !== 'play');
    }

    sync() {
      const isHeld = this.isHeld();
      const wasIdle = this.dataset.state === 'idle';
      const isWanted = !isHeld && this.isSeen === true && !document.hidden;
      // A broken file reads "idle", like a click player that failed.
      this.render(isWanted ? 'playing' : isHeld && !this.isBroken ? 'paused' : 'idle');
      if (!isWanted) this.stopNotice();
      // Until the first observation, leave a video the customer already started alone.
      if (this.isSeen === null) return;
      if (!isWanted) {
        this.video.pause();
      } else if (this.video.paused) {
        // A frame the customer froze stays; one that was out of view or never played can restart.
        if (wasIdle || !this.video.played.length) this.reselectSource();
        this.video.play().catch((error) => this.onAutoRefused(error));
      }
    }

    // Blocked (not merely interrupted): hold, so the button reads "Play" and can retry.
    onAutoRefused(error) {
      if (error.name === 'NotSupportedError') this.fail();
      else if (error.name !== 'AbortError') this.choose('pause');
    }
  });
}
