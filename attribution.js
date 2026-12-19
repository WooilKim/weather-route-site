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

// Share landing (12/19): a visitor who came from a friend's share card or invite reads that first, and the button for their own
// phone comes first. Fixed strings only; nothing from the URL is written into the page.
const INVITE_LINES = {
  share_card: '친구가 날씨루트로 본 날씨를 보냈어요. 내 장소의 날씨도 이렇게 받아 보세요.',
  app_invite: '친구가 날씨루트를 추천했어요. 오늘 챙길 것을 아침에 먼저 알려 줘요.',
};

/** The line for a visit that came from a friend (share card or invite), or null. */
export function inviteLine(search) {
  const { source } = sourceFrom(search);
  return Object.hasOwn(INVITE_LINES, source) ? INVITE_LINES[source] : null;
}

/** 'android' | 'ios' from a user agent (iPadOS desktop mode reads as a Mac and gets no order), else null. */
export function platformOf(ua) {
  if (!ua) return null;
  if (/Android/i.test(ua)) return 'android';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'ios';
  return null;
}

/** Shows the invite line (`[data-invite]`) and moves the visitor's store link first in `[data-stores]`. */
export function applyLanding(doc, search, ua) {
  const line = inviteLine(search);
  const el = doc.querySelector('[data-invite]');
  if (line && el) { el.textContent = line; el.hidden = false; }
  const mine = platformOf(ua);
  const box = doc.querySelector('[data-stores]');
  if (!mine || !box) return;
  const links = [...box.querySelectorAll('a[data-store]')];
  const first = links.find((a) => a.getAttribute('data-store') === mine);
  if (first && links[0] !== first) box.insertBefore(first, links[0]);
}

if (typeof document !== 'undefined' && typeof location !== 'undefined') {
  applyAttribution(document, location.search);
  applyLanding(document, location.search, typeof navigator !== 'undefined' ? navigator.userAgent : '');
}
