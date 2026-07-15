import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { fetchAnalytics } from '../api/urlApi';

export default function AnalyticsPanel({ slug, onClose }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchAnalytics(slug).then(setData).catch((err) => setError(err.message));
  }, [slug]);

  if (error) return <p className="error">{error}</p>;
  if (!data) return <p>Loading analytics…</p>;

  const chartData = Object.entries(data.clicksByDay).map(([day, count]) => ({ day, count }));

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <button className="close" onClick={onClose}>×</button>
        <h3>{data.slug}</h3>
        <p className="muted">{data.longUrl}</p>
        <p><strong>{data.totalClicks}</strong> total clicks</p>

        <h4>Clicks over time</h4>
        {chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={chartData}>
              <XAxis dataKey="day" fontSize={12} />
              <YAxis allowDecimals={false} fontSize={12} />
              <Tooltip />
              <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <p className="muted">No clicks yet.</p>
        )}

        <h4>Device breakdown</h4>
        <ul>
          {Object.entries(data.deviceBreakdown).map(([device, count]) => (
            <li key={device}>{device}: {count}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
