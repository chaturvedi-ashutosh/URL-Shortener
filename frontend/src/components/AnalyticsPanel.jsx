import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { fetchAnalytics, getShortUrl } from '../api/urlApi';
import { formatChartFullDate, formatNumber } from '../format';
import Icon from './Icon';

const ClicksChart = lazy(() => import('./ClicksChart'));

export default function AnalyticsPanel({ slug, onClose }) {
  const dialogRef = useRef(null);
  const [analytics, setAnalytics] = useState(null);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const dialog = dialogRef.current;
    const opener = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    const request = new AbortController();
    setAnalytics(null);
    setError('');
    fetchAnalytics(slug, request.signal)
      .then((result) => {
        if (!request.signal.aborted) setAnalytics(result);
      })
      .catch((err) => {
        if (!request.signal.aborted) setError(err.message);
      });
    return () => request.abort();
  }, [slug, refreshKey]);

  return (
    <dialog
      ref={dialogRef}
      className="analytics-dialog"
      aria-labelledby="analytics-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="dialog-content">
        <header className="dialog-header">
          <span className="icon-tile icon-tile--violet"><Icon name="chart" /></span>
          <div>
            <h2 id="analytics-title">Link analytics</h2>
            <a className="slug-link" href={getShortUrl(slug)} target="_blank" rel="noreferrer">/{slug} <Icon name="external" size={14} /></a>
          </div>
          <button className="button button-secondary dialog-close" type="button" onClick={onClose} aria-label="Close analytics">
            <Icon name="close" size={19} />
          </button>
        </header>
        <div className="dialog-body">
          {error && (
            <div className="analytics-state" role="alert">
              <Icon name="alert" />
              <p>{error}</p>
              <button className="button button-secondary" type="button" onClick={() => setRefreshKey((key) => key + 1)}>Try again</button>
            </div>
          )}
          {!error && !analytics && (
            <div className="analytics-state" role="status"><span className="spinner" aria-hidden="true" /> Loading analytics…</div>
          )}
          {analytics && <AnalyticsContent data={analytics} />}
        </div>
      </div>
    </dialog>
  );
}

function AnalyticsContent({ data }) {
  const chartData = Object.entries(data.clicksByDay ?? {})
    .sort(([first], [second]) => first.localeCompare(second))
    .map(([day, count]) => ({ day, count }));
  const devices = Object.entries(data.deviceBreakdown ?? {}).sort((first, second) => second[1] - first[1]);

  return (
    <>
      <div className="analytics-total">
        <div>
          <span>Total clicks</span>
          <strong>{formatNumber(data.totalClicks)}</strong>
        </div>
        <span className="icon-tile icon-tile--violet"><Icon name="activity" size={22} /></span>
      </div>
      <div className="analytics-section">
        <div className="analytics-section-heading">
          <h3>Clicks over time</h3>
          <span>Days with clicks · UTC</span>
        </div>
        {chartData.length ? (
          <>
            <Suspense fallback={<p className="analytics-empty" role="status">Loading chart…</p>}>
              <ClicksChart data={chartData} />
            </Suspense>
            <details className="chart-values">
              <summary>View daily totals</summary>
              <dl>
                {chartData.map(({ day, count }) => (
                  <div key={day}><dt>{formatChartFullDate(day)}</dt><dd>{formatNumber(count)}</dd></div>
                ))}
              </dl>
            </details>
          </>
        ) : <p className="analytics-empty">No clicks yet. Share the link to see activity here.</p>}
      </div>
      <div className="analytics-section">
        <div className="analytics-section-heading"><h3>Devices</h3></div>
        {devices.length ? (
          <dl className="device-list">
            {devices.map(([device, count]) => (
              <div key={device}><dt>{device}</dt><dd>{formatNumber(count)}</dd></div>
            ))}
          </dl>
        ) : <p className="analytics-empty">No device data yet.</p>}
      </div>
    </>
  );
}
