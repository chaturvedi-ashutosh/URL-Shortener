import { useState } from 'react';
import { getShortUrl } from '../api/urlApi';
import { formatDate, formatNumber } from '../format';
import AnalyticsPanel from './AnalyticsPanel';
import CopyButton from './CopyButton';
import Icon from './Icon';

export default function LinkList({ links, loading, error, onRefresh, onCreate }) {
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('newest');
  const [selectedSlug, setSelectedSlug] = useState(null);
  const [copyError, setCopyError] = useState('');
  const query = search.trim().toLowerCase();
  const matchingLinks = links?.filter((link) =>
    link.slug.toLowerCase().includes(query) || link.longUrl.toLowerCase().includes(query)
  ) ?? [];

  if (sort === 'clicks') matchingLinks.sort((a, b) => b.clickCount - a.clickCount);
  if (sort === 'oldest') matchingLinks.reverse();

  return (
    <section id="link-library" className="panel library-panel" aria-labelledby="library-heading">
      <div className="library-header">
        <div className="panel-heading">
          <h2 id="library-heading">Link library</h2>
          <p>{links?.length
            ? `Browse and manage your latest ${formatNumber(links.length)} ${links.length === 1 ? 'link' : 'links'}.`
            : 'Find, copy, and track your short links.'}</p>
        </div>
        <div className="library-tools">
          <label className="control control-with-icon search-control">
            <Icon name="search" size={17} />
            <span className="sr-only">Search links</span>
            <input type="search" placeholder="Search links" value={search} onChange={(event) => setSearch(event.target.value)} />
          </label>
          <label className="control select-control">
            <span className="sr-only">Sort links</span>
            <select value={sort} onChange={(event) => setSort(event.target.value)}>
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="clicks">Most clicks</option>
            </select>
            <Icon name="chevron-down" size={15} />
          </label>
          <button className="button button-secondary refresh-button" type="button" title="Refresh links" aria-label="Refresh links" onClick={onRefresh} disabled={loading}>
            <Icon name="refresh" size={16} />
          </button>
        </div>
      </div>
      {error && (
        <div className="library-notice notice notice-error" role="alert">
          <Icon name="alert" size={18} />
          <span>{error}{links ? ' Showing the last loaded links.' : ''}</span>
          <button className="button button-secondary" type="button" onClick={onRefresh}>Try again</button>
        </div>
      )}
      {copyError && <p className="library-notice notice notice-error" role="alert"><Icon name="alert" size={17} />{copyError}</p>}
      <div className="library-content" aria-busy={loading}>
        {!links && loading && (
          <div className="library-state" role="status"><span className="spinner" aria-hidden="true" /> Loading links…</div>
        )}
        {matchingLinks.length > 0 && <LinkTable links={matchingLinks} onAnalytics={setSelectedSlug} onCopyError={setCopyError} />}
        {links && matchingLinks.length === 0 && (
          <div className="library-state">
            <span className="icon-tile icon-tile--violet"><Icon name={query ? 'search' : 'link'} size={23} /></span>
            <h3>{query ? 'No matching links' : 'No links yet'}</h3>
            <p>{query ? 'Try a different alias or destination.' : 'Create a short link to start building your library.'}</p>
            {query ? (
              <button className="button button-secondary" type="button" onClick={() => setSearch('')}>Clear search</button>
            ) : (
              <a className="button button-secondary" href="#create-link" onClick={onCreate}><Icon name="plus" size={16} /> Create a link</a>
            )}
          </div>
        )}
      </div>
      {selectedSlug && <AnalyticsPanel slug={selectedSlug} onClose={() => setSelectedSlug(null)} />}
    </section>
  );
}

function LinkTable({ links, onAnalytics, onCopyError }) {
  return (
    <div className="table-wrap">
      <table role="table" aria-label="Short links">
        <thead role="rowgroup">
          <tr role="row">
            <th role="columnheader" scope="col">Short link</th>
            <th role="columnheader" scope="col">Destination</th>
            <th role="columnheader" scope="col">Clicks</th>
            <th role="columnheader" scope="col">Created</th>
            <th role="columnheader" scope="col"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          {links.map((link) => {
            const shortUrl = getShortUrl(link.slug);
            return (
              <tr key={link.slug} role="row">
                <td role="cell" className="short-cell">
                  <a className="slug-link" href={shortUrl} title={shortUrl} target="_blank" rel="noreferrer">
                    <span className="link-row-icon"><Icon name="link" size={16} /></span>
                    <span className="truncate">/{link.slug}</span>
                    <Icon name="external" size={14} />
                  </a>
                </td>
                <td role="cell" className="destination-cell">
                  <a className="destination-link truncate" href={link.longUrl} title={link.longUrl} target="_blank" rel="noreferrer">{link.longUrl}</a>
                </td>
                <td role="cell" className="click-cell">
                  <span className="click-count">{formatNumber(link.clickCount)}<span className="mobile-click-label"> clicks</span></span>
                </td>
                <td role="cell" className="date-cell">{formatDate(link.createdAt)}</td>
                <td role="cell" className="actions-cell">
                  <div className="row-actions">
                    <CopyButton label="Copy" description={`Copy short link ${link.slug}`} value={shortUrl} onError={onCopyError} />
                    <button className="button button-secondary" type="button" onClick={() => onAnalytics(link.slug)} aria-label={`View analytics for ${link.slug}`}>
                      <Icon name="chart" size={16} /> Analytics
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
