import { useState } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

const PERIODS = [
  { key: 'intraday', label: '1D' },
  { key: 'daily', label: '1M' },
];

function CustomTooltip({ active, payload, label, currencySymbol = '$' }) {
  if (!active || !payload || !payload.length) return null;
  const data = payload[0].payload;
  const cs = currencySymbol;

  return (
    <div
      style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-sm)',
        padding: '10px 14px',
        boxShadow: 'var(--shadow-md)',
        fontSize: '0.8125rem',
      }}
    >
      <div style={{ color: 'var(--text-muted)', marginBottom: 4 }}>
        {data.timestamp
          ? new Date(data.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          : label}
      </div>
      {data.open !== undefined && (
        <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '2px 12px' }}>
          <span style={{ color: 'var(--text-muted)' }}>Open:</span>
          <span style={{ fontWeight: 600 }}>{cs}{Number(data.open).toFixed(2)}</span>
          <span style={{ color: 'var(--text-muted)' }}>High:</span>
          <span style={{ fontWeight: 600 }}>{cs}{Number(data.high).toFixed(2)}</span>
          <span style={{ color: 'var(--text-muted)' }}>Low:</span>
          <span style={{ fontWeight: 600 }}>{cs}{Number(data.low).toFixed(2)}</span>
          <span style={{ color: 'var(--text-muted)' }}>Close:</span>
          <span style={{ fontWeight: 600, color: 'var(--primary)' }}>{cs}{Number(data.close).toFixed(2)}</span>
        </div>
      )}
      {data.close !== undefined && data.open === undefined && (
        <div style={{ fontWeight: 600, color: 'var(--primary)' }}>
          {cs}{Number(data.close).toFixed(2)}
        </div>
      )}
    </div>
  );
}

export default function LineChart({
  data = [],
  title = 'Price Chart',
  period,
  onPeriodChange,
  loading,
  height = 320,
  currencySymbol = '$',
}) {
  const [activePeriod, setActivePeriod] = useState(period || 'daily');

  const handlePeriodChange = (key) => {
    setActivePeriod(key);
    onPeriodChange?.(key);
  };

  // Format x-axis label
  const formatXAxis = (timestamp) => {
    if (!timestamp) return '';
    const d = new Date(timestamp);
    if (isNaN(d.getTime())) return timestamp;
    const hours = d.getHours();
    const mins = d.getMinutes();
    return `${hours}:${mins.toString().padStart(2, '0')}`;
  };

  // Determine if trend is up
  const isUp = data.length >= 2 && data[data.length - 1]?.close >= data[0]?.close;
  const gradientId = `chartGradient-${isUp ? 'up' : 'down'}`;

  return (
    <div className="card">
      <div className="chart-header">
        <h3 className="chart-title">{title}</h3>
        {onPeriodChange && (
          <div className="chart-tabs">
            {PERIODS.map((p) => (
              <button
                key={p.key}
                className={`chart-tab ${activePeriod === p.key ? 'active' : ''}`}
                onClick={() => handlePeriodChange(p.key)}
              >
                {p.label}
              </button>
            ))}
          </div>
        )}
        {!onPeriodChange && data.length > 0 && (
          <span className="badge badge-primary" style={{ fontSize: '0.625rem' }}>
            Live • {data.length} pts
          </span>
        )}
      </div>

      <div className="chart-container" style={{ height }}>
        {loading ? (
          <div
            style={{
              width: '100%',
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--text-muted)',
            }}
          >
            <div className="skeleton" style={{ width: '100%', height: '80%', borderRadius: 8 }} />
          </div>
        ) : data.length === 0 ? (
          <div
            style={{
              width: '100%',
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--text-muted)',
              fontSize: '0.875rem',
              gap: 8,
            }}
          >
            <span>Chart data is accumulating…</span>
            <span style={{ fontSize: '0.75rem' }}>
              Prices are polled every 60s. The chart will populate as new data arrives.
            </span>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={data}
              margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={isUp ? '#22c55e' : '#ef4444'} stopOpacity={0.25} />
                  <stop offset="100%" stopColor={isUp ? '#22c55e' : '#ef4444'} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="var(--border-light)"
                vertical={false}
              />
              <XAxis
                dataKey="timestamp"
                tickFormatter={formatXAxis}
                axisLine={false}
                tickLine={false}
                tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                interval="preserveStartEnd"
                minTickGap={40}
              />
              <YAxis
                domain={['auto', 'auto']}
                axisLine={false}
                tickLine={false}
                tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                width={70}
                tickFormatter={(v) => `${currencySymbol}${v.toLocaleString()}`}
              />
              <Tooltip content={<CustomTooltip currencySymbol={currencySymbol} />} />
              <Area
                type="monotone"
                dataKey="close"
                stroke={isUp ? '#22c55e' : '#ef4444'}
                strokeWidth={2}
                fill={`url(#${gradientId})`}
                animationDuration={800}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
