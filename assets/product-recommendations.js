/* Lazy-loads related products into every [data-product-recommendations] root. One module run serves all instances,
   including sections the theme editor adds or reloads. The root stays [hidden] on any failure or empty answer. */
const ROOT_SELECTOR = '[data-product-recommendations]';
const WRAPPER_SELECTOR = '.shopify-section';
const GRID_SELECTOR = '.product-recommendations__grid';
const LOAD_MARGIN = '100% 0px';

const instances = new Map();

async function load(root, signal) {
  try {
    const response = await fetch(root.dataset.url, { signal });
    if (!response.ok) return;
    const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
    const source = doc.getElementById(root.id);
    if (!source?.querySelector(GRID_SELECTOR)) return;
    root.replaceChildren(...source.childNodes);
    root.hidden = false;
    // Inserted <script> tags do not run: load the shared card behaviour (same URL as the product page, runs once).
    await import(root.dataset.productCardSrc);
  } catch {
    /* Network, abort or import failure: nothing to show, keep the current state. */
  }
}

function observeThenLoad(root, signal) {
  // A [hidden] root has no box, so watch its section wrapper (it keeps a box even at height 0).
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      load(root, signal);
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
