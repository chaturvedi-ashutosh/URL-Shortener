import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { fetchAnalytics } from '../api/urlApi';

export default function AnalyticsPanel({ slug, onClose }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setData(null);
    setError('');
    fetchAnalytics(slug).then((result) => { if (active) setData(result); }).catch((err) => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [slug]);

  useEffect(() => {
    const onKeyDown = (event) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const chartData = data ? Object.entries(data.clicksByDay || {}).map(([day, count]) => ({ day, count })) : [];
  const deviceData = data ? Object.entries(data.deviceBreakdown || {}) : [];

  return (
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <section className="modal" role="dialog" aria-modal="true" aria-labelledby="analytics-title">
        <button className="close" type="button" onClick={onClose} aria-label="Close analytics">×</button>
        {error ? <div className="modal-state"><span className="state-icon error-icon" aria-hidden="true">!</span><h3>Couldn’t load analytics</h3><p className="muted">{error}</p><button className="secondary-button" type="button" onClick={onClose}>Close</button></div> : !data ? <div className="modal-state"><span className="spinner" aria-hidden="true" /><p className="muted">Loading analytics…</p></div> : <>
          <p className="eyebrow">LINK PERFORMANCE</p>
          <h2 id="analytics-title" className="analytics-title">/{data.slug}</h2>
          <p className="analytics-destination" title={data.longUrl}>{data.longUrl}</p>
          <div className="analytics-total"><span className="total-number">{data.totalClicks}</span><span className="muted">total clicks</span></div>
          <div className="analytics-section"><div className="analytics-section-heading"><h3>Clicks over time</h3><span className="muted">Daily</span></div>
            {chartData.length ? <div className="chart"><ResponsiveContainer width="100%" height={220}><BarChart data={chartData} margin={{ top: 12, right: 8, left: -20, bottom: 0 }}><XAxis dataKey="day" fontSize={11} tickLine={false} axisLine={false} /><YAxis allowDecimals={false} fontSize={11} tickLine={false} axisLine={false} /><Tooltip cursor={{ fill: '#f4f3fb' }} contentStyle={{ borderRadius: 12, border: '1px solid #e9e7f2', boxShadow: '0 8px 24px rgba(30, 26, 61, .08)' }} /><Bar dataKey="count" name="Clicks" fill="#6558d9" radius={[6, 6, 0, 0]} maxBarSize={36} /></BarChart></ResponsiveContainer></div> : <p className="chart-empty">No clicks yet. Share your link to see activity here.</p>}
          </div>
          <div className="analytics-section device-section"><div className="analytics-section-heading"><h3>Devices</h3><span className="muted">Breakdown</span></div>
            {deviceData.length ? <ul className="device-list">{deviceData.map(([device, count]) => <li key={device}><span>{device}</span><strong>{count}</strong></li>)}</ul> : <p className="muted">No device data yet.</p>}
          </div>
        </>}
      </section>
    </div>
  );
}
