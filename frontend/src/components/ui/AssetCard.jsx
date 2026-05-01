import { TrendingUp, TrendingDown } from 'lucide-react';

export default function AssetCard({ symbol, name, price, change, onClick }) {
  const isPositive = change >= 0;

  return (
    <div className="watchlist-item" onClick={onClick}>
      <div className="watchlist-item-left">
        <div className="watchlist-symbol-icon">
          {symbol?.slice(0, 2)}
        </div>
        <div>
          <div className="watchlist-symbol">{symbol}</div>
          <div className="watchlist-name">{name || symbol}</div>
        </div>
      </div>
      <div className="watchlist-price">
        <div className="watchlist-price-value">
          ${typeof price === 'number' ? price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : price}
        </div>
        {change !== undefined && change !== null && (
          <div
            className={`watchlist-price-change ${isPositive ? 'change-positive' : 'change-negative'}`}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 2 }}
          >
            {isPositive ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
            {isPositive ? '+' : ''}{typeof change === 'number' ? change.toFixed(2) : change}%
          </div>
        )}
      </div>
    </div>
  );
}
