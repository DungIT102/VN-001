/* product-model: opens the Shopify 3D viewer in place of the cover image. Imported on the first press of [data-model-open]
   (main-product-loader.js); an element that connects with data-state="loading" was pressed before that and opens itself.
   data-state (none | loading | open | error) is all the styles read: the cover stays until the model has loaded and the
   viewer has dropped its own poster, because only then do the arrow keys turn the model.
   Order matters: putting <model-viewer> in the page makes Shopify load its script, so the viewer library comes first and the
   tag is cloned out of the <template> only once the element is defined. ModelViewerUI (zoom, full screen) is optional: without
   it the model still opens. The styles find the viewer by [data-model-viewer], set on what sits directly in this element.
   Closes on the close button, Escape, and when its slide leaves the carousel; the first two give focus back
   to the open button, the last hands focus it held to the track. */
const VIEWER = 'model-viewer';
const VIEWER_UI = 'model-viewer-ui';
const VIEWER_UI_VERSION = '1.0';
const LOAD_TIMEOUT = 10000; // for the viewer script, then between two progress events of the model file
const UI_GRACE = 3000; // how long an opening waits for the zoom buttons once the viewer itself is ready
const POSTER_GRACE = 1000; // how long a loaded model waits for the viewer to drop its poster, normally one frame
const SEEN_RATIO = 0.01; // a slide next to the shown one touches the track edge with ratio 0

let viewerReady = null; // one load shared by every model of the page
const failures = new Map(); // failed openings by data-media-id: an option change replaces the element, the viewer keeps the outcome

// A script that failed or hangs stays registered by loadFeatures: only without its tag does the next call request it again
const dropScript = (name) => document.querySelectorAll(`script[src*="/${name}/"]`).forEach((script) => script.remove());

const loadFeature = (name, version) =>
  new Promise((resolve, reject) => {
    window.Shopify.loadFeatures([{ name, version, onLoad: (error) => (error ? reject(error) : resolve()) }]);
  });

const failAfter = (delay) => new Promise((resolve, reject) => setTimeout(reject, delay, new Error('3D viewer timeout')));

// The script can load without defining the element (its second file blocked), so the timeout covers both steps
const loadViewer = (version) => {
  viewerReady ??= Promise.race([
    loadFeature(VIEWER, version).then(() => customElements.whenDefined(VIEWER)),
    failAfter(LOAD_TIMEOUT)
  ]).catch((error) => {
    viewerReady = null;
    dropScript(VIEWER);
    throw error;
  });
  return viewerReady;
};

// Never rejects: a viewer without zoom buttons still turns and zooms by keyboard and pointer
const loadViewerUi = () => loadFeature(VIEWER_UI, VIEWER_UI_VERSION).catch(() => dropScript(VIEWER_UI));

// The last progress event of a loaded model: the viewer drops its poster in the next frame
const isComplete = ({ target, detail }) => target.loaded && detail.totalProgress === 1;

const waitForModel = (viewer, signal) =>
  new Promise((resolve, reject) => {
    let timer = 0;
    const restartTimer = () => {
      clearTimeout(timer);
      timer = setTimeout(reject, LOAD_TIMEOUT, new Error('3D model timeout'));
    };
    viewer.addEventListener('progress', (event) => {
      restartTimer();
      // "load" is sent from a timer and can come after the poster has gone
      if (isComplete(event)) resolve();
    }, { signal });
    viewer.addEventListener('load', resolve, { signal });
    viewer.addEventListener('error', reject, { signal });
    signal.addEventListener('abort', () => clearTimeout(timer));
    restartTimer();
  });

// Never rejects: a loaded model is worth showing even when the viewer does not tell that its poster is gone
const waitForPoster = (viewer, signal) =>
  new Promise((resolve) => {
    viewer.addEventListener('poster-dismissed', resolve, { signal });
    // The frame after the delay: when the first drawing blocks the page for longer, the poster still goes first
    viewer.addEventListener('progress', (event) => {
      if (isComplete(event)) setTimeout(() => requestAnimationFrame(resolve), POSTER_GRACE);
    }, { signal });
    // Other work of the viewer that hangs keeps the total below 1 for good: "load" alone must still end the wait
    viewer.addEventListener('load', () => setTimeout(resolve, LOAD_TIMEOUT), { signal });
  });

if (!customElements.get('product-model')) {
  customElements.define('product-model', class ProductModel extends HTMLElement {
    connectedCallback() {
      this.listeners = new AbortController();
      const { signal } = this.listeners;
      this.addEventListener('click', (event) => this.onClick(event), { signal });
      this.addEventListener('keydown', (event) => this.onKey(event), { signal });
      // Pressed before this file arrived, or moved in the page while loading
      if (this.dataset.state === 'loading') this.open();
    }

    disconnectedCallback() {
      this.listeners.abort();
      this.stop();
      if (this.dataset.state === 'open') this.setState(null);
    }

    setState(state) {
      if (state) this.dataset.state = state;
      else delete this.dataset.state;
    }

    onClick(event) {
      if (event.target.closest('[data-model-open]')) this.open();
      else if (event.target.closest('[data-model-close]')) this.closeByUser();
    }

    onKey(event) {
      if (!this.run) return;
      if (event.key === 'Escape' && !document.fullscreenElement) {
        // Handled here: a dialog around the gallery must stay open
        event.preventDefault();
        event.stopPropagation();
        this.closeByUser();
      } else if (event.key.startsWith('Arrow') && this.dataset.state === 'open') {
        event.stopPropagation(); // the arrows turn the model; the carousel would change slide
        // The viewer has already used the key, inside its shadow root. With focus on the tag or a button the browser would scroll
        // the track instead. Alt, Ctrl and Cmd belong to the browser (Alt+Left = back)
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        // On a button (close, zoom) Up and Down turn nothing and the track only moves sideways: they keep scrolling the page
        const isVertical = event.key === 'ArrowUp' || event.key === 'ArrowDown';
        if (!isVertical || !event.target.closest('button')) event.preventDefault();
      }
    }

    // this.run: AbortController of the current opening, from the press until the viewer is closed or fails
    async open() {
      if (this.run) return;
      this.run = new AbortController();
      const { signal } = this.run;
      this.setState('loading');
      this.watchSlide(signal);
      try {
        const viewer = await this.prepareViewer();
        if (signal.aborted) return;
        const loaded = waitForModel(viewer, signal);
        const posterGone = waitForPoster(viewer, signal);
        this.mount(viewer);
        await loaded;
        if (signal.aborted) return;
        this.viewerBox.inert = false;
        // Before the poster goes: the viewer then hands the focus on to its inner control, the one that listens to the keys
        this.focusViewer(viewer);
        await posterGone;
        if (signal.aborted) return;
        this.setState('open');
      } catch {
        if (!signal.aborted) this.fail(); // visible: data-state="error" shows [data-model-error]
      }
    }

    async prepareViewer() {
      const viewer = document.importNode(this.querySelector('template').content.firstElementChild, true);
      viewer.setAttribute('loading', 'eager'); // the default waits for the model to be on screen, which the timeout would count
      viewer.setAttribute('seamless-poster', ''); // no fade of its own (600 ms): the cover image is what the visitor sees go
      if (failures.has(this.dataset.mediaId)) viewer.setAttribute('src', this.retryUrl(viewer.getAttribute('src')));
      const uiReady = loadViewerUi();
      await loadViewer(viewer.dataset.shopifyFeature);
      await Promise.race([uiReady, new Promise((resolve) => setTimeout(resolve, UI_GRACE))]);
      return viewer;
    }

    // The viewer keeps the outcome of every address, also a 404 or a request that hangs: a new try needs a new address
    retryUrl(src) {
      const url = new URL(src, location.href);
      url.searchParams.set('retry', failures.get(this.dataset.mediaId));
      return url.href;
    }

    // What sits directly in this element: the wrapper of ModelViewerUI, or the bare viewer without it
    get viewerBox() {
      return this.viewerUi?.container ?? this.viewer;
    }

    mount(viewer) {
      this.viewer = viewer;
      viewer.dataset.modelViewer = ''; // before it is in the page: marked later, WebKit would show it and then fade it out
      this.append(viewer);
      if (window.Shopify.ModelViewerUI) this.viewerUi = new window.Shopify.ModelViewerUI(viewer);
      if (this.viewerBox !== viewer) {
        delete viewer.dataset.modelViewer;
        this.viewerBox.dataset.modelViewer = '';
      }
      this.viewerBox.inert = true; // not visible until loaded, so no Tab stop either
    }

    // Ends the opening and takes the viewer out. Out of the page first: destroy() would put a copy of the tag in its place
    stop() {
      this.run?.abort();
      this.viewerBox?.remove();
      this.viewerUi?.destroy();
      this.run = this.viewer = this.viewerUi = null;
    }

    close() {
      this.stop();
      this.setState(null);
    }

    closeByUser() {
      this.close();
      this.focusOpenButton();
    }

    fail() {
      const hadFocus = this.contains(document.activeElement);
      this.stop();
      const { mediaId } = this.dataset;
      failures.set(mediaId, (failures.get(mediaId) ?? 0) + 1);
      this.setState('error');
      if (hadFocus) this.focusOpenButton();
    }

    focusOpenButton() {
      this.querySelector('[data-model-open]').focus({ preventScroll: true });
    }

    // The tag has no tabindex of its own and its inner control is private, so it takes one for this focus only: kept, Tab would
    // stop twice in the model. Safari does not focus a pressed button: focus is then on an ancestor or the body
    focusViewer(viewer) {
      const active = document.activeElement;
      if (active && !active.contains(this) && !this.contains(active)) return; // the visitor went elsewhere meanwhile
      viewer.tabIndex = 0;
      viewer.focus({ preventScroll: true });
      viewer.addEventListener('focusout', () => {
        // Still the active element when the window itself loses focus: removing it now would drop focus to the body
        if (document.activeElement !== viewer) viewer.removeAttribute('tabindex');
      });
      viewer.addEventListener('poster-dismissed', () => this.finishSlideChange(viewer), { once: true });
    }

    // Dropping its poster, the viewer moves the focus from its tag to its inner control, without preventScroll. That stops a
    // slide change begun while the model was loading: the carousel names the next slide, the track stays here.
    // The event comes right after that focus. Instant: a second smooth scroll would let the carousel take this slide as shown
    finishSlideChange(viewer) {
      if (document.activeElement !== viewer) return;
      // Also when this slide is the one on its way in: stopped half way, Safari snaps to the neighbour and the model closes
      const carousel = this.closest('carousel-slider');
      if (carousel?.slides?.length > 1) carousel.go(carousel.index, 'instant');
    }

    // The carousel around this model when the slide it shows, or is moving to, is another one. Its index is set as soon as a
    // move by button or key starts; a swipe sets it once the next slide is mostly in view
    get carouselElsewhere() {
      const carousel = this.closest('carousel-slider');
      const current = carousel?.slides?.[carousel.index];
      return current && !current.contains(this) ? carousel : null;
    }

    // The slide element carries data-media-id and sits in the scroller. As the observer root, the scroller makes page scrolling
    // irrelevant, and a grid that shows every slide never reports one as gone
    watchSlide(signal) {
      const track = this.parentElement.closest('[data-media-id]')?.parentElement;
      if (!track) return;
      let wasSeen; // undefined until the first report
      const observer = new IntersectionObserver((entries) => {
        const isSeen = entries[entries.length - 1].intersectionRatio >= SEEN_RATIO;
        // First report: the slide may have been left while this file was on its way, or still be on its way in
        if (!isSeen && (wasSeen ?? Boolean(this.carouselElsewhere))) {
          // Before the viewer goes, which would drop the focus to the body
          const active = document.activeElement;
          if (this.contains(active) && !active.matches('[data-model-open]')) track.focus({ preventScroll: true });
          this.close();
        }
        wasSeen = isSeen;
      }, { root: track, threshold: SEEN_RATIO });
      observer.observe(this);
      signal.addEventListener('abort', () => observer.disconnect());
    }
  });
}
