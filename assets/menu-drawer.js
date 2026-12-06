/* menu-drawer: upgrades the <details> accordions to drill-down panels (up to 3 levels).
   Flat panels (.menu-drawer__panel) are siblings under the element; one view is visible at a time.
   Hooks for CSS: [data-enhanced], [data-level="0..2"] and [data-direction="forward|back"] on the element,
   [hidden] on the inactive views (root navs + panels). Without JS or after an error the accordion stays. */
customElements.get('menu-drawer') || customElements.define('menu-drawer', class extends HTMLElement {
  connectedCallback() {
    const { signal } = (this.a = new AbortController());
    const dialog = this.closest('dialog');
    const stack = [];
    let escaped = false;
    const roots = () => this.querySelectorAll('.menu-drawer__nav, .menu-drawer__secondary, .menu-drawer__account');
    const panel = (btn) => this.querySelector('[id="' + btn.getAttribute('aria-controls') + '"]');
    const view = () => (stack.length ? panel(stack[stack.length - 1]) : null);

    const reset = () => {
      const panels = this.querySelectorAll('.menu-drawer__panel');
      const buttons = this.querySelectorAll('.menu-drawer__open');
      for (const p of panels) p.hidden = true;
      for (const b of buttons) b.setAttribute('aria-expanded', 'false');
      for (const r of roots()) r.hidden = false;
      stack.length = 0;
      this.dataset.level = 0;
      delete this.dataset.direction;
    };

    const go = (next, forward) => {
      const to = next ? panel(next) : null;
      if (forward && !to) return;
      const from = view();
      this.dataset.direction = forward ? 'forward' : 'back';
      if (forward) {
        stack.push(next);
        next.setAttribute('aria-expanded', 'true');
      } else {
        stack.pop().setAttribute('aria-expanded', 'false');
      }
      const now = view();
      if (from) from.hidden = true;
      else for (const r of roots()) r.hidden = true;
      if (now) now.hidden = false;
      else for (const r of roots()) r.hidden = false;
      this.dataset.level = stack.length;
      (forward ? to.querySelector('.menu-drawer__panel-title') : next).focus();
    };
    const back = () => {
      const prev = stack[stack.length - 1];
      if (prev) go(prev, false);
    };

    try {
      if (!this.hasAttribute('data-enhanced')) {
        // read everything first, build detached nodes, then write
        const tpl = this.querySelector('template[data-menu-drawer-back]');
        const items = [];
        const names = new Map(); // read all names before any node is moved out of its summary
        const all = this.querySelectorAll('details.menu-drawer__details');
        for (const d of all) names.set(d, d.querySelector(':scope > summary .menu-drawer__summary-text').textContent);
        for (const d of all) {
          const summary = d.querySelector(':scope > summary');
          const list = d.querySelector(':scope > ul');
          const name = names.get(d);
          const parentName = names.get(d.parentElement.closest('details')) || '';
          const open = document.createElement('button');
          open.type = 'button';
          open.className = summary.className + ' menu-drawer__open';
          open.setAttribute('aria-expanded', 'false');
          open.setAttribute('aria-controls', d.id);
          open.append(...summary.childNodes);
          const box = document.createElement('div');
          box.className = 'menu-drawer__panel';
          box.id = d.id;
          box.hidden = true;
          const title = document.createElement('h3');
          title.className = 'menu-drawer__panel-title ' + summary.className.replace('menu-drawer__summary', '').trim();
          title.tabIndex = -1;
          title.textContent = name;
          const bk = tpl.content.firstElementChild.cloneNode(true);
          const crumb = document.createElement('span');
          crumb.className = 'menu-drawer__back-parent';
          crumb.textContent = parentName;
          (bk.querySelector('.menu-drawer__back-text') || bk).append(crumb);
          box.append(bk, title);
          items.push([d, open, box, list]);
        }
        for (const [d, open, box, list] of items) {
          box.append(list);
          d.replaceWith(open);
          this.append(box);
        }
        this.setAttribute('data-enhanced', '');
      }
      reset();
    } catch {
      signal.aborted || this.a.abort();
      return;
    }

    this.addEventListener('click', (e) => {
      const t = e.target instanceof Element ? e.target : null;
      const open = t && t.closest('.menu-drawer__open');
      if (open && this.contains(open)) go(open, true);
      else if (t && t.closest('.menu-drawer__back')) back();
    }, { signal });

    const host = dialog || this;
    host.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !stack.length) return;
      e.preventDefault(); // stopPropagation would not stop the dialog's own cancel
      escaped = true;
      setTimeout(() => (escaped = false));
      back();
    }, { signal });
    // engines that still fire cancel after a prevented keydown
    dialog && dialog.addEventListener('cancel', (e) => {
      const nested = stack.length > 0;
      if (escaped || nested) e.preventDefault();
      if (nested && !escaped) back();
    }, { signal });
    dialog && dialog.addEventListener('overlay:close', reset, { signal });

    // Below style: place the dialog under the real header (read rect, then write, in one rAF per open/resize)
    if (dialog && this.dataset.style === 'below') {
      let ctl;
      const vars = (fn, r) => ['top', 'bottom'].map((k) => dialog.style[fn]('--stf-md-' + k, r && Math.max(0, r[k]) + 'px'));
      // close keeps the last measured values (next open re-measures); only teardown removes them
      const stop = () => ctl && ctl.abort();
      dialog.addEventListener('overlay:open', () => {
        stop();
        const { signal: s } = (ctl = new AbortController());
        let raf = 0;
        const place = () => {
          const r = document.querySelector('site-header')?.getBoundingClientRect();
          raf = 0;
          r && !s.aborted && vars('setProperty', r);
        };
        const queue = () => raf || (raf = requestAnimationFrame(place));
        queue();
        window.addEventListener('resize', queue, { signal: s });
      }, { signal });
      dialog.addEventListener('overlay:close', stop, { signal });
      signal.addEventListener('abort', () => (stop(), vars('removeProperty')));
    }
  }

  disconnectedCallback() {
    this.a && this.a.abort();
  }
});
