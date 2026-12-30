/* product-tabs: ARIA tabs with automatic activation; connectTabs(tablist, { signal }) and aborting the signal removes every listener.
   Fires product-tabs:select (bubbles, detail name from data-pr-tab) on every activation, even a press on the already selected tab. */
const TAB_SELECTOR = '[role="tab"]';
const ARROW_STEPS = { ArrowLeft: -1, ArrowRight: 1 };

const panelOf = (tab) => document.getElementById(tab.getAttribute('aria-controls'));

function select(tablist, selected) {
  tablist.querySelectorAll(TAB_SELECTOR).forEach((tab) => {
    const isSelected = tab === selected;
    tab.setAttribute('aria-selected', String(isSelected));
    tab.tabIndex = isSelected ? 0 : -1;
    panelOf(tab).hidden = !isSelected;
  });
  tablist.dispatchEvent(new CustomEvent('product-tabs:select', { bubbles: true, detail: { name: selected.dataset.prTab } }));
}

// Scrolls the tab row only: scrollIntoView would move the page too.
function reveal(tablist, tab) {
  const row = tablist.getBoundingClientRect();
  const own = tab.getBoundingClientRect();
  const inset = parseFloat(getComputedStyle(tablist).paddingLeft);
  if (own.left < row.left + inset) tablist.scrollBy({ left: own.left - row.left - inset });
  else if (own.right > row.right - inset) tablist.scrollBy({ left: own.right - row.right + inset });
}

function keyTarget(tablist, key, current) {
  const tabs = [...tablist.querySelectorAll(TAB_SELECTOR)];
  if (key === 'Home') return tabs[0];
  if (key === 'End') return tabs.at(-1);
  if (!(key in ARROW_STEPS)) return null;
  const step = getComputedStyle(tablist).direction === 'rtl' ? -ARROW_STEPS[key] : ARROW_STEPS[key];
  return tabs[(tabs.indexOf(current) + step + tabs.length) % tabs.length];
}

function activate(tablist, tab) {
  select(tablist, tab);
  reveal(tablist, tab);
}

export function connectTabs(tablist, { signal }) {
  tablist.querySelectorAll(TAB_SELECTOR).forEach((tab) => {
    panelOf(tab).setAttribute('role', 'tabpanel');
    panelOf(tab).setAttribute('aria-labelledby', tab.id);
  });

  tablist.addEventListener('click', (event) => {
    const tab = event.target.closest(TAB_SELECTOR);
    if (tab) activate(tablist, tab);
  }, { signal });

  tablist.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const tab = keyTarget(tablist, event.key, event.target.closest(TAB_SELECTOR));
    if (!tab) return;
    event.preventDefault();
    tab.focus({ preventScroll: true });
    activate(tablist, tab);
  }, { signal });
}
