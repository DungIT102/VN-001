/* overlay-dialog: fallback for Invoker Commands, backdrop click, overlay:open / overlay:close events,
   touch scroll lock while a modal dialog is open. Delegated on document: no per-instance state,
   survives section reloads. Lock limit: touches inside an iframe never reach this document. */
(() => {
  const doc = document;
  const hasCommand = 'command' in HTMLButtonElement.prototype;
  const selector = 'dialog[data-overlay-dialog]';
  let opener = null;
  let byPointer = false;
  let viaKey = false; // last user input was the keyboard
  let moved = false;
  let downOnBackdrop = false;
  const opened = new WeakSet(); // dialogs whose current open already emitted overlay:open

  const emit = (dialog, type) =>
    dialog.dispatchEvent(new CustomEvent(type, { bubbles: true, cancelable: true, detail: { id: dialog.id } }));

  const emitOpen = (dialog) => {
    if (opened.has(dialog)) return;
    opened.add(dialog);
    emit(dialog, 'overlay:open');
  };

  doc.addEventListener('click', (event) => {
    const target = event.target;
    const onBackdrop = downOnBackdrop;
    downOnBackdrop = false;
    // preventDefault upstream cancels native invoker commands; honour it on every path (fallback, backdrop, opener)
    if (!(target instanceof Element) || event.defaultPrevented) return;

    if (target.matches(selector)) {
      // the panel fills the dialog, so a click whose target is the dialog itself hit the backdrop
      if (onBackdrop) target.close();
      return;
    }

    const button = target.closest('[commandfor]');
    const command = button && button.getAttribute('command');
    if (command !== 'show-modal' && command !== 'close') return;
    const dialog = doc.getElementById(button.getAttribute('commandfor'));
    if (!dialog || !dialog.matches(selector)) return;

    // remember the opener on every path (native commands too); WebKit does not focus buttons on mouse click
    if (command === 'show-modal' && !dialog.open) {
      opener = button;
      byPointer = event.detail > 0; // detail 0: keyboard-generated click
      // next task runs after the native command / fallback: still closed = the open was blocked, drop the opener
      setTimeout(() => {
        if (opener === button && !dialog.open) opener = null;
      });
    }
    if (hasCommand) return;

    if (command === 'show-modal') {
      if (!dialog.open) {
        dialog.showModal();
        emitOpen(dialog); // no native command: toggle may be late or missing
      }
    } else if (dialog.open) {
      dialog.close();
    }
  });

  doc.addEventListener('pointerdown', (event) => {
    downOnBackdrop = event.target instanceof Element && event.target.matches(selector);
    moved = true;
    viaKey = false;
  }, true);
  // user input after close = deliberate focus move (Esc keydown precedes close, which resets the flag)
  doc.addEventListener('keydown', () => { moved = true; viaKey = true; }, true);

  // native command path: toggle emits open (deduped against the fallback emit; ignored if already closed)
  doc.addEventListener('toggle', (event) => {
    const dialog = event.target;
    if (event.newState === 'open' && dialog instanceof HTMLDialogElement && dialog.open && dialog.matches(selector)) {
      emitOpen(dialog);
    }
  }, true);

  /* Touch scroll lock: older iOS Safari scrolls the page behind a modal despite html { overflow: hidden }.
     A swipe is cancelled unless some box between the finger and the dialog can still move that way. */
  const modal = selector + (CSS.supports('selector(:modal)') ? ':modal' : '[open]');
  // px from the touch point: iOS can drop the whole swipe when its first moves are cancelled
  const slop = 10;
  // px of vertical drift a landing finger may have; more than this would drag the page
  const verticalJitter = 3;
  // browser toolbars resize the visual viewport by less than this share; an on-screen keyboard takes far more
  const keyboardRatio = 0.75;
  let locked = false;
  let startPoint = null; // where a one-finger swipe began
  let lastPoint = null; // its previous position

  const touchPoint = (event) =>
    event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null;

  // delta > 0: the finger moves down or right, which scrolls towards the start of the box
  const canScroll = (box, vertical, delta) => {
    const style = getComputedStyle(box);
    if (!/auto|scroll/.test(vertical ? style.overflowY : style.overflowX)) return false;
    const range = vertical ? box.scrollHeight - box.clientHeight : box.scrollWidth - box.clientWidth;
    const start = !vertical && style.direction === 'rtl' ? -range : 0;
    const offset = (vertical ? box.scrollTop : box.scrollLeft) - start;
    // under 1px is rounding of fractional scroll positions, not room to move
    return (delta > 0 ? offset : range - offset) >= 1;
  };

  // a video's own timeline is dragged sideways
  const canMove = (boxes, vertical, delta) =>
    boxes.some((box) => (!vertical && box.matches('video[controls]')) || canScroll(box, vertical, delta));

  // the customer must be able to drag the page to reach what the keyboard covers
  const keyboardOpen = () => {
    const view = window.visualViewport;
    return Boolean(view && doc.activeElement?.matches('input, textarea, [contenteditable]')
      && view.height * view.scale < doc.documentElement.clientHeight * keyboardRatio);
  };

  // the backdrop reports the dialog as target; only the position tells it apart from the dialog's own box
  const isOutside = (dialog, { x, y }) => {
    const box = dialog.getBoundingClientRect();
    return x < box.left || x > box.right || y < box.top || y > box.bottom;
  };

  // gestures that belong to the control under the finger, not to scrolling
  const isDragControl = (target) => {
    const text = getSelection();
    return target.matches('input[type="range"]') || (!text.isCollapsed && text.containsNode(target, true));
  };

  const onTouchStart = (event) => {
    startPoint = touchPoint(event);
    lastPoint = startPoint;
  };

  const onTouchMove = (event) => {
    const from = lastPoint;
    lastPoint = touchPoint(event); // null with two fingers: pinch zoom is never blocked
    if (!from) startPoint = lastPoint; // one finger left after two: a new swipe starts here
    // a zoomed page must stay pannable
    if (!from || !lastPoint || !event.cancelable || window.visualViewport?.scale > 1.01 || keyboardOpen()) return;
    const path = event.composedPath().filter((node) => node instanceof Element);
    const depth = path.findIndex((node) => node.matches(selector));
    if (depth < 0 || isDragControl(path[0])) return;
    const dx = lastPoint.x - from.x;
    const dy = lastPoint.y - from.y;
    if (!dx && !dy) return;
    const vertical = Math.abs(dy) >= Math.abs(dx);
    // judged where the finger landed: a swipe that drifts into the panel is still a backdrop swipe
    const onBackdrop = depth === 0 && isOutside(path[0], startPoint);
    if (!onBackdrop) {
      const boxes = path.slice(0, depth + 1);
      if (canMove(boxes, vertical, vertical ? dy : dx)) return;
      // the direction is not settled yet: spare the swipe while the other axis could still take it
      const driftY = Math.abs(lastPoint.y - startPoint.y);
      const early = Math.hypot(lastPoint.x - startPoint.x, driftY) <= slop && (!vertical || driftY <= verticalJitter);
      if (early && (canMove(boxes, !vertical, 1) || canMove(boxes, !vertical, -1))) return;
    }
    event.preventDefault();
  };

  // a section reload can remove an open dialog without closing it: watched only while locked
  const removal = new MutationObserver(() => syncTouchLock());

  // the non-passive listener exists only while a modal overlay dialog is in the page
  const syncTouchLock = () => {
    if (locked === Boolean(doc.querySelector(modal))) return;
    locked = !locked;
    if (locked) {
      startPoint = null;
      lastPoint = null;
      // capture: a component that stops propagation must not hide a touch from the lock
      doc.addEventListener('touchstart', onTouchStart, { capture: true, passive: true });
      doc.addEventListener('touchmove', onTouchMove, { capture: true, passive: false });
      removal.observe(doc.documentElement, { subtree: true, childList: true });
    } else {
      doc.removeEventListener('touchstart', onTouchStart, { capture: true });
      doc.removeEventListener('touchmove', onTouchMove, { capture: true });
      removal.disconnect();
    }
  };

  // the open attribute covers command, showModal() and close(); older Safari fires no dialog toggle event
  new MutationObserver(syncTouchLock).observe(doc.documentElement, { subtree: true, attributeFilter: ['open'] });
  syncTouchLock();

  // dialog "close" does not bubble: capture on document (also covers Esc)
  doc.addEventListener('close', (event) => {
    const dialog = event.target;
    if (!(dialog instanceof HTMLDialogElement) || !dialog.matches(selector)) return;
    opened.delete(dialog);
    const before = doc.activeElement;
    const prevented = !emit(dialog, 'overlay:close');
    const after = doc.activeElement;
    // a handler that cancelled the event or moved focus itself keeps control of focus
    const back = prevented || (after !== before && !dialog.contains(after)) ? null : opener;
    const quiet = byPointer && !viaKey; // keyboard close (Esc, Enter/Space) keeps the default ring
    opener = null;
    moved = false;
    // WebKit settles focus (track/body) after the close event: restore on the next task unless the user moved on
    if (back) setTimeout(() => {
      if (moved || dialog.open || !back.isConnected) return;
      back.focus(quiet ? { focusVisible: false } : undefined); // no stray ring after a mouse open and mouse close
    });
  }, true);
})();
