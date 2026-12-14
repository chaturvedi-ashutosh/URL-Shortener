const numberFormat = new Intl.NumberFormat();
const dateFormat = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
const chartDateFormat = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' });
const chartFullDateFormat = new Intl.DateTimeFormat(undefined, {
  month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
});

export const formatNumber = (value) => numberFormat.format(value);
export const formatDate = (value) => value ? dateFormat.format(new Date(value)) : '—';
export const formatChartDate = (value) => chartDateFormat.format(new Date(value));
export const formatChartFullDate = (value) => chartFullDateFormat.format(new Date(value));
