/* cart-drawer-empty: suggestions of the empty cart drawer. ES module, import()ed by cart-drawer-update.js, so it can
   connect after the drawer is already open. The section in data-url is requested only while the drawer dialog is open and
   its content holds [data-cart-empty], then kept: CSS hides it while the cart has lines.
   data-state: none (not loaded, or a failure: the next open or cart redraw tries again), "loading", "ready".
   Adding from here fills the cart, which hides this element with the control just used: focus then goes to the cart
   lines (after a quick view, once it has closed). With data-after-add "none" the drawer is also asked to say "added".
   Only the cards inside this element report results here: an app block in the drawer may use the same attributes.
   this.live sits on <cart-drawer>, outside its dialog: it says, with the texts of the card, the result of an add that
   ends after the drawer closed: a failure with every action, "added" only when the page stays (with "drawer" the drawer
   says it, and nothing does when the add leaves the page). A failure that
   ends in an open drawer whose card is hidden by then is said by the live region of the drawer. */
if (!customElements.get('cart-drawer-empty')) {
  const TIMEOUT_MS = 15000;
  const ANNOUNCE_DELAY_MS = 50;
  const QUICK_VIEW = '[data-quick-view-root]';
  const isQuickViewOpen = () => !!document.querySelector(`${QUICK_VIEW} dialog[open]`);

  // Parsed markup runs no script: each file runs once however often it is imported. A file that fails leaves cards
  // whose links and forms still work, so the result is not checked. An abort stops the wait for a file that hangs.
  const importScripts = async (doc, signal) => {
    const scripts = [...doc.querySelectorAll('script[src]')];
    const imports = scripts.map((script) => import(new URL(script.getAttribute('src'), location.href)));
    const aborted = new Promise((resolve) => signal.addEventListener('abort', resolve, { once: true }));
    await Promise.race([Promise.allSettled(imports), aborted]);
    signal.throwIfAborted();
    scripts.forEach((script) => script.remove());
  };

  const fetchSection = async (url, signal) => {
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
    if (!doc.querySelector('[data-cart-empty-content]')) throw new Error('unexpected response');
    await importScripts(doc, signal);
    return doc;
  };

  customElements.define('cart-drawer-empty', class CartDrawerEmpty extends HTMLElement {
    connectedCallback() {
      this.drawer = this.closest('cart-drawer');
      this.dialog = this.closest('dialog');
      if (!this.drawer || !this.dialog) return;
      this.listeners = new AbortController();
      // made here, empty, so that it is in the page well before anything is written into it
      this.live = this.drawer.appendChild(document.createElement('p'));
      this.live.className = 'visually-hidden';
      this.live.setAttribute('role', 'status'); // the role property is not reflected in every browser
      this.observer = new MutationObserver((records) => records.forEach(this.noteChange, this));
      this.observer.observe(this.dialog, { attributeFilter: ['open'] });
      this.observer.observe(this, { attributeFilter: ['data-error', 'data-success'], subtree: true });
      this.listen(this.listeners.signal);
      this.check();
    }

    disconnectedCallback() {
      this.listeners?.abort();
      this.observer?.disconnect();
      clearTimeout(this.liveTimer);
      this.live?.remove();
      this.request?.abort();
      this.request = null;
      if (this.dataset.state === 'loading') delete this.dataset.state;
    }

    listen(signal) {
      this.drawer.addEventListener('cart-tools:swap', () => {
        this.check();
        this.rescueFocus();
      }, { signal });
      // isUsed: WebKit focuses no clicked button, so a press here is remembered for when the filled cart hides it
      this.addEventListener('submit', () => { this.isUsed = true; }, { signal });
      this.addEventListener('click', (event) => {
        if (event.target.closest('a[data-quick-view]')) this.isUsed = true;
      }, { signal });
      // the quick view shell is outside this element; a task later, after its own return of focus to the hidden link
      document.addEventListener('overlay:close', (event) => {
        if (event.target.closest(QUICK_VIEW)) setTimeout(() => this.rescueFocus());
      }, { signal });
      document.addEventListener('cart:updated', (event) => this.announceAdded(event.detail), { signal });
    }

    // Only a filled cart hides this element. Focus left in it, or nowhere after a press here, goes to the lines; a
    // control the customer has moved to keeps it. While a quick view is open its closing comes here again.
    rescueFocus() {
      const lines = this.drawer.querySelector('#CartDrawer-Items');
      if (!lines) {
        this.isUsed = false;
        return;
      }
      if (!this.dialog.open || isQuickViewOpen()) return;
      const active = document.activeElement;
      const isNowhere = !active || active.contains(this) || !!active.closest(QUICK_VIEW);
      const wasUsed = this.isUsed;
      this.isUsed = false; // spent either way: a customer who has moved to another control is not pulled back later
      if (this.contains(active) || (wasUsed && isNowhere)) lines.focus();
    }

    // The drawer opened or closed, or product-card.js marked the end of an add in a card here (data-error, data-success).
    // Both forget the press, so that a later redraw does not move the focus for it; a result keeps it while another card
    // is still adding (product-card.js removes data-loading before it marks the result).
    noteChange({ attributeName, target }) {
      if (attributeName === 'open') {
        this.clearLive();
        this.check();
      } else if (!target.hasAttribute(attributeName)) {
        return; // removed: a new add has begun
      } else {
        this.sayResult(attributeName === 'data-error', target.querySelector('[role=status]')?.textContent);
        if (this.querySelector('[data-loading]')) return;
      }
      this.isUsed = false;
    }

    // A shown card says its own result. With "drawer" a success reopens the drawer, which says it. The open dialog
    // makes this.live inert, so there the drawer is asked to say the failure.
    async sayResult(isError, text) {
      if (!this.dialog.open) {
        if (isError || this.drawer.dataset.afterAdd !== 'drawer') this.sayOutside(text);
      } else if (isError && !this.getClientRects().length) {
        (await this.drawer.load())?.say(text);
      }
    }

    // Emptied, then written on a later tick, so that the same sentence twice in a row is still announced.
    sayOutside(text) {
      this.clearLive();
      this.liveTimer = setTimeout(() => { this.live.textContent = text; }, ANNOUNCE_DELAY_MS);
    }

    clearLive() {
      clearTimeout(this.liveTimer);
      this.live.textContent = '';
    }

    // "stay" (data-after-add "none"): product-card.js reports it on the card only, which is hidden by now. The other
    // actions announce by themselves, and so does an open quick view.
    async announceAdded({ outcome, opener }) {
      if (outcome !== 'stay' || !this.contains(opener) || isQuickViewOpen()) return;
      (await this.drawer.load())?.announce('added'); // says nothing if the redraw failed: the card still shows
    }

    check() {
      if (this.dataset.state || !this.dialog.open || !this.drawer.querySelector('[data-cart-empty]')) return;
      this.load();
    }

    async load() {
      const request = new AbortController();
      const timer = setTimeout(() => request.abort(), TIMEOUT_MS);
      this.request = request;
      this.dataset.state = 'loading';
      try {
        this.show(await fetchSection(this.dataset.url, request.signal));
        this.dataset.state = 'ready';
      } catch {
        // safe to ignore: the message and button of the empty drawer stay, and the next open or redraw tries again.
        // A request dropped by disconnectedCallback leaves the state to the one that replaced it.
        if (this.request === request) delete this.dataset.state;
      } finally {
        clearTimeout(timer);
      }
    }

    // The quick view shell goes to the end of body: a dialog inside the drawer dialog lets Tab escape in WebKit.
    // A page that already has a shell keeps it (fixed ids).
    show(doc) {
      const shell = doc.querySelector(QUICK_VIEW);
      if (shell && !document.querySelector(QUICK_VIEW)) document.body.append(shell);
      const style = doc.querySelector('style[data-section-stylesheet]');
      const content = doc.querySelector('[data-cart-empty-content]');
      this.replaceChildren(...[style, content].filter(Boolean));
    }
  });
}
