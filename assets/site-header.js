/* site-header: data-stuck (sticky and scrolled past the sections above), data-hidden (hide_on_scroll only), --stf-sh-height.
   The first value of --stf-sh-height comes from an inline script in sections/site-header.liquid; this file keeps it up to date.
   The transparent look is pure CSS: the first section carries [data-transparent-header-ready] and the header has no data-stuck.
   All motion is CSS; this file only writes state. */
/* The constant lives inside the guard: with two headers the script tag prints twice and a top-level const would throw on the second run. */
if (!customElements.get('site-header')) {
  const DIRECTION_CHANGE_THRESHOLD = 8; // px of travel against the current direction before hide/show flips

  customElements.define('site-header', class extends HTMLElement {
    connectedCallback() {
      this.abortController = new AbortController();
      const { signal } = this.abortController;
      const sectionWrapper = this.closest('.shopify-section');
      const rootStyle = document.documentElement.style;
      let headerHeight = 0;

      this.resizeObserver = new ResizeObserver(() => {
        const height = this.offsetHeight;
        if (height === headerHeight) return;
        headerHeight = height;
        // The inline script in the section has usually published this height already; rewriting it would restyle the page.
        if (height !== parseFloat(rootStyle.getPropertyValue('--stf-sh-height'))) rootStyle.setProperty('--stf-sh-height', height + 'px');
      });
      this.resizeObserver.observe(this);

      if (!this.hasAttribute('data-sticky')) return;

      const canHide = this.hasAttribute('data-hide-on-scroll');
      let isScrollingDown = false;
      let turnAnchorY = scrollY; // furthest point reached in the current direction

      const update = () => {
        this.frameId = 0;
        // Reads first (one layout pass), writes after.
        const heightAbove = this.heightAbove(sectionWrapper);
        const y = scrollY;
        const hideLimit = heightAbove + this.offsetHeight;
        const isFocusedInside = this.matches(':focus-within');

        this.toggleAttribute('data-stuck', y > 0 && y >= heightAbove);
        if (!canHide) return;

        if (y <= hideLimit) {
          isScrollingDown = false;
          turnAnchorY = y;
        } else if (isScrollingDown ? y >= turnAnchorY : y <= turnAnchorY) {
          turnAnchorY = y;
        } else if (Math.abs(y - turnAnchorY) >= DIRECTION_CHANGE_THRESHOLD) {
          isScrollingDown = !isScrollingDown;
          turnAnchorY = y;
        }
        this.toggleAttribute('data-hidden', isScrollingDown && !isFocusedInside);
      };
      const requestUpdate = () => { this.frameId ||= requestAnimationFrame(update); };

      addEventListener('scroll', requestUpdate, { passive: true, signal });
      this.frameId = requestAnimationFrame(update);
      if (canHide) this.addEventListener('focusin', () => this.removeAttribute('data-hidden'), { signal });
    }

    // Total height of the group sections above this header: the scroll offset where it starts to stick.
    heightAbove(sectionWrapper) {
      let sum = 0;
      for (let s = sectionWrapper?.previousElementSibling; s; s = s.previousElementSibling) if (s.matches('.shopify-section')) sum += s.offsetHeight;
      return sum;
    }

    disconnectedCallback() {
      this.abortController.abort();
      this.resizeObserver.disconnect();
      cancelAnimationFrame(this.frameId);
      this.frameId = 0;
      this.removeAttribute('data-stuck');
      this.removeAttribute('data-hidden');
      document.documentElement.style.removeProperty('--stf-sh-height');
    }
  });
}
