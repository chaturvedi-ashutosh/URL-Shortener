import { useState } from 'react';
import { createShortUrl } from '../api/urlApi';

export default function CreateLink({ onCreated }) {
  const [longUrl, setLongUrl] = useState('');
  const [customSlug, setCustomSlug] = useState('');
  const [expiresInDays, setExpiresInDays] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setResult(null);
    setLoading(true);
    try {
      const data = await createShortUrl({ longUrl, customSlug, expiresInDays });
      setResult(data);
      setLongUrl('');
      setCustomSlug('');
      setExpiresInDays('');
      onCreated?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const copyResult = async () => {
    try {
      await navigator.clipboard.writeText(result.shortUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setError('Could not access the clipboard. Select and copy the link instead.');
    }
  };

  return (
    <section className="card create-card" aria-labelledby="create-heading">
      <div className="section-heading">
        <div><p className="eyebrow">GET STARTED</p><h2 id="create-heading">Shorten a link</h2></div>
        <span className="heading-icon" aria-hidden="true">↗</span>
      </div>
      <form onSubmit={handleSubmit}>
        <label className="field-label" htmlFor="long-url">Destination URL</label>
        <input id="long-url" className="url-input" type="url" placeholder="https://example.com/your/long/link" value={longUrl} onChange={(e) => setLongUrl(e.target.value)} required />
        <div className="row">
          <div className="field"><label className="field-label" htmlFor="custom-slug">Custom alias <span>(optional)</span></label><input id="custom-slug" type="text" placeholder="my-link" value={customSlug} onChange={(e) => setCustomSlug(e.target.value)} /></div>
          <div className="field"><label className="field-label" htmlFor="expires-days">Expires after <span>(optional)</span></label><div className="input-suffix"><input id="expires-days" type="number" placeholder="30" value={expiresInDays} onChange={(e) => setExpiresInDays(e.target.value)} min="1" /><span>days</span></div></div>
        </div>
        <button className="primary-button" type="submit" disabled={loading}>{loading ? <><span className="spinner" aria-hidden="true" />Creating link…</> : <>Create short link <span aria-hidden="true">→</span></>}</button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
      {result && <div className="result" role="status"><span className="result-check" aria-hidden="true">✓</span><div className="result-content"><span className="result-label">Your link is ready</span><a href={result.shortUrl} target="_blank" rel="noreferrer">{result.shortUrl}</a></div><button className="secondary-button result-copy" type="button" onClick={copyResult}>{copied ? 'Copied!' : 'Copy link'}</button></div>}
    </section>
  );
}
