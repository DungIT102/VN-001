/* carousel-slider: prev/next/dots/keys over a scroll-snap track, loops around.
   Axis comes from the computed scroll-snap-type (CSS decides), read on connect and when 48em flips.
   Layout is read only inside go(); IntersectionObserver callbacks read no layout.
   Hooks for state code (autoplay): this.go(index, behavior), this.index, this.slides, this.signal. */
if (!customElements.get('carousel-slider')) {
  customElements.define('carousel-slider', class CarouselSlider extends HTMLElement {
    connectedCallback() {
      const track = this.querySelector('.carousel__track');
      this.track = track;
      this.slides = Array.from(this.querySelectorAll('.carousel__slide'));
      this.dots = Array.from(this.querySelectorAll('.carousel__dot'));
      this.index = 0;
      this.dotIndex = -1;
      if (!track || this.slides.length < 2) return;

      const abort = (this.abort = new AbortController());
      const signal = (this.signal = abort.signal);
      const on = (el, type, fn, opts) => el && el.addEventListener(type, fn, { signal, ...opts });

      this.readAxis();
      const wide = matchMedia('(min-width: 48em)');
      on(wide, 'change', () => this.readAxis());
      this.motion = matchMedia('(prefers-reduced-motion: reduce)');

      on(this.querySelector('.carousel__prev'), 'click', () => this.go(this.index - 1));
      on(this.querySelector('.carousel__next'), 'click', () => this.go(this.index + 1));
      this.dots.forEach((dot, i) => on(dot, 'click', () => this.go(i)));
      on(this, 'keydown', (event) => this.onKey(event));

      this.observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (entry.intersectionRatio >= 0.6) this.show(this.slides.indexOf(entry.target));
        }
      }, { root: track, threshold: 0.6 });
      this.slides.forEach((slide) => this.observer.observe(slide));
    }

    disconnectedCallback() {
      if (this.abort) this.abort.abort();
      if (this.observer) this.observer.disconnect();
      this.abort = this.observer = null;
    }

    readAxis() {
      const style = getComputedStyle(this.track);
      this.isVertical = style.scrollSnapType.startsWith('y');
      this.isRtl = style.direction === 'rtl';
    }

    show(index) {
      if (index < 0 || index === this.dotIndex) return;
      this.index = this.dotIndex = index;
      this.dots.forEach((dot, i) => dot.setAttribute('aria-current', i === index ? 'true' : 'false'));
    }

    go(index, behavior) {
      const count = this.slides.length;
      const slide = this.slides[((index % count) + count) % count];
      const track = this.track;
      if (!slide || !track) return;
      this.show(this.slides.indexOf(slide));
      // offsetParent is .carousel, not the track: subtract the track offset
      const top = slide.offsetTop - track.offsetTop;
      let left = slide.offsetLeft - track.offsetLeft;
      if (this.isRtl) left -= track.scrollWidth - track.clientWidth;
      track.scrollTo({
        [this.isVertical ? 'top' : 'left']: this.isVertical ? top : left,
        behavior: behavior || (this.motion.matches ? 'instant' : 'smooth'),
      });
    }

    onKey(event) {
      const target = event.target;
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (target.closest && target.closest('input, textarea, select, [contenteditable]')) return;
      const keys = this.isVertical ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight'];
      let step = keys.indexOf(event.key);
      if (step < 0) return;
      step = step ? 1 : -1;
      if (this.isRtl && !this.isVertical) step = -step;
      event.preventDefault();
      this.go(this.index + step);
    }
  });
}
