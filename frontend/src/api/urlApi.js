export const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '');

export function getShortUrl(slug) {
  return `${BASE}/${encodeURIComponent(slug)}`;
}

async function request(path, errorMessage, options) {
  let response;
  try {
    response = await fetch(`${BASE}${path}`, options);
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('Could not reach the link service. Try again in a moment.');
  }

  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) throw new Error(data?.error || errorMessage);
  return data;
}

export async function createShortUrl({ longUrl, customSlug, expiresInDays }) {
  const data = await request('/api/shorten', 'Could not create the short link.', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ longUrl, customSlug: customSlug || undefined, expiresInDays: expiresInDays || undefined }),
  });

  // Retain the redirect domain set by the server and encode raw aliases as a path segment.
  if (data.shortUrl.endsWith(`/${data.slug}`)) {
    data.shortUrl = data.shortUrl.slice(0, -data.slug.length) + encodeURIComponent(data.slug);
  }

  return data;
}

export function fetchUrls(signal) {
  return request('/api/urls', 'Could not load your links.', { signal });
}

export function fetchAnalytics(slug, signal) {
  return request(`/api/analytics/${encodeURIComponent(slug)}`, 'Could not load analytics for this link.', { signal });
}
