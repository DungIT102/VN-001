/* scroll-row: the arrow buttons, the mouse drag and the position dots of a horizontal list; CSS owns the scrolling,
   snapping and smoothness. An IntersectionObserver on the items (no layout read while scrolling) marks the ends
   (aria-disabled on the arrow, not disabled: focus stays; data-static on the root when both are in view) and, in a row
   with [data-row-dots], the current position (aria-current). Without dots only the first and last item are watched.
   Images ahead (RowPreload): once the page has loaded, the visitor has scrolled and the row is one screen away or
   nearer, the images of the items in view load first, then those of the next item (of the next two when more than one
   item fits). An item counts as reached as soon as any of it shows. A row hidden while it waits (another tab, a closed
   dialog) drops that wave and starts a new one once it shows again. Never with data saver.
   Public: data-preloaded on the root and the bubbling event "scroll-row:preloaded", both once a wave has finished. */
const PAGE_SHARE = 0.9; // of the visible width, so the item cut off at the edge stays in view after a step
const FULLY_SEEN = 0.99; // sub-pixel widths keep a whole item just under 1
const DRAG_THRESHOLD = 5; // px of horizontal travel; up to it the press is still a click
const REST_DELAY = 150; // ms without a scroll event: the row has stopped short of its target
const DIRECTED_TRAVEL = 50; // px of scrolling by a drag from which the row goes on to an edge that way, however wide the item
const EDGE_SLACK = 4; // px: a row dropped this little past an edge goes back to it, not a whole item further
const SHOWN_SHARE = 0.01; // of an item: any part of it in the row counts, two boxes that only touch do not
const WIDE_SHARE = 0.95; // of the row: an item this wide is the only one in view
const IMAGE_WAIT = 5000; // ms: an image that never answers holds the next ones back no longer than this

// Shared by the rows on purpose: a row built after the visitor scrolled (another tab) need not wait for a new scroll
let hasScrolledPage = false;

const isRtl = (list) => getComputedStyle(list).direction === 'rtl';

// Signed scroll distance that puts the item on the start edge of the row: the right edge in RTL, where scrollLeft is <= 0
function distanceToStart(list, item) {
  const inset = parseFloat(getComputedStyle(list).paddingInlineStart);
  const box = list.getBoundingClientRect();
  const own = item.getBoundingClientRect();
  return isRtl(list) ? own.right - box.right + inset : own.left - box.left - inset;
}

// scrollLeft of every item put on the start edge, held within what the row can scroll
function itemEdges(list) {
  const current = list.scrollLeft;
  const max = list.scrollWidth - list.clientWidth;
  const [lowest, highest] = isRtl(list) ? [-max, 0] : [0, max];
  return [...list.children]
    .map((item) => Math.min(highest, Math.max(lowest, current + distanceToStart(list, item))));
}

// Where the row can come to rest: the last items share the end of the scroll
const stopsOf = (list) => itemEdges(list)
  .filter((edge, index, edges) => !index || Math.abs(edge - edges[index - 1]) > EDGE_SLACK);

// Only an image the browser would load anyway: it has a box and is not hidden. <template> content is never reached
const isDrawn = (image) => image.getClientRects().length > 0 && getComputedStyle(image).visibility !== 'hidden';

// Resolves when the image has loaded or failed; either way the next ones may start
function settled(image, signal) {
  return new Promise((resolve) => {
    if (image.complete && image.currentSrc) return resolve();
    const done = () => {
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(done, IMAGE_WAIT);
    image.addEventListener('load', done, { once: true, signal });
    image.addEventListener('error', done, { once: true, signal });
  });
}

function loadImages(items, signal) {
  const images = [...items].flatMap((item) => [...item.querySelectorAll('img')]).filter(isDrawn);
  return Promise.all(images.map((image) => {
    if (image.loading === 'lazy') image.loading = 'eager';
    return settled(image, signal);
  }));
}

/* Asks for the images of the items just ahead before they are swiped to. CSS cannot: each browser decides for itself
   when a lazy image of a horizontal row starts. */
class RowPreload {
  constructor(row, list, signal) {
    this.row = row;
    this.list = list;
    this.signal = signal;
    this.items = [...list.children];
    this.showing = new Set();
    this.reached = -1; // the furthest item that has shown
    if (!navigator.connection?.saveData) this.whenNear(() => this.watch());
  }

  // run() once: after "load" and a scroll (of the page or of this row), when the row is one screen away or nearer
  whenNear(run) {
    const gate = new AbortController();
    const options = { passive: true, signal: gate.signal };
    let observer = null;
    const stop = () => {
      observer?.disconnect();
      gate.abort();
    };
    const arm = () => {
      // the scroll positions come last: reading one while the page is still loading forces a layout
      if (observer || document.readyState !== 'complete') return;
      if (!(hasScrolledPage || scrollY > 0 || Math.abs(this.list.scrollLeft) > EDGE_SLACK)) return;
      observer = new IntersectionObserver((entries) => {
        if (!entries.at(-1).isIntersecting) return;
        stop();
        run();
      }, { rootMargin: `${innerHeight}px 0px` });
      observer.observe(this.row);
    };
    window.addEventListener('load', arm, options);
    window.addEventListener('scroll', () => {
      hasScrolledPage = true;
      arm();
    }, options);
    this.list.addEventListener('scroll', arm, options);
    this.signal.addEventListener('abort', stop, { signal: gate.signal });
    arm();
  }

  // Against the row, not the window: a row hidden in a tab or in a closed dialog reports nothing until it is shown
  watch() {
    this.observer = new IntersectionObserver((entries) => this.see(entries), { root: this.list, threshold: [0, SHOWN_SHARE] });
    this.items.forEach((item) => this.observer.observe(item));
  }

  see(entries) {
    let furthest = this.reached;
    entries.forEach(({ target, intersectionRatio, boundingClientRect, rootBounds }) => {
      if (!intersectionRatio) return this.showing.delete(target);
      this.showing.add(target);
      furthest = Math.max(furthest, this.items.indexOf(target));
      this.ahead = boundingClientRect.width >= rootBounds.width * WIDE_SHARE ? 1 : 2;
    });
    if (furthest === this.reached) return;
    this.reached = furthest;
    this.advance();
  }

  // In view first, then the ones ahead. A further item reached meanwhile starts a wave of its own, which takes over
  async advance() {
    const { reached } = this;
    if (this.dropIfHidden()) return;
    await loadImages(this.showing, this.signal);
    if (this.isStale(reached) || this.dropIfHidden()) return;
    await loadImages(this.items.slice(0, reached + 1 + this.ahead), this.signal);
    if (this.isStale(reached) || this.dropIfHidden()) return;
    this.row.toggleAttribute('data-preloaded', true);
    this.row.dispatchEvent(new CustomEvent('scroll-row:preloaded', { bubbles: true }));
  }

  isStale(reached) {
    return this.signal.aborted || reached !== this.reached;
  }

  // A hidden row has no image that can be asked for. Forgetting how far it got makes the observer, which reports the
  // items again when the row shows, start a new wave
  dropIfHidden() {
    if (isDrawn(this.list)) return false;
    this.reached = -1;
    return true;
  }

  disconnect() {
    this.observer?.disconnect();
  }
}

/* Mouse drag (touch and pen keep the native swipe). Dropped, the row goes to the next item edge the way it was dragged,
   or to the nearest one after a short drag. data-dragging lasts from the threshold until the row has come to rest there:
   CSS turns snapping off meanwhile, and removing it earlier makes the row jump. */
class RowDrag {
  constructor(row, list, signal) {
    this.row = row;
    this.list = list;
    list.addEventListener('pointerdown', (event) => this.press(event), { signal });
    list.addEventListener('pointermove', (event) => this.move(event), { signal });
    list.addEventListener('pointerup', (event) => this.drop(event, true), { signal });
    list.addEventListener('pointercancel', (event) => this.drop(event), { signal });
    list.addEventListener('lostpointercapture', (event) => this.drop(event), { signal });
    // a link or image would otherwise start a native drag, which cancels the pointer events
    list.addEventListener('dragstart', (event) => this.start && event.preventDefault(), { signal });
    // the visitor scrolls another way while the row is coming to rest: stop steering it
    list.addEventListener('wheel', () => this.interrupt(), { signal, passive: true });
    row.addEventListener('keydown', () => this.interrupt(), { signal });
  }

  press(event) {
    const { pointerType, button, ctrlKey, metaKey, shiftKey, altKey, target } = event;
    this.start = null;
    if (pointerType !== 'mouse' || button !== 0 || ctrlKey || metaKey || shiftKey || altKey) return;
    if (this.row.hasAttribute('data-static') || target.closest('input, select, textarea')) return;
    this.start = { id: event.pointerId, x: event.clientX, left: null };
  }

  move(event) {
    const { start } = this;
    if (!start || event.pointerId !== start.id) return;
    // released where no pointerup reached the list
    if (!(event.buttons & 1)) return this.drop(event);
    const distance = event.clientX - start.x;
    if (start.left === null) {
      if (Math.abs(distance) <= DRAG_THRESHOLD) return;
      this.stopWaiting();
      start.left = this.list.scrollLeft;
      this.row.setAttribute('data-dragging', '');
      this.list.setPointerCapture(start.id);
      getSelection()?.removeAllRanges(); // text selected before the threshold
    }
    this.list.scrollLeft = start.left - distance;
  }

  drop(event, willClick = false) {
    const { start } = this;
    if (!start || event.pointerId !== start.id) return;
    this.start = null;
    if (start.left === null) return;
    // a pointerup that never arrived leaves the capture behind: the next click would land on the list
    if (this.list.hasPointerCapture(start.id)) this.list.releasePointerCapture(start.id);
    if (willClick) this.swallowClick();
    this.settle(this.list.scrollLeft - start.left);
  }

  // the click that ends a drag must not open a link or press a button; a click in a later task is a new one
  swallowClick() {
    const guard = new AbortController();
    this.list.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
    }, { capture: true, once: true, signal: guard.signal });
    setTimeout(() => guard.abort());
  }

  // travel: how far the drag scrolled the row, signed like scrollLeft, so the same holds in RTL
  restingEdge(travel) {
    const current = this.list.scrollLeft;
    const edges = itemEdges(this.list);
    const way = Math.abs(travel) < DIRECTED_TRAVEL ? 0 : Math.sign(travel); // 0 keeps every edge in the running
    const ahead = edges.filter((edge) => (edge - current) * way >= -EDGE_SLACK);
    return (ahead.length ? ahead : edges)
      .reduce((best, edge) => (Math.abs(edge - current) < Math.abs(best - current) ? edge : best));
  }

  settle(travel) {
    const left = this.restingEdge(travel);
    const hasArrived = () => Math.abs(this.list.scrollLeft - left) < 1;
    if (hasArrived()) return this.rest();
    this.waiting = new AbortController();
    const wait = () => {
      clearTimeout(this.timer);
      this.timer = setTimeout(() => this.rest(), REST_DELAY);
    };
    this.list.addEventListener('scroll', () => (hasArrived() ? this.rest() : wait()), { passive: true, signal: this.waiting.signal });
    wait();
    const isStill = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.list.scrollTo({ left, behavior: isStill ? 'instant' : 'smooth' });
  }

  stopWaiting() {
    this.waiting?.abort();
    this.waiting = null;
    clearTimeout(this.timer);
  }

  interrupt() {
    if (this.waiting && !this.start) this.rest();
  }

  // The row stops being steered. A press made while it was coming to rest keeps its own data
  rest() {
    this.stopWaiting();
    this.row.removeAttribute('data-dragging');
  }

  // Something else takes the row over: the current press is dropped too
  release() {
    this.start = null;
    this.rest();
  }
}

/* One button per stop of the row, in [data-row-dots]; none when there is a single stop. Rebuilt when the row or its items
   change size (also a row that was hidden); buttons that stay are reused, so the focus stays on them. */
class RowDots {
  constructor(list, box, drag, signal) {
    this.list = list;
    this.box = box;
    this.drag = drag;
    this.current = 0; // index of the first item in full view
    box.addEventListener('click', (event) => this.press(event.target.closest('button')), { signal });
    this.sizes = new ResizeObserver(() => this.build());
    this.sizes.observe(list);
    this.sizes.observe(list.firstElementChild);
  }

  build() {
    if (!this.list.clientWidth) return; // hidden (another tab): kept as it is until shown
    const stops = stopsOf(this.list).length;
    const count = stops > 1 ? stops : 0;
    const dots = this.box.children;
    if (dots.length === count) return;
    const hadFocus = this.box.contains(document.activeElement);
    while (dots.length > count) dots[dots.length - 1].remove();
    while (dots.length < count) this.box.append(this.createDot());
    const text = this.box.dataset.textDot;
    Array.from(dots, (dot, index) =>
      dot.setAttribute('aria-label', text.replace('[index]', index + 1).replace('[count]', count)));
    this.paint();
    if (hadFocus) this.keepFocus();
  }

  createDot() {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'scroll-row__dot';
    return dot;
  }

  // The focused dot is gone: the current one takes over, or the first item when no dot is left
  keepFocus() {
    if (this.box.contains(document.activeElement)) return;
    const target = this.box.querySelector('[aria-current]') || this.list.querySelector('a[href]:not([tabindex="-1"]), button');
    target?.focus({ preventScroll: true });
  }

  // seen: item -> in full view, as the observer of the row last reported it
  mark(seen) {
    const items = [...this.list.children];
    const index = seen.get(items.at(-1)) ? items.length - 1 : items.findIndex((item) => seen.get(item));
    if (index < 0) return; // between two stops of items nearly as wide as the view: the mark stays
    this.current = index;
    this.paint();
  }

  paint() {
    const dots = this.box.children;
    const current = Math.min(this.current, dots.length - 1);
    Array.from(dots, (dot, index) => {
      if (index === current) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
  }

  press(dot) {
    if (!dot) return;
    this.drag.release();
    const left = stopsOf(this.list)[Array.prototype.indexOf.call(this.box.children, dot)];
    // no behavior given: CSS scrolls smoothly, and jumps with reduced motion
    this.list.scrollTo({ left });
  }

  disconnect() {
    this.sizes.disconnect();
  }
}

class ScrollRow extends HTMLElement {
  connectedCallback() {
    this.list = this.querySelector('[data-row-list]');
    this.prev = this.querySelector('[data-row-prev]');
    this.next = this.querySelector('[data-row-next]');
    const first = this.list?.firstElementChild;
    if (!first || !this.prev || !this.next) return;
    const last = this.list.lastElementChild;

    this.controller = new AbortController();
    const { signal } = this.controller;
    this.drag = new RowDrag(this, this.list, signal);
    this.prev.addEventListener('click', () => this.step(this.prev, -1), { signal });
    this.next.addEventListener('click', () => this.step(this.next, 1), { signal });
    this.list.addEventListener('focusin', (event) => this.reveal(event.target), { signal });
    const box = this.querySelector('[data-row-dots]');
    this.dots = box && new RowDots(this.list, box, this.drag, signal);
    this.preload = new RowPreload(this, this.list, signal);

    const seen = new Map();
    this.observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => seen.set(entry.target, entry.intersectionRatio >= FULLY_SEEN));
      this.markEnds(seen.get(first), seen.get(last));
      this.dots?.mark(seen);
    }, { root: this.list, threshold: FULLY_SEEN });
    (this.dots ? [...this.list.children] : [first, last]).forEach((item) => this.observer.observe(item));
  }

  disconnectedCallback() {
    this.controller?.abort();
    this.observer?.disconnect();
    this.dots?.disconnect();
    this.preload?.disconnect();
    this.drag?.release();
  }

  markEnds(isAtStart, isAtEnd) {
    this.prev.setAttribute('aria-disabled', String(Boolean(isAtStart)));
    this.next.setAttribute('aria-disabled', String(Boolean(isAtEnd)));
    this.toggleAttribute('data-static', Boolean(isAtStart && isAtEnd));
  }

  step(arrow, direction) {
    if (arrow.getAttribute('aria-disabled') === 'true') return;
    this.drag.release();
    const forward = isRtl(this.list) ? -direction : direction;
    this.list.scrollBy({ left: forward * this.list.clientWidth * PAGE_SHARE });
  }

  // Keyboard focus on an item cut off at an edge: the browser can leave it there (mandatory snap pulls it back), so
  // bring its start to the start of the row. Not for a mouse press, which would move the target before the click.
  reveal(target) {
    if (!target.matches(':focus-visible')) return;
    const item = [...this.list.children].find((child) => child.contains(target));
    // Firefox lets the scroller itself take keyboard focus: no item to reveal then
    if (!item) return;
    this.drag.release();
    // Next frame: after the browser's own focus scroll
    requestAnimationFrame(() => {
      const box = this.list.getBoundingClientRect();
      const own = item.getBoundingClientRect();
      if (own.left >= box.left && own.right <= box.right) return;
      this.list.scrollBy({ left: distanceToStart(this.list, item) });
    });
  }
}

if (!customElements.get('scroll-row')) customElements.define('scroll-row', ScrollRow);
