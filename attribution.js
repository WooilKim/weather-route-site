// Growth (acquisition brief 1): installs that come through the site keep where the visitor came from. `?utm_source=app_invite`
// (the app's invite message) or `trip_share` goes on to Google Play as the install referrer and to the App Store as the
// campaign token `ct`. Anything unexpected falls back to the site's own source. No cookies, nothing stored.
export const DEFAULT_SOURCE = 'weatherroute_site';
const SAFE = /^[a-z0-9_]{1,40}$/;

/** The source and medium from a query string ("?utm_source=app_invite&utm_medium=share"); unsafe values are dropped. */
export function sourceFrom(search) {
  const q = new URLSearchParams(search || '');
  const source = q.get('utm_source');
  const medium = q.get('utm_medium');
  return { source: source && SAFE.test(source) ? source : DEFAULT_SOURCE, medium: medium && SAFE.test(medium) ? medium : 'web' };
}

/** The store URLs for that source. */
export function storeLinks({ source, medium }) {
  return {
    play: `https://play.google.com/store/apps/details?id=com.wooil.weather&referrer=${encodeURIComponent(`utm_source=${source}&utm_medium=${medium}`)}`,
    appStore: `https://apps.apple.com/app/id6840640886?pt=129419990&ct=${source}&mt=8`,
  };
}

/**
 * Rewrites the page's store links (`data-store="android" | "ios"`) when the visit came with its own utm_source; otherwise the
 * links keep the page's static source (index: weatherroute_site, use-case pages: site_<page>).
 */
export function applyAttribution(doc, search) {
  const from = sourceFrom(search);
  if (!new URLSearchParams(search || '').get('utm_source') || from.source === DEFAULT_SOURCE) return;
  const links = storeLinks(from);
  for (const a of doc.querySelectorAll('a[data-store]')) {
    const s = a.getAttribute('data-store');
    if (s === 'android') a.setAttribute('href', links.play);
    else if (s === 'ios') a.setAttribute('href', links.appStore);
  }
}

if (typeof document !== 'undefined' && typeof location !== 'undefined') applyAttribution(document, location.search);
