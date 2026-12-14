import { BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { formatChartDate, formatChartFullDate } from '../format';

export default function ClicksChart({ data }) {
  return (
    <div aria-hidden="true">
      <ResponsiveContainer width="100%" height={192}>
        <BarChart data={data} margin={{ top: 8, right: 8, left: -30, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#e7e9f2" strokeDasharray="4 4" />
          <XAxis dataKey="day" tickFormatter={formatChartDate} minTickGap={16} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#59647c' }} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#59647c' }} />
          <Tooltip labelFormatter={formatChartFullDate} cursor={{ fill: '#f0efff' }} contentStyle={{ borderRadius: 10, borderColor: '#e1e4ef' }} />
          <Bar dataKey="count" name="Clicks" fill="#5849dd" radius={[5, 5, 0, 0]} maxBarSize={38} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
