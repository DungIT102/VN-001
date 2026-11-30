/* site-header: data-transparent / data-solid (IntersectionObserver), data-hidden (scroll), --stf-sh-height.
   Single-word flags: transparent = over the hero, solid = scrolled past it, hidden = slid away on scroll down.
   Initial state comes from CSS. */
customElements.get('site-header') || customElements.define('site-header', class extends HTMLElement {
  connectedCallback() {
    const { signal } = (this.a = new AbortController());
    const wrap = this.closest('.shopify-section');
    const t = (a, v) => this.toggleAttribute('data-' + a, v);
    const root = document.documentElement.style;
    let h = 0, last = scrollY, limit = 0;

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

    if (this.hasAttribute('data-sticky') && this.hasAttribute('data-hide-on-scroll')) {
      addEventListener('scroll', () => {
        this.f ||= requestAnimationFrame(() => {
          this.f = 0;
          if (scrollY > last) {
            // Hide threshold, read once per frame before any write: sections above in the group + own height.
            limit = this.offsetHeight;
            for (let s = wrap?.previousElementSibling; s; s = s.previousElementSibling) if (s.matches('.shopify-section')) limit += s.offsetHeight;
          }
          if (scrollY !== last) t('hidden', scrollY > last && scrollY > limit && !this.matches(':focus-within'));
          last = scrollY;
        });
      }, { passive: true, signal });
      this.addEventListener('focusin', () => this.removeAttribute('data-hidden'), { signal });
    }
  }

  disconnectedCallback() {
    this.a.abort();
    this.i?.disconnect();
    this.r.disconnect();
    cancelAnimationFrame(this.f);
    this.f = 0;
    document.documentElement.style.removeProperty('--stf-sh-height');
  }
});
