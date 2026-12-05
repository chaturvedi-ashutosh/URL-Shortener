import { useEffect, useState } from 'react';
import { fetchUrls, BASE } from '../api/urlApi';
import AnalyticsPanel from './AnalyticsPanel';

export default function LinkList({ refreshKey }) {
  const [urls, setUrls] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedSlug, setSelectedSlug] = useState(null);
  const [copiedSlug, setCopiedSlug] = useState(null);

  const copyLink = async (slug) => {
    try {
      await navigator.clipboard.writeText(`${BASE}/${slug}`);
      setCopiedSlug(slug);
      window.setTimeout(() => setCopiedSlug(null), 1500);
    } catch {
      setError('Could not access the clipboard. Try copying the link from its destination.');
    }
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    fetchUrls().then((data) => { if (active) setUrls(data); }).catch((err) => { if (active) setError(err.message); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [refreshKey]);

  return (
    <section className="card links-card" aria-labelledby="links-heading">
      <div className="section-heading links-heading">
        <div><p className="eyebrow">YOUR WORKSPACE</p><h2 id="links-heading">Your links <span className="count-badge">{urls.length}</span></h2></div>
        {urls.length > 0 && <span className="muted heading-note">Manage and track your links</span>}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {loading ? <div className="loading-state"><span className="spinner" aria-hidden="true" />Loading your links…</div> : urls.length === 0 && !error ? (
        <div className="empty-state"><span className="empty-icon" aria-hidden="true">↗</span><h3>Your next great link starts here</h3><p>Paste a long URL above to create a short, shareable link. Your links and performance will show up here.</p></div>
      ) : (
        <div className="table-wrap"><table>
          <thead><tr><th>SHORT LINK</th><th>DESTINATION</th><th>CLICKS</th><th>CREATED</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>{urls.map((u) => (
            <tr key={u.slug}>
              <td data-label="Short link"><a className="slug-link" href={`${BASE}/${u.slug}`} target="_blank" rel="noreferrer"><code>{u.slug}</code><span aria-hidden="true">↗</span></a></td>
              <td data-label="Destination" className="destination-cell"><a className="destination-link" href={u.longUrl} target="_blank" rel="noreferrer" title={u.longUrl}>{u.longUrl}</a></td>
              <td data-label="Clicks"><span className="click-badge">{u.clickCount}</span></td>
              <td data-label="Created" className="date-cell">{new Date(u.createdAt).toLocaleDateString()}</td>
              <td data-label="Actions"><div className="actions"><button className="secondary-button" type="button" onClick={() => copyLink(u.slug)} aria-label={`Copy short link ${u.slug}`}>{copiedSlug === u.slug ? 'Copied!' : 'Copy'}</button><button className="text-button" type="button" onClick={() => setSelectedSlug(u.slug)} aria-label={`View analytics for ${u.slug}`}>Analytics <span aria-hidden="true">→</span></button></div></td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
      {selectedSlug && <AnalyticsPanel slug={selectedSlug} onClose={() => setSelectedSlug(null)} />}
    </section>
  );
}
