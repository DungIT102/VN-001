/* <header-nav>: opens and closes the <details> dropdowns of the inline navigation. Only the `open` attribute is written, so without this script the <details> still work. */
/* The constants live inside the guard: with two headers the script tag prints twice and a top-level const would throw on the second run. */
if (!customElements.get('header-nav')) {
  const HOVER_CLOSE_DELAY_MS = 200;
  // Must match the breakpoint where the inline nav shows in the stylesheet of snippets/header-nav.liquid.
  const INLINE_NAV_QUERY = '(min-width: 75em)';
  const PARENT_LINK_SELECTOR = '[data-header-nav-parent-link]';

  customElements.define(
    'header-nav',
    class extends HTMLElement {
      connectedCallback() {
        this.abort = new AbortController();
        this.pointerType = '';
        const { signal } = this.abort;
        this.inlineNav = window.matchMedia(INLINE_NAV_QUERY);

        // The last pointerdown tells a mouse click from the click Enter/Space produces on <summary>.
        this.addEventListener('pointerdown', (event) => { this.pointerType = event.pointerType; }, { signal, capture: true });
        this.addEventListener('keydown', () => { this.pointerType = ''; }, { signal, capture: true });
        this.addEventListener('click', (event) => this.handleClick(event), { signal });
        this.addEventListener('focusout', (event) => this.handleFocusOut(event), { signal });
        // `toggle` does not bubble; capture keeps one-open-at-a-time where <details name> is not supported.
        this.addEventListener('toggle', (event) => this.handleToggle(event), { signal, capture: true });
        for (const details of this.querySelectorAll('details')) {
          details.addEventListener('pointerenter', (event) => this.handlePointerEnter(event, details), { signal });
          details.addEventListener('pointerleave', (event) => this.handlePointerLeave(event, details), { signal });
        }
        // Esc and outside clicks happen anywhere on the page, so they are heard on the document.
        document.addEventListener('keydown', (event) => this.handleEscape(event), { signal });
        document.addEventListener('pointerdown', (event) => this.handleOutsidePointer(event), { signal });
        // Below the breakpoint the nav is hidden but `open` would stay and keep the header solid.
        this.inlineNav.addEventListener('change', (event) => !event.matches && this.closeAll(), { signal });
      }

      disconnectedCallback() {
        this.abort?.abort();
        clearTimeout(this.closeTimer);
      }

      get openDetails() {
        return [...this.querySelectorAll('details[open]')];
      }

      closeAll(except = null) {
        for (const details of this.openDetails) {
          if (details !== except) details.open = false;
        }
      }

      get isHoverMode() {
        return this.dataset.openOn === 'hover' && this.inlineNav.matches;
      }

      isMouseHover(event) {
        return event.pointerType === 'mouse' && this.isHoverMode;
      }

      handlePointerEnter(event, details) {
        if (!this.isMouseHover(event)) return;
        clearTimeout(this.closeTimer);
        details.open = true;
      }

      handlePointerLeave(event, details) {
        if (!this.isMouseHover(event)) return;
        clearTimeout(this.closeTimer);
        this.closeTimer = setTimeout(() => {
          // Keyboard focus inside the panel keeps it open; Esc or Tab closes it.
          if (!details.querySelector(':focus-visible')) details.open = false;
        }, HOVER_CLOSE_DELAY_MS);
      }

      handleToggle(event) {
        if (event.target.open) this.closeAll(event.target);
      }

      handleClick(event) {
        // Read and clear: each pointerdown backs one click only, so a later synthetic click is not taken for the mouse. The parent link's re-dispatched click bubbles back here with it already cleared.
        const { pointerType } = this;
        this.pointerType = '';
        const summary = event.target.closest('summary');
        if (summary && pointerType === 'mouse' && event.detail > 0 && this.isHoverMode) {
          this.followParentLink(event, summary.parentElement);
          return;
        }
        this.closeOnNavigation(event);
      }

      // A mouse click on a hovered item would toggle it shut: go to the item's own page instead, or stay open without a link.
      followParentLink(event, details) {
        event.preventDefault();
        const link = details.querySelector(PARENT_LINK_SELECTOR);
        if (!link) {
          details.open = true;
          return;
        }
        const { ctrlKey, metaKey, shiftKey, altKey } = event;
        link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey, metaKey, shiftKey, altKey }));
      }

      // Close before leaving the page so the back-forward cache does not restore an open panel. Modified clicks open a new tab and keep the page.
      closeOnNavigation(event) {
        const hasModifier = event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;
        if (hasModifier || !event.target.closest('a[href]')) return;
        const details = event.target.closest('details');
        if (details) details.open = false;
      }

      handleFocusOut(event) {
        const details = event.target.closest('details');
        // A null relatedTarget is the window losing focus (or Safari clicking), not focus moving out.
        if (!details || !event.relatedTarget || details.contains(event.relatedTarget)) return;
        details.open = false;
      }

      handleOutsidePointer(event) {
        for (const details of this.openDetails) {
          if (!details.contains(event.target)) details.open = false;
        }
      }

      handleEscape(event) {
        if (event.key !== 'Escape' || event.defaultPrevented) return;
        for (const details of this.openDetails) {
          const hadFocus = details.contains(document.activeElement);
          details.open = false;
          if (hadFocus) details.querySelector('summary').focus();
        }
      }
    }
  );
}
