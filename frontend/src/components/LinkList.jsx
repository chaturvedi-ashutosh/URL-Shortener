import { useEffect, useState } from 'react';
import { fetchUrls, BASE } from '../api/urlApi';
import AnalyticsPanel from './AnalyticsPanel';

export default function LinkList({ refreshKey }) {
  const [urls, setUrls] = useState([]);
  const [error, setError] = useState('');
  const [selectedSlug, setSelectedSlug] = useState(null);
  const [copiedSlug, setCopiedSlug] = useState(null);

  const copyLink = async (slug) => {
    await navigator.clipboard.writeText(`${BASE}/${slug}`);
    setCopiedSlug(slug);
    setTimeout(() => setCopiedSlug(null), 1500);
  };

  const load = () => {
    fetchUrls().then(setUrls).catch((err) => setError(err.message));
  };

  useEffect(load, [refreshKey]);

  if (error) return <p className="error">{error}</p>;

  return (
    <div className="card">
      <h2>Your links</h2>
      {urls.length === 0 && <p className="muted">No links yet — create one above.</p>}
      <table>
        <thead>
          <tr><th>Slug</th><th>Destination</th><th>Clicks</th><th>Created</th><th></th></tr>
        </thead>
        <tbody>
          {urls.map((u) => (
            <tr key={u.slug}>
              <td>
                <a href={`${BASE}/${u.slug}`} target="_blank" rel="noreferrer">
                  <code>{u.slug}</code>
                </a>
              </td>
              <td className="truncate">{u.longUrl}</td>
              <td>{u.clickCount}</td>
              <td>{new Date(u.createdAt).toLocaleDateString()}</td>
              <td className="actions">
                <button onClick={() => copyLink(u.slug)}>
                  {copiedSlug === u.slug ? 'Copied!' : 'Copy'}
                </button>
                <button onClick={() => setSelectedSlug(u.slug)}>Analytics</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {selectedSlug && (
        <AnalyticsPanel slug={selectedSlug} onClose={() => setSelectedSlug(null)} />
      )}
    </div>
  );
}
