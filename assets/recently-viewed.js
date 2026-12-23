/* recently-viewed: the product ids this browser has opened (localStorage only, newest first) and their cards.
   Once the customer privacy API refuses preferences, storage is not read or written and the old history is removed;
   blocked or broken storage reads as empty.
   Public: recordView(id), viewedBefore(currentId), fetchCards(searchUrl, ids, signal). */
const STORAGE_KEY = 'recently-viewed';
const MAX_SHOWN = 10;
const MAX_STORED = MAX_SHOWN + 1; // the product on screen is stored too, but never shown
const ID_PATTERN = /^\d+$/; // ids go into a search query: anything else is dropped

const isAllowed = () => window.Shopify?.customerPrivacy?.preferencesProcessingAllowed?.() !== false;

// Returns true when preferences are refused, after removing whatever was stored before the refusal.
function forgetIfRefused() {
  if (isAllowed()) return false;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage blocked: there is nothing to remove.
  }
  return true;
}

// The shopper can refuse while the page is open. A module runs once, so this listener is added once.
document.addEventListener('visitorConsentCollected', forgetIfRefused);

function readHistory() {
  if (!isAllowed()) return [];
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!Array.isArray(stored)) return [];
    return stored.filter((id) => typeof id === 'string' && ID_PATTERN.test(id)).slice(0, MAX_STORED);
  } catch {
    return [];
  }
}

export function recordView(productId) {
  if (forgetIfRefused() || !ID_PATTERN.test(productId)) return;
  const ids = [productId, ...readHistory().filter((id) => id !== productId)].slice(0, MAX_STORED);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Storage blocked or full: there is simply no history.
  }
}

export const viewedBefore = (currentId) => readHistory().filter((id) => id !== currentId).slice(0, MAX_SHOWN);

/* One search request for all ids. Resolves with the <li> cards in the order of `ids` (unknown products are absent);
   rejects on a network error, an HTTP error or an answer that is not the section. */
export async function fetchCards(searchUrl, ids, signal) {
  const url = new URL(searchUrl, location.href);
  url.searchParams.set('q', ids.map((id) => `id:${id}`).join(' OR '));
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`recently-viewed: HTTP ${response.status}`);
  const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
  const section = doc.querySelector('.shopify-section');
  if (!section) throw new Error('recently-viewed: no section in the answer');
  const cards = new Map([...section.querySelectorAll('li[data-product-id]')].map((card) => [card.dataset.productId, card]));
  return ids.map((id) => cards.get(id)).filter(Boolean);
}
