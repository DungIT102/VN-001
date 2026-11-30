/* overlay-dialog: fallback for Invoker Commands, backdrop click, overlay:open / overlay:close events.
   Delegated on document: no per-instance state, survives section reloads. */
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
