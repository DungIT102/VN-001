/* <account-loader>: logged-out visitors get a plain link; the heavy Shopify <shopify-account> (kept in a <template>) is only mounted on intent, then opens its panel. Any failure falls back to the link's href. */
/* The constants live inside the guard: with two headers the script tag prints twice and a top-level const would throw on the second run. */
if (!customElements.get('account-loader')) {
  const ACCOUNT_READY_TIMEOUT_MS = 4000;
  const ACCOUNT_QUIET_MS = 250;
  const ACCOUNT_QUIET_CAP_MS = 1500;
  const ACCOUNT_TAG = 'shopify-account';

  customElements.define(
    'account-loader',
    class extends HTMLElement {
      connectedCallback() {
        this.link = this.querySelector('a[href]');
        this.template = this.querySelector('template');
        if (!this.link || !this.template) return;
        this.abort = new AbortController();
        this.isPending = false;
        const { signal } = this.abort;
        this.link.setAttribute('role', 'button');
        this.link.setAttribute('aria-haspopup', 'dialog');
        this.link.addEventListener('click', (event) => this.handleClick(event), { signal });
        this.link.addEventListener('keydown', (event) => event.key === ' ' && event.preventDefault(), { signal });
        this.link.addEventListener('keyup', (event) => event.key === ' ' && this.open(), { signal });
        // Start mounting on intent so the panel opens faster at the click.
        for (const type of ['pointerenter', 'focusin']) {
          this.addEventListener(type, () => this.mount(), { signal, once: true });
        }
      }

      disconnectedCallback() {
        this.abort?.abort();
        this.attempt?.abort();
        clearTimeout(this.timer);
        this.isPending = false;
      }

      handleClick(event) {
        const isPlainClick = event.button === 0 && !(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey);
        if (!isPlainClick) return;
        event.preventDefault();
        this.open();
      }

      // Insert the component hidden (the link keeps the 44x44 box and focus until it is ready).
      mount() {
        if (this.account) return this.account;
        const clone = this.template.content.cloneNode(true);
        clone.querySelector(ACCOUNT_TAG)?.setAttribute('hidden', '');
        this.append(clone);
        this.account = this.querySelector(ACCOUNT_TAG);
        return this.account;
      }

      async open() {
        if (this.isPending) return;
        this.isPending = true;
        try {
          // One controller per open: the timer and disconnectedCallback both abort it.
          this.attempt = new AbortController();
          const { signal } = this.attempt;
          this.link.setAttribute('aria-busy', 'true');
          this.timer = setTimeout(() => this.attempt?.abort(), ACCOUNT_READY_TIMEOUT_MS);
          const account = this.mount();
          const button = await this.whenButtonReady(account, signal);
          this.swap(account, button);
        } catch {
          if (this.isConnected) window.location.assign(this.link.href);
        } finally {
          clearTimeout(this.timer);
          this.isPending = false;
          this.link?.removeAttribute('aria-busy');
        }
      }

      // Swap link for component, keep focus on a real control, then let the component's own button open the panel.
      swap(account, button) {
        account.hidden = false;
        this.link.remove();
        button.focus();
        button.click();
      }

      // The only public surface of <shopify-account> for this is its button inside the shadow root (the component has no documented open method); a missing button ends in the href fallback.
      async whenButtonReady(account, signal) {
        const rejectOnAbort = new Promise((_, reject) => signal.addEventListener('abort', () => reject(new Error('timeout')), { once: true }));
        await Promise.race([customElements.whenDefined(ACCOUNT_TAG), rejectOnAbort]);
        return Promise.race([this.whenShadowQuiet(account, signal), rejectOnAbort]);
      }

      // Resolve with the button once the shadow root stops re-rendering: opening earlier lets the component's first data render replace the focused control and focus falls to <body>. The wait is capped, a late settle still opens.
      whenShadowQuiet(account, signal) {
        const findButton = () => account.shadowRoot?.querySelector('button, a[href]');
        return new Promise((resolve) => {
          let quietTimer = 0;
          let capTimer = 0;
          const observer = new MutationObserver(() => schedule());
          const finish = () => {
            const button = findButton();
            if (!button) return schedule();
            clearTimeout(quietTimer);
            clearTimeout(capTimer);
            observer.disconnect();
            resolve(button);
          };
          function schedule() {
            clearTimeout(quietTimer);
            quietTimer = setTimeout(finish, ACCOUNT_QUIET_MS);
          }
          capTimer = setTimeout(() => findButton() && finish(), ACCOUNT_QUIET_CAP_MS);
          observer.observe(account.shadowRoot, { childList: true, subtree: true });
          signal.addEventListener('abort', () => { clearTimeout(quietTimer); clearTimeout(capTimer); observer.disconnect(); }, { once: true });
          schedule();
        });
      }
    }
  );
}
