/* localization-search: filters the country/language list of the localization dialog. */
const strip = (text) =>
  text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').trim();
const all = (root, name) => root.querySelectorAll('[data-localization-search-' + name + ']');

class LocalizationSearch extends HTMLElement {
  connectedCallback() {
    this.abort = new AbortController();
    const opts = { signal: this.abort.signal };
    this.input = all(this, 'input')[0];
    all(this, 'field')[0].hidden = false;
    // autofocus: showModal() focuses the box; touch keeps focus on the close button (no keyboard pop-up)
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) this.input.autofocus = true;
    this.input.addEventListener('input', () => this.filter(), opts);
    this.closest('dialog').addEventListener('overlay:close', () => {
      this.input.value = '';
      if (this.rows) this.filter();
    }, opts);
  }

  disconnectedCallback() {
    this.abort.abort();
  }

  filter() {
    // row text is read on first typing, not at load
    this.rows ||= [...all(this, 'item')].map((item) => [item, strip(item.textContent)]);
    const query = strip(this.input.value);
    let count = 0;
    for (const [item, text] of this.rows) {
      item.hidden = !text.includes(query);
      if (!item.hidden) count++;
    }
    for (const group of all(this, 'group')) group.hidden = !group.querySelector('li:not([hidden])');
    const { noResults, results } = this.dataset;
    all(this, 'status')[0].textContent = query ? (count ? results.replace('[total]', count) : noResults) : '';
    // markup puts this element directly inside the dialog's scroll area; scrollIntoView() would also move the page
    this.parentElement.scrollTop = 0;
  }
}

if (!customElements.get('localization-search')) customElements.define('localization-search', LocalizationSearch);
