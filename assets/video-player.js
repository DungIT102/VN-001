/* video-player: <video-player data-mode="click|auto"> around a Shopify-hosted <video>. The server
   output works without this file (cover image, native controls); JS only switches data-state
   (idle, loading, playing, paused), `hidden`, `controls`, the toggle's name, the video's tab stop
   and the text of the "loading" live region.
   click: the cover button starts the video with sound; "video-player:play" (bubbles) pauses the
   other click players. auto: muted loop that plays only while seen, with a pause button.
   Anything the customer did with the native controls before this file ran is kept. */
if (!customElements.get('video-player')) {
  const PLAY_EVENT = 'video-player:play';
  const SEEN_RATIO = 0.25;
  const RATIO_ROUNDING = 0.001;
  // A faster start than this is not announced: the message would only talk over the video.
  const LOADING_NOTICE_DELAY = 500;

  customElements.define('video-player', class VideoPlayer extends HTMLElement {
    connectedCallback() {
      this.video = this.querySelector('video');
      this.cover = this.querySelector('[data-video-cover]');
      this.toggle = this.querySelector('[data-video-toggle]');
      this.status = this.querySelector('[data-video-status]');
      this.isAuto = this.dataset.mode === 'auto';
      if (!this.video || !(this.isAuto ? this.toggle : this.cover)) return;
      this.abort = new AbortController();
      this.listen(window, 'pagehide', () => this.leave());
      this.listen(matchMedia('(max-width: 47.99em)'), 'change', () => {
        this.isStale = true;
      });
      // A missing file reports on the last <source>, a decoding fault on the video; neither bubbles.
      this.listen(this.video.querySelector('source:last-of-type'), 'error', () => this.fail());
      this.listen(this.video, 'error', () => this.fail());
      if (this.isAuto) this.startAuto();
      else this.startClick();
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

    // Picks the <source> for the current width just before playing, never on resize: Chromium
    // downloads after load() even with preload="none".
    reselectSource() {
      if (!this.isStale) return;
      this.isStale = false;
      this.video.load();
    }

    leave() {
      // Not the customer's pause: auto drops "playing" first, so onNativePause() ignores the event.
      if (this.isAuto && this.dataset.state === 'playing') this.dataset.state = 'idle';
      this.video.pause();
    }

    fail() {
      if (this.isAuto) {
        this.giveUp();
        return;
      }
      this.render('paused');
      this.video.pause();
    }

    startClick() {
      const video = this.video;
      this.listen(this.cover, 'click', () => this.start());
      this.listen(video, 'play', () => this.dispatchEvent(new CustomEvent(PLAY_EVENT, { bubbles: true })));
      this.listen(video, 'playing', () => this.render('playing'));
      this.listen(video, 'pause', () => this.onPause());
      // The cover comes back only once the customer has left full screen (webkit* is iOS).
      ['ended', 'fullscreenchange', 'webkitfullscreenchange', 'webkitendfullscreen'].forEach((type) => {
        this.listen(video, type, (event) => this.finish(event));
      });
      this.listen(document, PLAY_EVENT, (event) => {
        if (event.target !== this) video.pause();
      });
      this.render(this.initialState());
    }

    initialState() {
      const { paused, ended, played } = this.video;
      if (ended) return 'idle';
      if (!paused) return 'playing';
      return played.length || this.isFullscreen() ? 'paused' : 'idle';
    }

    // Click mode only. Focus follows whichever of the button and the video is about to disappear.
    render(state) {
      const hasCover = state === 'idle' || state === 'loading';
      const hadFocus = document.activeElement === (hasCover ? this.video : this.cover);
      this.dataset.state = state;
      this.video.controls = !hasCover;
      this.cover.hidden = !hasCover;
      if (hadFocus) (hasCover ? this.cover : this.video).focus({ preventScroll: true });
      this.stopNotice();
      if (state === 'loading') this.startNotice();
    }

    // The spinner is visual only: a slow start is also said in the live region.
    startNotice() {
      if (!this.status) return;
      this.noticeTimer = setTimeout(() => {
        this.status.textContent = this.status.dataset.labelLoading;
      }, LOADING_NOTICE_DELAY);
    }

    stopNotice() {
      clearTimeout(this.noticeTimer);
      if (this.status) this.status.textContent = '';
    }

    start() {
      if (this.dataset.state === 'idle') {
        this.render('loading');
        this.reselectSource();
        // play() stays in the click's own call stack: Safari only allows sound there.
        this.video.play().catch((error) => this.onRefused(error));
      }
      // Safari does not focus a clicked button, also on extra clicks while loading;
      // without this render() cannot tell where the customer is.
      this.cover.focus({ preventScroll: true });
    }

    onRefused(error) {
      if (this.dataset.state !== 'loading') return;
      // AbortError: paused on purpose (another player, leaving the page), so offer the button again.
      // Anything else (blocked, broken file): the native controls are the visible way out.
      this.render(error.name === 'AbortError' ? 'idle' : 'paused');
    }

    onPause() {
      // While loading, the rejected play() decides; at the end, finish() does.
      if (this.dataset.state === 'playing' && !this.video.ended) this.render('paused');
    }

    finish(event) {
      if (!this.video.ended) return;
      if (event.type !== 'webkitendfullscreen' && this.isFullscreen()) return;
      this.render('idle');
    }

    isFullscreen() {
      const element = document.fullscreenElement ?? document.webkitFullscreenElement;
      return element === this.video || Boolean(this.video.webkitDisplayingFullscreen);
    }

    startAuto() {
      const video = this.video;
      this.motion = matchMedia('(prefers-reduced-motion: reduce)');
      if (this.choice === undefined) this.choice = this.earlyChoice();
      this.isSeen = null;
      const hadFocus = document.activeElement === video;
      video.controls = false;
      // Firefox keeps a <video> without controls as a tab stop where no key does anything.
      video.tabIndex = -1;
      this.toggle.hidden = false;
      if (hadFocus) this.toggle.focus({ preventScroll: true });
      this.listen(this.toggle, 'click', () => this.choose(this.isHeld() ? 'play' : 'pause'));
      this.listen(this.motion, 'change', () => this.choose(null));
      this.listen(document, 'visibilitychange', () => this.sync());
      this.listen(window, 'pageshow', () => this.sync());
      this.listen(video, 'pause', () => this.onNativePause());
      this.listen(video, 'play', () => this.onNativePlay());
      this.observer = new IntersectionObserver((entries) => this.see(entries.at(-1)), { threshold: [0, SEEN_RATIO] });
      this.observer.observe(this);
      if (this.isBroken || this.hasNoSource()) this.giveUp();
      else this.sync();
    }

    // Every <source> failed before the listeners above existed. currentSrc tells this apart from a
    // just-inserted video, which also reads NO_SOURCE until the browser has picked one.
    hasNoSource() {
      const { error, networkState, currentSrc } = this.video;
      return Boolean(error) || (networkState === HTMLMediaElement.NETWORK_NO_SOURCE && currentSrc !== '');
    }

    // A file that cannot play: no button (the cover stays), and focus moves to the video, not <body>.
    giveUp() {
      this.isBroken = true;
      const hadFocus = document.activeElement === this.toggle;
      this.sync();
      if (hadFocus) this.video.focus({ preventScroll: true });
      this.toggle.hidden = true;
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
      this.dataset.state = isHeld ? 'paused' : isWanted ? 'playing' : 'idle';
      this.toggle.setAttribute('aria-label', this.toggle.dataset[isHeld ? 'labelPlay' : 'labelPause']);
      // Until the first observation, leave a video the customer already started alone.
      if (this.isSeen === null) return;
      if (!isWanted) {
        this.video.pause();
      } else if (this.video.paused) {
        // A frame the customer froze stays; one that was out of view or never played can restart.
        if (wasIdle || !this.video.played.length) this.reselectSource();
        // Refused (not merely interrupted): hold, so the button reads "Play" and can retry.
        this.video.play().catch((error) => {
          if (error.name !== 'AbortError') this.choose('pause');
        });
      }
    }
  });
}
