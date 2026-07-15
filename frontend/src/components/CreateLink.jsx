import { useState } from 'react';
import { createShortUrl } from '../api/urlApi';

export default function CreateLink({ onCreated }) {
  const [longUrl, setLongUrl] = useState('');
  const [customSlug, setCustomSlug] = useState('');
  const [expiresInDays, setExpiresInDays] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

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

  return (
    <div className="card">
      <h2>Shorten a link</h2>
      <form onSubmit={handleSubmit}>
        <input
          type="url"
          placeholder="https://example.com/very/long/path"
          value={longUrl}
          onChange={(e) => setLongUrl(e.target.value)}
          required
        />
        <div className="row">
          <input
            type="text"
            placeholder="custom slug (optional)"
            value={customSlug}
            onChange={(e) => setCustomSlug(e.target.value)}
          />
          <input
            type="number"
            placeholder="expires in days (optional)"
            value={expiresInDays}
            onChange={(e) => setExpiresInDays(e.target.value)}
            min="1"
          />
        </div>
        <button type="submit" disabled={loading}>
          {loading ? 'Shortening…' : 'Shorten'}
        </button>
      </form>

      {error && <p className="error">{error}</p>}
      {result && (
        <div className="result">
          <a href={result.shortUrl} target="_blank" rel="noreferrer">
            {result.shortUrl}
          </a>
        </div>
      )}
    </div>
  );
}
