import { useState } from 'react';
import { createShortUrl } from '../api/urlApi';
import CopyButton from './CopyButton';
import Icon from './Icon';

export default function CreateLink({ onCreated }) {
  const [longUrl, setLongUrl] = useState('');
  const [customSlug, setCustomSlug] = useState('');
  const [expiresInDays, setExpiresInDays] = useState('');
  const [error, setError] = useState('');
  const [copyError, setCopyError] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    if (loading) return;
    setError('');
    setCopyError('');
    setResult(null);

    setLoading(true);
    try {
      const destination = new URL(longUrl.trim());
      if (destination.protocol !== 'http:' && destination.protocol !== 'https:') {
        throw new Error('Enter a destination URL that starts with https:// or http://.');
      }
      const data = await createShortUrl({ longUrl: longUrl.trim(), customSlug, expiresInDays });
      setResult(data);
      setLongUrl('');
      setCustomSlug('');
      setExpiresInDays('');
      onCreated();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section id="create-link" className="panel create-panel" aria-labelledby="create-heading">
      <div className="panel-heading panel-heading-with-icon">
        <span className="icon-tile icon-tile--violet"><Icon name="link" /></span>
        <div>
          <h2 id="create-heading">Create a short link</h2>
          <p>Enter a destination to get a shareable link.</p>
        </div>
      </div>
      <form className="create-form" onSubmit={handleSubmit}>
        <div className="form-field">
          <label htmlFor="long-url">Destination URL</label>
          <div className="control control-with-icon">
            <Icon name="globe" size={18} />
            <input id="long-url" type="url" placeholder="https://example.com/your-long-url" value={longUrl} onChange={(event) => setLongUrl(event.target.value)} required />
          </div>
        </div>
        <div className="form-options">
          <div className="form-field">
            <label htmlFor="custom-slug">Custom alias <span>Optional</span></label>
            <div className="control control-with-icon">
              <Icon name="hash" size={17} />
              <input id="custom-slug" type="text" placeholder="e.g. summer-launch" value={customSlug} onChange={(event) => setCustomSlug(event.target.value)} autoCapitalize="none" spellCheck={false} />
            </div>
          </div>
          <div className="form-field">
            <label htmlFor="expires-days">Expires after <span className="sr-only"> in days </span><span>Optional</span></label>
            <div className="control control-with-icon control-with-suffix">
              <Icon name="clock" size={17} />
              <input id="expires-days" type="number" placeholder="Never" value={expiresInDays} onChange={(event) => setExpiresInDays(event.target.value)} min="1" />
              <span className="input-suffix" aria-hidden="true">days</span>
            </div>
          </div>
        </div>
        <button className="button button-primary submit-button" type="submit" disabled={loading}>
          {loading ? <><span className="spinner" aria-hidden="true" /> Creating link…</> : <>Create short link <Icon name="arrow-right" size={17} /></>}
        </button>
      </form>
      {error && <p className="notice notice-error" role="alert"><Icon name="alert" size={17} />{error}</p>}
      {result && (
        <div className="result">
          <span className="icon-tile icon-tile--mint"><Icon name="check" size={18} /></span>
          <div className="result-content" role="status">
            <strong>Your link is ready</strong>
            <a href={result.shortUrl} title={result.shortUrl} target="_blank" rel="noreferrer">{result.shortUrl}</a>
          </div>
          <CopyButton key={result.shortUrl} value={result.shortUrl} onError={setCopyError} />
        </div>
      )}
      {copyError && <p className="notice notice-error" role="alert"><Icon name="alert" size={17} />{copyError}</p>}
    </section>
  );
}
