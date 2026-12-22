/* scroll-row: the arrow buttons of a horizontal list; CSS owns the scrolling, snapping and smoothness.
   An IntersectionObserver on the first and last item (no layout read while scrolling) marks the ends: aria-disabled on the
   arrow (not disabled: focus stays), data-static on the root when both are in view. */
const PAGE_SHARE = 0.9; // of the visible width, so the item cut off at the edge stays in view after a step
const FULLY_SEEN = 0.99; // sub-pixel widths keep a whole item just under 1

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
    this.prev.addEventListener('click', () => this.step(this.prev, -1), { signal });
    this.next.addEventListener('click', () => this.step(this.next, 1), { signal });
    this.list.addEventListener('focusin', (event) => this.reveal(event.target), { signal });

    const seen = new Map();
    this.observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => seen.set(entry.target, entry.intersectionRatio >= FULLY_SEEN));
      this.markEnds(seen.get(first), seen.get(last));
    }, { root: this.list, threshold: FULLY_SEEN });
    this.observer.observe(first);
    this.observer.observe(last);
  }

  disconnectedCallback() {
    this.controller?.abort();
    this.observer?.disconnect();
  }

  markEnds(isAtStart, isAtEnd) {
    this.prev.setAttribute('aria-disabled', String(Boolean(isAtStart)));
    this.next.setAttribute('aria-disabled', String(Boolean(isAtEnd)));
    this.toggleAttribute('data-static', Boolean(isAtStart && isAtEnd));
  }

  step(arrow, direction) {
    if (arrow.getAttribute('aria-disabled') === 'true') return;
    this.list.scrollBy({ left: direction * this.list.clientWidth * PAGE_SHARE });
  }

  // Keyboard focus on an item cut off at an edge: the browser can leave it there (mandatory snap pulls it back), so
  // bring its start to the start of the row. Not for a mouse press, which would move the target before the click.
  reveal(target) {
    if (!target.matches(':focus-visible')) return;
    const item = [...this.list.children].find((child) => child.contains(target));
    // Firefox lets the scroller itself take keyboard focus: no item to reveal then
    if (!item) return;
    // Next frame: after the browser's own focus scroll
    requestAnimationFrame(() => {
      const box = this.list.getBoundingClientRect();
      const own = item.getBoundingClientRect();
      const inset = parseFloat(getComputedStyle(this.list).paddingLeft);
      if (own.left >= box.left && own.right <= box.right) return;
      this.list.scrollBy({ left: own.left - box.left - inset });
    });
  }
}

if (!customElements.get('scroll-row')) customElements.define('scroll-row', ScrollRow);
