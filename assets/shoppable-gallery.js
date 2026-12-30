/* shoppable-gallery: what a look grid needs on load. Without it every look is a plain link to its first product.
   The links become buttons of the look window (look-view.js, imported on the first press); a mouse over a look plays its
   video, marked with data-playing on [data-look] for the stylesheet. A pressed link carries aria-busy until the window
   has its files.
   Ahead of a press, once the section is near (whenNear): the window's files, and for the most exposed look the first
   photos of its set and, when it has one, its video (a detached element that look-view.js takes over, takeMedia). A
   mouse over a look asks for its photos too. Data saver leaves only look-view.js, video-player.js and what a press asks
   for; reduced motion leaves no video. */
const TAG = 'shoppable-gallery';
const WIDE_QUERY = '(min-width: 48em)'; // as for the video <source> in the template
const AHEAD_PRELOAD = 'metadata';
const EXPOSURE_STEPS = Array.from({ length: 21 }, (_, step) => step / 20);
const AHEAD_SWITCH_MS = 200; // after the last change of what shows: several in a row ask once
const failedImports = new Map(); // src -> how often its import failed, for every section of the page

const savesData = () => navigator.connection?.saveData === true;

/* A browser may keep a failed import: another query makes the next try a new request (as main-product-loader.js). A call
   that fails tries once more at once, for a press that shares an import asked ahead which then fails. */
const importAsset = (src, isSecondTry) => {
  const url = new URL(src, location.href);
  const failures = failedImports.get(src) || 0;
  if (failures) url.searchParams.set('retry', failures);
  return import(url).catch((error) => {
    failedImports.set(src, failures + 1);
    if (isSecondTry) throw error;
    return importAsset(src, true);
  });
};

/* Calls run() once: after "load" and the first scroll, when the element is one screen away or nearer. The signal takes
   every listener and the observer away. The same gate is in video-player.js and collection-tabs.js; here data saver is
   left to run(), which still loads two files with it. */
const whenNear = (element, signal, run) => {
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

// a <video> that failed before video-player.js could listen (the test is the one of that file)
const isBroken = ({ error, networkState, currentSrc }) =>
  Boolean(error) || (networkState === HTMLMediaElement.NETWORK_NO_SOURCE && currentSrc !== '');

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
      this.listen(this, 'close', () => this.prepareAfterClose(), true); // of the look window
      this.listen(this.motion, 'change', () => {
        this.stopPreviews();
        this.redoVideo();
      });
      this.prepareAhead();
    }

    prepareAhead() {
      this.wide = matchMedia(WIDE_QUERY);
      this.exposure = new Map();
      this.readied = new WeakSet(); // looks whose video was made ready at least once
      this.copied = new WeakSet(); // looks whose first photos were asked for
      this.listen(this.wide, 'change', () => this.redoVideo()); // the other <source>
      this.listen(document, 'visibilitychange', () => this.redoVideo());
      this.listen(window, 'pagehide', () => this.dropVideo());
      this.listen(window, 'pageshow', () => this.prepare());
      if (!this.querySelector('[data-look-template]')) return;
      whenNear(this, this.abort.signal, () => {
        this.loadFiles();
        this.watchExposure();
      });
    }

    disconnectedCallback() {
      this.abort.abort();
      this.exposureObserver?.disconnect();
      this.exposureObserver = null;
      this.dropVideo();
      this.stopPreviews();
      this.view?.destroy();
      this.view = null;
      // back to the server markup; the "pause" listener is gone with the signal
      this.querySelectorAll('[data-look]').forEach((look) => look.removeAttribute('data-playing'));
      this.querySelectorAll('[data-look-open]').forEach((link) => {
        link.removeAttribute('role');
        link.removeAttribute('aria-haspopup');
        link.removeAttribute('aria-busy');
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
      if (link.hasAttribute('aria-busy')) return; // pressed again while the files are on their way
      const { signal } = this.abort;
      link.setAttribute('aria-busy', 'true');
      this.stopPreviews();
      // the window opens with its files run, so no press in it is lost; each of them failing has its own way out: the
      // form posts to the cart, the thumbnails are links
      Promise.all([importAsset(this.dataset.lookViewSrc), Promise.allSettled(this.windowFiles())])
        .then(([{ createLookView }]) => {
          if (signal.aborted) return;
          this.view ||= createLookView(this);
          this.view.open(link, detail);
        })
        .catch(() => location.assign(link.href)) // the link still leads to the product
        .finally(() => link.removeAttribute('aria-busy'));
    }

    // what the set in the window runs on; product-card.js may be on the page already, as a plain script of a section
    windowFiles() {
      const { productCardSrc, productSetSrc, outfitSetSrc, productTabsSrc } = this.dataset;
      const sources = [!window.productCardQuickAdd && productCardSrc, productSetSrc, outfitSetSrc, productTabsSrc];
      return sources.filter(Boolean).map((src) => importAsset(src));
    }

    // for look-view.js: one record of failed imports for the files asked ahead and at the press
    importAsset(src) {
      return importAsset(src);
    }

    // the looks of the window, in page order: look-card prints a template for every look it prints
    templateLooks() {
      return Array.from(this.querySelectorAll('[data-look]')).filter((look) => look.querySelector('[data-look-template]'));
    }

    videoLooks() {
      return this.templateLooks().filter((look) => look.querySelector('[data-look-template]').content.querySelector('video'));
    }

    loadFiles() {
      const { lookViewSrc, videoPlayerSrc } = this.dataset;
      const sources = [lookViewSrc];
      if (!customElements.get('video-player') && this.videoLooks().length) sources.push(videoPlayerSrc);
      const requests = sources.map((src) => importAsset(src)).concat(savesData() ? [] : this.windowFiles());
      // safe to ignore: the press imports the file again and handles its failure
      requests.forEach((request) => request.catch(() => {}));
    }

    // No margin: whenNear has decided when; which look is decided by what shows in the window itself
    watchExposure() {
      this.exposureObserver = new IntersectionObserver((entries) => {
        // in whole percents: two looks in full sight are equal
        entries.forEach((entry) => this.exposure.set(entry.target, entry.isIntersecting ? Math.round(entry.intersectionRatio * 100) : 0));
        clearTimeout(this.switchTimer);
        this.switchTimer = setTimeout(() => this.prepare(), AHEAD_SWITCH_MS);
      }, { threshold: EXPOSURE_STEPS });
      this.templateLooks().forEach((look) => this.exposureObserver.observe(look));
    }

    // the one showing most; the first in the page among equals, also while none shows yet
    mostExposed(looks) {
      const shown = (look) => this.exposure.get(look) || 0;
      return looks.reduce((best, look) => (shown(look) > shown(best) ? look : best), looks[0]);
    }

    prepare() {
      // nothing before the first observation: the section is not near yet
      if (!this.exposure.size || document.hidden || this.querySelector('dialog[open]')) return;
      this.prepareImages(this.mostExposed(this.templateLooks()));
      this.prepareVideo();
    }

    // the photos the window shows first; copies with the same srcset and sizes, so that it picks the same files
    prepareImages(look) {
      const template = look?.querySelector('[data-look-template]');
      if (!template || savesData() || this.copied.has(look)) return;
      this.copied.add(look);
      template.content.querySelectorAll('[data-set-item]:first-child img, [data-outfit-tabs] img').forEach((image) => {
        const copy = new Image();
        copy.sizes = image.getAttribute('sizes');
        copy.srcset = image.getAttribute('srcset');
        copy.src = image.getAttribute('src');
      });
    }

    prepareVideo() {
      // nothing before the first observation: the section is not near yet
      if (!this.exposure.size || document.hidden || this.motion.matches || savesData() || this.querySelector('dialog[open]')) return;
      const look = this.mostExposed(this.videoLooks());
      // one that does not show replaces nothing
      if (!look || look === this.preparedLook || (this.preparedLook && !this.exposure.get(look))) return;
      this.dropVideo();
      this.prepared = this.buildMedia(look);
      this.preparedLook = look;
      this.readied.add(look);
    }

    // the only way the media of a look leaves its <template>, where nothing is requested
    buildMedia(look) {
      const source = look.querySelector('[data-look-template]').content.querySelector('[data-look-media]');
      // cloneNode, not importNode: WebKit can leave imported elements (<video-player>) never upgraded by a later define
      const media = document.adoptNode(source.cloneNode(true));
      const video = media.querySelector('video');
      if (video) {
        // with data saver or reduced motion preload stays as printed, a browser may still fetch after load()
        if (!savesData() && !this.motion.matches) video.preload = AHEAD_PRELOAD;
        // its source was picked in the inert document of the template: an old WebKit may not play without a new pick
        // here (not confirmed on a device)
        video.load();
      }
      return media;
    }

    // the window may have kept the look now showing from being made ready
    prepareAfterClose() {
      this.prepareImages(this.mostExposed(this.templateLooks()));
      if (!this.readied.has(this.mostExposed(this.videoLooks()))) this.prepareVideo();
    }

    // without its sources the element stops downloading
    dropVideo() {
      clearTimeout(this.switchTimer);
      const video = this.prepared?.querySelector('video');
      if (video) {
        video.querySelectorAll('source').forEach((source) => source.remove());
        video.load();
      }
      this.prepared = this.preparedLook = null;
    }

    redoVideo() {
      this.dropVideo();
      // what was made ready is gone: with the window open, its closing has to make it again
      this.readied = new WeakSet();
      this.prepare();
    }

    // for look-view.js: the media of this look, the one made ready ahead (once) when it works, else built now
    takeMedia(look) {
      const ready = this.prepared;
      if (ready && look === this.preparedLook && !isBroken(ready.querySelector('video'))) {
        this.prepared = null; // preparedLook stays: the same file is not asked for again
        return ready;
      }
      this.dropVideo();
      return this.buildMedia(look);
    }

    onHover(event, isEntering) {
      if (event.pointerType !== 'mouse') return; // a tap opens the look, it is not a hover
      const look = event.target.closest('[data-look]');
      if (!look || look.contains(event.relatedTarget)) return;
      if (isEntering) this.prepareImages(look);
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
