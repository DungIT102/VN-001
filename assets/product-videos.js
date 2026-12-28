/* product-videos: the player of the "See it in action" dialog. A click copies the <template> of one video into the stage
   (nothing is requested before that); switching or closing unloads it. Opening, closing and focus belong to overlay-dialog.
   No arrow keys here: they seek inside the video. */
class ProductVideos extends HTMLElement {
  connectedCallback() {
    this.controller = new AbortController();
    const { signal } = this.controller;
    this.addEventListener('click', (event) => this.onClick(event), { signal });
    // The thumbnail row has no size until the dialog is shown
    this.addEventListener('overlay:open', () => this.revealThumb(), { signal });
    // One microtask later: removing a focused player during the event would make overlay-dialog skip the focus return
    this.addEventListener('overlay:close', () => queueMicrotask(() => this.unload()), { signal });
    // Opened by its command button before this script arrived: the pressed thumbnail is unknown, so start at the first
    if (this.querySelector('dialog[open]')) {
      this.open(1);
      this.revealThumb();
    }
  }

  disconnectedCallback() {
    this.controller.abort();
    this.unload();
  }

  get total() {
    return this.querySelectorAll('template[data-video-index]').length;
  }

  onClick(event) {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.matches('[data-video-prev]')) this.change(this.index - 1);
    else if (button.matches('[data-video-next]')) this.change(this.index + 1);
    else if (button.matches('[data-video-thumb]')) this.change(Number(button.dataset.index));
    else if (button.matches('[commandfor][data-index]')) this.open(Number(button.dataset.index));
  }

  // Runs inside the click, before the dialog shows: play() still counts as the customer's action
  open(index) {
    const status = this.querySelector('[data-video-status]');
    if (status) status.textContent = '';
    this.load(index);
  }

  // Previous, next and thumbnails: wraps around and announces the new position
  change(index) {
    const total = this.total;
    // NaN: previous or next before any video was loaded
    const wrapped = Number.isNaN(index) ? 1 : ((index - 1 + total) % total) + 1;
    if (wrapped === this.index) return;
    this.load(wrapped);
    this.revealThumb();
    const status = this.querySelector('[data-video-status]');
    if (status) status.textContent = status.dataset.label.replace('[index]', wrapped).replace('[total]', total);
  }

  load(index) {
    const stage = this.querySelector('[data-video-stage]');
    const template = this.querySelector(`template[data-video-index="${index}"]`);
    if (!stage || !template) return;
    this.unload();
    this.index = index;
    this.markThumb();
    const content = document.importNode(template.content, true);
    const video = content.querySelector('video');
    if (!video) return;
    // The attribute comes from the theme setting; a clone can ignore it, so copy it to the property
    video.muted = video.defaultMuted;
    stage.append(content);
    // With reduced motion the video waits on its poster; a refused play() leaves the native controls to the customer
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) video.play().catch(() => {});
  }

  // Dropping the sources and calling load() stops the download, pause() alone does not
  unload() {
    const video = this.querySelector('[data-video-stage] video');
    if (!video) return;
    video.pause();
    video.querySelectorAll('source').forEach((source) => source.remove());
    video.removeAttribute('src');
    video.load();
    video.remove();
  }

  markThumb() {
    this.querySelectorAll('[data-video-thumb]').forEach((thumb) => {
      if (Number(thumb.dataset.index) === this.index) thumb.setAttribute('aria-current', 'true');
      else thumb.removeAttribute('aria-current');
    });
  }

  // Scrolls only the thumbnail row (scrollIntoView could move the page too)
  revealThumb() {
    const thumb = this.querySelector('[data-video-thumb][aria-current="true"]');
    const row = thumb?.closest('ul');
    if (!row) return;
    const rowBox = row.getBoundingClientRect();
    const thumbBox = thumb.getBoundingClientRect();
    row.scrollBy({ left: thumbBox.left + thumbBox.width / 2 - (rowBox.left + rowBox.width / 2) });
  }
}

if (!customElements.get('product-videos')) customElements.define('product-videos', ProductVideos);
