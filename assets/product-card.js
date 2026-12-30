/* product-card: quick add. One delegated submit listener for every form[data-product-card-form].
   No cart-drawer on the page: the form submits normally (to /cart). Otherwise POST to form.action + '.js', then do what
   <cart-drawer data-after-add data-after-add-url> asks: open the drawer, keep the page, or leave for the URL.
   On the cart page the drawer never opens: where it would, the page is kept and redraws itself, or is reloaded when
   cart-page.js has not run (slow or failed request).
   State contract for CSS (Task.04): the pressed button gets data-loading + aria-disabled="true" while adding (repeat presses
   ignored, other buttons untouched); .product-card__action gets data-error after a failure and data-success after an add that
   keeps the page (never on a card inside <cart-page>), both removed on the next add and on swatch change. While data-error is
   set, the same text is shown in p.product-card__error (aria-hidden), first child of the card's .product-card__info. One
   error per page: an add on any card, or a newer failure, removes data-error, that line and the status text from the other
   cards; texts come from data-adding / data-added / data-failed on .product-card__status (role=status, Liquid `t`).
   The quick view import gets a full URL: the theme editor serves assets from another origin, where a classic script has no base URL. */
if (!window.productCardQuickAdd) {
  const LEAVING_ACTIONS = ['page', 'checkout', 'custom'];
  const LEAVE_TIMEOUT_MS = 8000; // the button unlocks if the navigation never happens
  const leaving = []; // resolvers of the adds that are sending the page away
  let hasLeft = false;

  // opener: the pressed button, so that cart-page can tell an add made by one of its own cards
  const emitUpdated = (outcome, opener) =>
    document.dispatchEvent(new CustomEvent('cart:updated', { detail: { source: 'product-card', outcome, opener } }));

  // the page is still (or again) here after an add that was leaving it, and may show the cart from before; once per departure
  const settleLeaving = () => {
    if (!hasLeft) return;
    hasLeft = false;
    leaving.splice(0).forEach((resolve) => resolve('leave'));
    document.dispatchEvent(new Event('cart:refresh'));
    emitUpdated('leave');
  };

  // back from the page an add went to: a page kept by the browser (BFCache)
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) settleLeaving();
  });

  // the URL to go to, or null: only http(s), which also covers relative paths (a custom link may be javascript:)
  const destination = ({ afterAdd, afterAddUrl }) => {
    if (!LEAVING_ACTIONS.includes(afterAdd) || !afterAddUrl) return null;
    try {
      const url = new URL(afterAddUrl, location.href);
      return /^https?:$/.test(url.protocol) ? url.href : null;
    } catch {
      return null;
    }
  };

  const leave = (navigate) =>
    new Promise((resolve) => {
      hasLeft = true;
      leaving.push(resolve);
      setTimeout(settleLeaving, LEAVE_TIMEOUT_MS); // a link that does not leave the page: '#', a download
      navigate();
    });

  // cart-page.js has not run (slow or failed request): nothing on this page would hear cart:updated
  const isCartPageDeaf = () => !!document.querySelector('cart-page') && !customElements.get('cart-page');

  // resolves the drawer's update api; a failed load or refresh is swallowed: the line is already in the cart
  const refreshDrawer = (drawer) => {
    let api = null;
    return Promise.resolve()
      .then(() => drawer.load())
      .then((loaded) => (api = loaded)?.refresh())
      .catch(() => {})
      .then(() => api);
  };

  const openDrawer = (drawer, opener, beforeOpen) => {
    let api = null;
    return refreshDrawer(drawer)
      /* Closing quick view and showModal() each force a ~680-element style recalc; in one task they exceed 200 ms.
         A timer queued inside rAF runs after the frame that painted the closed quick view, splitting the recalcs. */
      .then((loaded) => {
        api = loaded;
        return beforeOpen && (beforeOpen(), new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve))));
      })
      .then(() => { drawer.open(opener); api?.announce('added'); })
      .catch(() => {})
      // the /cart page re-renders itself on this; the drawer is already fresh
      .then(() => { emitUpdated('drawer'); return 'drawer'; });
  };

  const afterAdd = (opener, beforeOpen) => {
    const drawer = quickAdd.drawer();
    const action = drawer?.dataset.afterAdd;
    const url = drawer && destination(drawer.dataset);
    // no drawer: it was removed during the POST, and the line is in the cart all the same
    // cart page: 'page' is where the customer already is, and without a URL the drawer would open over the cart
    if (!drawer || action === 'none' || ((action === 'page' || !url) && document.querySelector('cart-page'))) {
      // reload(), not assign(): a URL with a #fragment would only scroll
      if (action !== 'none' && isCartPageDeaf()) return leave(() => location.reload());
      return refreshDrawer(drawer).then(() => { emitUpdated('stay', opener); return 'stay'; });
    }
    return url ? leave(() => location.assign(url)) : openDrawer(drawer, opener, beforeOpen);
  };

  /* Shared with quick-view.js and product-form.js: drawer() = the usable cart-drawer or null; add(url, body, opener, beforeOpen)
     POSTs the line and rejects with the cart error payload only when that POST fails. It resolves the outcome:
     'drawer': drawer refreshed, beforeOpen() run, drawer opened from `opener` (Esc restores focus there), api.announce('added')
       (the drawer writes the live message only when the refresh applied new HTML; errors of beforeOpen/open are swallowed).
     'stay': drawer refreshed but not opened; beforeOpen is not called, the caller reports the add.
     'leave': the page is going to data-after-add-url, or reloading a cart page that cannot redraw itself; resolves late
       (BFCache restore or timeout) so the button stays busy.
     Fires cart:updated on document ({ detail: { source: 'product-card', outcome, opener } }; opener with 'stay' only) once
     per added line ('leave': only if the page is still here, after a BFCache restore or the timeout, with cart:refresh). */
  const quickAdd = (window.productCardQuickAdd = {
    drawer: () => {
      const drawer = document.querySelector('cart-drawer');
      return typeof drawer?.open === 'function' ? drawer : null;
    },
    add: (url, body, opener, beforeOpen) =>
      fetch(url, { method: 'POST', body, headers: { Accept: 'application/json' } })
        .then((res) => (res.ok ? res : res.json().catch(() => ({})).then((data) => { throw data; })))
        .then(() => afterAdd(opener, beforeOpen)),
  });

  /* Zone images 2..n ship as <template> in .product-card__zone-image (not requested on load). A real mouse entering
     the card materialises them once (one DOM write pass, no layout reads); touch and keyboard never load them. */
  document.addEventListener(
    'pointerenter',
    (event) => {
      const card = event.pointerType === 'mouse' && event.target instanceof Element && event.target.closest('[data-product-card]');
      if (!card || card.hasAttribute('data-slides-ready')) return;
      card.setAttribute('data-slides-ready', '');
      card.querySelectorAll('.product-card__zone-image > template').forEach((template) => template.replaceWith(template.content.cloneNode(true)));
    },
    { capture: true, passive: true },
  );

  /* Swatch images (up to 5 when the card has zones, up to 2 without) go into the zone images in order (so hovering zone n
     shows image n), or before the media content when the card has no zones. The flag makes CSS hide the product's own images. */
  const placeSwatchImages = (card, template) => {
    const media = card.querySelector('.product-card__media');
    media.querySelectorAll('.product-card__image--swatch').forEach((image) => image.remove());
    card.toggleAttribute('data-swatch-selected', !!template);
    if (!template) return;
    const images = [...template.content.children];
    const slots = card.querySelectorAll('.product-card__zone-image');
    if (!slots.length) return media.prepend(...images.map((image) => image.cloneNode(true)));
    images.forEach((image, index) => slots[index]?.append(image.cloneNode(true)));
  };

  // true only while an arrow keydown is handled: the change it causes on a radio fires before the timer does
  let isArrowKey = false;
  document.addEventListener('keydown', (event) => {
    if (!event.key?.startsWith('Arrow')) return;
    isArrowKey = true;
    setTimeout(() => { isArrowKey = false; });
  }, { capture: true, passive: true });

  /* WebKit drops :focus-visible when an arrow key moves to the next radio: the ring goes and the card, held open by it,
     closes. Focusing again brings it back; focus() on the already focused radio does nothing, hence the blur first. */
  const restoreFocusRing = (radio) => {
    if (!isArrowKey || radio !== document.activeElement || radio.matches(':focus-visible')) return;
    radio.blur();
    radio.focus({ preventScroll: true, focusVisible: true });
  };

  /* Color swatch radios (delegated). Links follow the radio's variant URL; the images and the size grid come from the
     color's templates. Every color with 2+ sizes ships its own grid template, so the main grid is simply replaced (no restore
     needed); otherwise the old size grid is hidden (a lone "+" form is never hidden). No images template: images fall back
     to the card's own. A later color with a template replaces the hidden grid. A swatch change also clears the result of a
     previous add. */
  document.addEventListener('change', (event) => {
    const radio = event.target;
    if (!radio.hasAttribute?.('data-swatch-url')) return;
    const card = radio.closest('[data-product-card]');
    if (!card || !card.querySelector('.product-card__media')) return;
    restoreFocusRing(radio);
    card.querySelectorAll('.product-card__title, .product-card__zone, a[data-quick-view]').forEach((link) => link.setAttribute('href', radio.dataset.swatchUrl));
    placeSwatchImages(card, card.querySelector('template[data-swatch-images="' + radio.id + '"]'));
    const sizes = card.querySelector('template[data-swatch-sizes="' + radio.id + '"]');
    const action = card.querySelector('.product-card__action');
    const grid = action?.querySelector('[data-product-card-form]');
    if (sizes) grid?.replaceWith(sizes.content.cloneNode(true));
    else if (grid?.classList.contains('product-card__sizes')) grid.hidden = true;
    if (!action) return;
    resetResult(action);
    action.querySelector('.product-card__status')?.replaceChildren();
  });

  /* Quick view loader (no shell on the page: links behave normally). Intent (hover/focus) prefetches; click opens.
     Below 48em there is no quick view, so links go to the product page and quick-view.js is never requested. The query is read
     per event, not once at load, because rotating or resizing the device crosses the breakpoint. */
  const qv = (e) => {
    const go = e.type === 'click';
    const link = e.target.closest?.('a[data-quick-view]');
    if (!link || !matchMedia('(min-width: 48em)').matches) return;
    const src = document.querySelector('[data-quick-view-root]')?.dataset.quickViewSrc;
    if (!src || (go && (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey))) return;
    if (go) e.preventDefault();
    import(new URL(src, location.href)).then((m) => m[go ? 'open' : 'prefetch'](link, e.detail)).catch(() => go && location.assign(link.href));
  };
  document.addEventListener('pointerenter', qv, { capture: true, passive: true });
  document.addEventListener('focusin', qv, { passive: true });
  document.addEventListener('click', qv);

  // drops what CSS shows for an earlier add, the error line under the image included; the status text is left to the caller
  const resetResult = (action) => {
    action.removeAttribute('data-error');
    action.removeAttribute('data-success');
    action.closest('[data-product-card]')?.querySelector('.product-card__error')?.remove();
  };

  // the copy of the error that is seen; hidden from screen readers, which already hear the status region
  const showError = (action, text) => {
    const info = action.closest('[data-product-card]')?.querySelector('.product-card__info');
    if (!info) return;
    const line = document.createElement('p');
    line.className = 'product-card__error';
    line.setAttribute('aria-hidden', 'true');
    line.textContent = text;
    info.prepend(line);
  };

  /* One quick add error on the page. Text is only removed here, so the live regions stay silent. A failure that answers after
     a later press still shows (that line is not in the cart) and replaces the error on screen. */
  const clearErrors = () =>
    document.querySelectorAll('.product-card__action[data-error]').forEach((action) => {
      resetResult(action);
      action.querySelector('.product-card__status')?.replaceChildren();
    });

  // say(text, state): text goes to the status region. state is the attribute CSS reacts to: 'data-error' also puts the text
  // under the image, 'data-success' shows the region itself; none keeps it for screen readers only. end() unlocks the button.
  const cardFeedback = (form, button) => {
    const action = form.closest('.product-card__action');
    const status = action?.querySelector('.product-card__status');
    const say = (text, state) => {
      if (!status) return;
      // a card redrawn away while adding shows nothing, so it must not clear the error the customer can see
      if (state === 'data-error' && status.isConnected) clearErrors();
      status.textContent = text;
      resetResult(action);
      if (state) action.setAttribute(state, '');
      if (state === 'data-error') showError(action, text);
    };
    const end = () => {
      button.removeAttribute('data-loading');
      button.removeAttribute('aria-disabled');
    };
    return { say, end, text: status?.dataset || {} };
  };

  document.addEventListener('submit', (event) => {
    const form = event.target;
    if (event.defaultPrevented || !form.hasAttribute('data-product-card-form')) return;
    if (!quickAdd.drawer()) return;
    const button = event.submitter || form.querySelector('[type="submit"]');
    if (!button) return;
    event.preventDefault();
    if (button.hasAttribute('data-loading')) return;
    const { say, end, text } = cardFeedback(form, button);
    const isOnCartPage = !!form.closest('cart-page'); // the redraw replaces this card: cart-page announces the add
    button.setAttribute('data-loading', '');
    button.setAttribute('aria-disabled', 'true');
    clearErrors();
    say(text.adding);
    quickAdd
      .add(form.action + '.js', new FormData(form, button), button, () => {
        end();
        say(text.added);
      })
      .then(
        (outcome) => {
          if (outcome === 'drawer') return; // reported before the drawer opened
          end();
          const isShown = outcome === 'stay' && !isOnCartPage;
          say(isShown ? text.added : '', isShown ? 'data-success' : '');
        },
        (error) => {
          end();
          say(error?.description || text.failed, 'data-error');
        },
      );
  });
}
