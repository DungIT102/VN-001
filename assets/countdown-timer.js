/* <countdown-timer>: dem nguoc den moc `data-end` (shop, epoch giay) hoac `data-local` (local, YYYY-MM-DDTHH:MM). */
if (!customElements.get('countdown-timer')) {
  customElements.define(
    'countdown-timer',
    class extends HTMLElement {
      connectedCallback() {
        this.abort = new AbortController();
        const { signal } = this.abort;
        const { tz, end, local } = this.dataset;
        let endMs = NaN;
        if (tz === 'shop') {
          endMs = Number(end) * 1000;
        } else {
          const p = (local || '').match(/\d+/g);
          if (p && p.length >= 5) endMs = new Date(+p[0], p[1] - 1, +p[2], +p[3], +p[4]).getTime();
        }
        this.endMs = endMs;
        this.cells = {};
        for (const unit of ['days', 'hours', 'minutes', 'seconds']) {
          this.cells[unit] = this.querySelector(`[data-unit="${unit}"]`);
        }
        this.toggle = this.querySelector('.countdown-timer__toggle');
        this.paused = this.toggle?.getAttribute('aria-pressed') === 'true';
        if (Number.isNaN(endMs)) return;

        this.toggle?.addEventListener(
          'click',
          () => {
            this.paused = !this.paused;
            this.toggle.setAttribute('aria-pressed', this.paused);
            this.paused ? this.stop() : this.tick();
          },
          { signal }
        );
        document.addEventListener(
          'visibilitychange',
          () => (document.hidden ? this.stop() : this.paused || this.tick()),
          { signal }
        );
        if (endMs <= Date.now() || (!document.hidden && !this.paused)) this.tick();
      }

      disconnectedCallback() {
        this.abort?.abort();
        this.stop();
      }

      stop() {
        clearTimeout(this.timer);
        this.timer = 0;
      }

      tick() {
        this.stop();
        const now = Date.now();
        const left = Math.max(0, Math.floor((this.endMs - now) / 1000));
        const values = {
          days: Math.min(99, Math.floor(left / 86400)),
          hours: Math.floor((left % 86400) / 3600),
          minutes: Math.floor((left % 3600) / 60),
          seconds: left % 60,
        };
        for (const unit in values) {
          const cell = this.cells[unit];
          const text = String(values[unit]).padStart(2, '0');
          if (cell && cell.textContent !== text) cell.textContent = text;
        }
        if (left > 0) return (this.timer = setTimeout(() => this.tick(), 1005 - (now % 1000)));
        const mode = this.dataset.expiry;
        const el = mode === 'hide_timer' ? this : mode === 'hide_section' && !window.Shopify?.designMode && this.closest('.countdown-timer');
        if (el) {
          // AbortController exposes a `signal` getter, so passing it as the options object removes the listener on disconnect; hiding waits for focus to leave (WCAG 2.4.3).
          el.contains(document.activeElement)
            ? el.addEventListener('focusout', (e) => el.contains(e.relatedTarget) || (el.hidden = true), this.abort)
            : (el.hidden = true);
        }
      }
    }
  );
}
