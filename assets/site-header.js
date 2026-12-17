/* site-header: data-transparent / data-solid (IntersectionObserver), data-hidden (scroll, hide_on_scroll only), data-stuck (sticky and scrolled past the sections above), --stf-sh-height.
   Single-word flags: transparent = over the hero, solid = scrolled past it, hidden = slid away on scroll down.
   Initial state comes from CSS. */
customElements.get('site-header') || customElements.define('site-header', class extends HTMLElement {
  connectedCallback() {
    const { signal } = (this.a = new AbortController());
    const wrap = this.closest('.shopify-section');
    const t = (a, v) => this.toggleAttribute('data-' + a, v);
    const root = document.documentElement.style;
    let h = 0, last = scrollY;

    // (Re)observe the current first-section target; the editor can swap it.
    const observe = () => {
      this.i?.disconnect();
      const ready = this.isConnected && document.querySelector('main > .shopify-section:first-child [data-transparent-header-ready]');
      ready ? (this.i = new IntersectionObserver((es) => {
        const on = es[es.length - 1].isIntersecting;
        t('transparent', on);
        t('solid', !on);
      }, { rootMargin: -h + 'px 0px 0px' })).observe(ready) : (t('transparent', false), t('solid', false));
    };

    this.r = new ResizeObserver(() => {
      const n = this.offsetHeight;
      if (n !== h) {
        root.setProperty('--stf-sh-height', (h = n) + 'px');
        observe();
      }
    });
    this.r.observe(this);

    for (const e of ['load', 'unload']) document.addEventListener('shopify:section:' + e, () => requestAnimationFrame(observe), { signal });

    if (this.hasAttribute('data-sticky')) {
      const canHide = this.hasAttribute('data-hide-on-scroll');
      const update = () => {
        this.f = 0;
        // Reads first (one layout pass), writes after.
        const above = this.heightAbove(wrap);
        const y = scrollY;
        const limit = above + this.offsetHeight;
        const focused = this.matches(':focus-within');
        t('stuck', y > 0 && y >= above);
        if (canHide && y !== last) t('hidden', y > last && y > limit && !focused);
        last = y;
      };
      addEventListener('scroll', () => { this.f ||= requestAnimationFrame(update); }, { passive: true, signal });
      this.f = requestAnimationFrame(update);
      if (canHide) this.addEventListener('focusin', () => this.removeAttribute('data-hidden'), { signal });
    }
  }

  // Total height of the group sections above this header: the scroll offset where it starts to stick.
  heightAbove(wrap) {
    let sum = 0;
    for (let s = wrap?.previousElementSibling; s; s = s.previousElementSibling) if (s.matches('.shopify-section')) sum += s.offsetHeight;
    return sum;
  }

  disconnectedCallback() {
    this.a.abort();
    this.i?.disconnect();
    this.r.disconnect();
    cancelAnimationFrame(this.f);
    this.f = 0;
    this.removeAttribute('data-stuck');
    document.documentElement.style.removeProperty('--stf-sh-height');
  }
});
