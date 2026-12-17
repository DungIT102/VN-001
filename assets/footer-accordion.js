/* The class lives inside the guard: with two footers the script tag prints twice and a top-level class would throw on the second run. */
if (!customElements.get('footer-accordion')) {
  class FooterAccordion extends HTMLElement {
    connectedCallback() {
      this.abortController = new AbortController();
      const { signal } = this.abortController;
      const details = this.querySelector('details');
      const summary = this.querySelector('summary');
      if (!details || !summary) return;

      const media = window.matchMedia('(min-width: 48em)');
      let isDesktop = null;

      const apply = () => {
        if (media.matches === isDesktop) return;
        const wasDesktop = isDesktop;
        isDesktop = media.matches;
        if (isDesktop) {
          details.open = true;
          summary.tabIndex = -1;
        } else {
          summary.removeAttribute('tabindex');
          if (wasDesktop) details.open = false;
        }
      };

      summary.addEventListener(
        'click',
        (event) => {
          if (isDesktop) event.preventDefault();
        },
        { signal }
      );
      media.addEventListener('change', apply, { signal });
      apply();
    }

    disconnectedCallback() {
      this.abortController?.abort();
    }
  }

  customElements.define('footer-accordion', FooterAccordion);
}
