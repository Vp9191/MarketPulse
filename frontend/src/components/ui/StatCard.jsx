import { TrendingUp, TrendingDown } from 'lucide-react';

export default function StatCard({ icon: Icon, label, value, change, prefix = '$', accentColor }) {
  const isPositive = change >= 0;
  const formattedValue = typeof value === 'number'
    ? `${prefix}${value.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`
    : value;

  const formattedChange = typeof change === 'number'
    ? `${isPositive ? '+' : ''}${change.toFixed(2)}%`
    : change;

  const accentStyle = accentColor
    ? { borderLeft: `4px solid ${accentColor}` }
    : {};

  return (
    <div className="card stat-card" style={accentStyle}>
      <div className="stat-card-header">
        <div
          className="stat-card-icon"
          style={{ background: accentColor ? `${accentColor}18` : undefined, color: accentColor }}
        >
          {Icon && <Icon size={20} />}
        </div>
        {change !== undefined && change !== null && (
          <span className={`badge ${isPositive ? 'badge-success' : 'badge-danger'}`}>
            {isPositive ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
            {formattedChange}
          </span>
        )}
      </div>
      <div className="stat-card-value">{formattedValue}</div>
      <div className="stat-card-label">{label}</div>
    </div>
  );
}
