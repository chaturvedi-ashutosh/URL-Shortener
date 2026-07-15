// In dev (npm run dev), Vite's proxy forwards /api to the backend, so an
// empty BASE works. In Docker, the frontend is built into static files and
// served by nginx, which has no idea what "/api" means — so we point
// directly at the backend's exposed port instead.
export const BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export async function createShortUrl({ longUrl, customSlug, expiresInDays }) {
  const res = await fetch(`${BASE}/api/shorten`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ longUrl, customSlug: customSlug || undefined, expiresInDays: expiresInDays || undefined }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to shorten URL');
  return data;
}

export async function fetchUrls() {
  const res = await fetch(`${BASE}/api/urls`);
  if (!res.ok) throw new Error('Failed to fetch URLs');
  return res.json();
}

export async function fetchAnalytics(slug) {
  const res = await fetch(`${BASE}/api/analytics/${slug}`);
  if (!res.ok) throw new Error('Failed to fetch analytics');
  return res.json();
}
