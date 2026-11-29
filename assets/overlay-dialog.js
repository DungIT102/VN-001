/* overlay-dialog: fallback for Invoker Commands, backdrop click, overlay:open / overlay:close events.
   Delegated on document: no per-instance state, survives section reloads. */
(() => {
  const doc = document;
  const hasCommand = 'command' in HTMLButtonElement.prototype;
  const selector = 'dialog[data-overlay-dialog]';
  let opener = null;
  let downOnBackdrop = false;
  const opened = new WeakSet(); // dialogs whose current open already emitted overlay:open

  const emit = (dialog, type) =>
    dialog.dispatchEvent(new CustomEvent(type, { bubbles: true, detail: { id: dialog.id } }));

  const emitOpen = (dialog) => {
    if (opened.has(dialog)) return;
    opened.add(dialog);
    emit(dialog, 'overlay:open');
  };

  doc.addEventListener('click', (event) => {
    const target = event.target;
    const onBackdrop = downOnBackdrop;
    downOnBackdrop = false;
    if (!(target instanceof Element)) return;

    if (target.matches(selector)) {
      // the panel fills the dialog, so a click whose target is the dialog itself hit the backdrop
      if (onBackdrop) target.close();
      return;
    }
    if (hasCommand) return;

    const button = target.closest('[commandfor]');
    const command = button && button.getAttribute('command');
    if (command !== 'show-modal' && command !== 'close') return;
    const dialog = doc.getElementById(button.getAttribute('commandfor'));
    if (!dialog || !dialog.matches(selector)) return;

    if (command === 'show-modal') {
      if (!dialog.open) {
        opener = button;
        dialog.showModal();
        emitOpen(dialog); // no native command: toggle may be late or missing
      }
    } else if (dialog.open) {
      dialog.close();
    }
  });

  doc.addEventListener('pointerdown', (event) => {
    downOnBackdrop = event.target instanceof Element && event.target.matches(selector);
  });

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
    emit(dialog, 'overlay:close');
    const back = opener;
    opener = null;
    // WebKit may settle focus after the close event: restore on the next task
    if (back) setTimeout(() => {
      const active = doc.activeElement;
      if (!active || active.tabIndex < 0 || dialog.contains(active)) back.focus();
    });
  }, true);
})();
