/* Lazy-loads related products into every [data-product-recommendations] root. One module run serves all instances,
   including sections the theme editor adds or reloads. The root is hidden again on any failure or empty answer.
   With "recently viewed" on, it also records the product and turns the heading into two tabs: history lives in
   recently-viewed.js, tab behaviour in product-tabs.js; both are imported only after window load. */
const ROOT_SELECTOR = '[data-product-recommendations]';
const WRAPPER_SELECTOR = '.shopify-section';
const GRID_SELECTOR = '.product-recommendations__grid';
// Only the first section that offers the tab gets it: the recently viewed cards would repeat their ids in a second one.
const TABBED_SELECTOR = `${ROOT_SELECTOR}[data-tabs-src]`;
const LOAD_MARGIN = '100% 0px';

const instances = new Map();

// Every product page view counts, whether or not the shopper scrolls down to the section.
function recordView(root) {
  const { recentSrc, productId } = root.dataset;
  if (!recentSrc) return null;
  return import(recentSrc)
    .then((history) => {
      history.recordView(productId);
      return history;
    })
    .catch(() => null);
}

function insertCards(panel, row, cards) {
  // The cards come from a request that cannot know this section's columns: copy the image sizes before they load.
  cards.forEach((card) => card.querySelectorAll('img').forEach((image) => (image.sizes = panel.dataset.cardSizes)));
  row.querySelector('[data-row-list]').replaceChildren(...cards);
  panel.append(row);
}

async function showRecent({ root, panel, row, history, ids, signal }) {
  // A row already in place keeps its cards; a running request is not repeated.
  if (row.isConnected || panel.hasAttribute('data-busy')) return;
  const status = panel.querySelector('[data-pr-status]');
  // Not aria-busy: the live region sits inside the panel, and screen readers may skip messages in a busy region.
  panel.toggleAttribute('data-busy', true);
  // Two frames: the first callback runs before the paint, so only the second one is sure the unhidden live region
  // has been rendered empty. Screen readers may miss text that arrives together with its region.
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  if (signal.aborted) return;
  status.textContent = status.dataset.loading;
  let message = '';
  try {
    const cards = await history.fetchCards(root.dataset.recentUrl, ids, signal);
    if (cards.length) insertCards(panel, row, cards);
    else message = status.dataset.empty;
  } catch {
    if (signal.aborted) return;
    message = status.dataset.error;
  }
  panel.toggleAttribute('data-busy', false);
  status.textContent = message;
}

function insertTabs(root) {
  const tabsTemplate = root.querySelector('template[data-pr-tabs]');
  const recentTemplate = root.querySelector('template[data-pr-recent]');
  const tablist = tabsTemplate.content.firstElementChild;
  const panel = recentTemplate.content.firstElementChild;
  // The row stays out of the page until its items exist: <scroll-row> gives up on an empty list.
  const row = panel.querySelector('scroll-row');
  row.remove();
  tabsTemplate.replaceWith(tabsTemplate.content);
  recentTemplate.replaceWith(recentTemplate.content);
  // The tabs replace the heading on screen; the h2 stays for the document outline.
  // A heading with a link or button stays visible above the tabs: hidden, it would take focus nobody can see.
  const header = root.querySelector('[data-pr-header]');
  if (!header.querySelector('a[href], button')) header.classList.add('visually-hidden');
  return { tablist, panel, row };
}

async function addTabs(root, signal, history) {
  if (!history || root !== document.querySelector(TABBED_SELECTOR)) return;
  const ids = history.viewedBefore(root.dataset.productId);
  if (!ids.length) return;
  const { connectTabs } = await import(root.dataset.tabsSrc);
  if (signal.aborted) return;
  const { tablist, panel, row } = insertTabs(root);
  connectTabs(tablist, { signal });
  tablist.addEventListener('product-tabs:select', ({ detail }) => {
    if (detail.name === 'recent') showRecent({ root, panel, row, history, ids, signal });
  }, { signal });
}

async function load(root, signal, historyReady) {
  try {
    const response = await fetch(root.dataset.url, { signal });
    const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
    const source = doc.getElementById(root.id);
    if (!source?.querySelector(GRID_SELECTOR)) throw 0;
    root.replaceChildren(...source.childNodes);
    // Inserted <script> tags do not run: load the card and row behaviour (same URLs as the page tags, each runs once).
    // A failure is swallowed: the cards are already inserted and must stay visible.
    const { productCardSrc, scrollRowSrc } = root.dataset;
    await Promise.all([productCardSrc, scrollRowSrc].map((src) => import(src).catch(() => {})));
  } catch {
    // Error page (404/422 has no grid), empty answer or network error all land here. Unload abort changes nothing.
    if (!signal.aborted) root.hidden = true;
    return;
  }
  // The tabs are an extra: any failure leaves the heading and the recommendations as they are.
  await addTabs(root, signal, await historyReady).catch(() => {});
}

function observeThenLoad(root, signal) {
  const historyReady = recordView(root);
  // Watch the section wrapper, not the root: the root can be hidden later (failure) and a hidden element has no box to observe.
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      load(root, signal, historyReady);
    },
    { rootMargin: LOAD_MARGIN }
  );
  observer.observe(root.closest(WRAPPER_SELECTOR));
  signal.onabort = () => observer.disconnect();
}

function start(root) {
  if (instances.has(root)) return;
  const controller = new AbortController();
  const { signal } = controller;
  instances.set(root, controller);
  // Observing only after window load keeps the request behind the LCP, even when the section starts inside the margin.
  if (document.readyState === 'complete') observeThenLoad(root, signal);
  else window.addEventListener('load', () => observeThenLoad(root, signal), { once: true, signal });
}

function stop(root) {
  instances.get(root)?.abort();
  instances.delete(root);
}

const eachRoot = (scope, callback) => scope.querySelectorAll(ROOT_SELECTOR).forEach(callback);

eachRoot(document, start);
document.addEventListener('shopify:section:load', (event) => eachRoot(event.target, start));
document.addEventListener('shopify:section:unload', (event) => eachRoot(event.target, stop));
