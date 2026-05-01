import { useState, useEffect } from 'react';
import { BarChart3, Loader2 } from 'lucide-react';
import { getRecommendations } from '../services/marketApi';

/**
 * Analyst Recommendations component.
 * Shows horizontal bar chart of buy/sell/hold ratings.
 *
 * @param {{ symbol: string }} props
 */
export default function Recommendations({ symbol }) {
  const [recs, setRecs] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!symbol) return;
    // Recommendations only available for US stocks (Finnhub)
    if (/\.(NS|BO|BSE|L|T|HK|AX|DE|PA|TO|V|SA|SI|KS|TW)$/i.test(symbol)) {
      setRecs([]);
      return;
    }
    let mounted = true;

    setLoading(true);
    getRecommendations(symbol)
      .then((data) => {
        if (mounted) setRecs(data);
      })
      .catch(() => {
        if (mounted) setRecs([]);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => { mounted = false; };
  }, [symbol]);

  if (loading) {
    return (
      <div className="card" style={{ display: 'flex', justifyContent: 'center', padding: 24 }}>
        <Loader2 size={20} className="spin" style={{ color: 'var(--primary)' }} />
      </div>
    );
  }

  if (!recs.length) return null;

  // Use the latest recommendation period
  const latest = recs[0];
  const total = latest.strongBuy + latest.buy + latest.hold + latest.sell + latest.strongSell;

  if (total === 0) return null;

  const bars = [
    { label: 'Strong Buy', value: latest.strongBuy, className: 'strong-buy' },
    { label: 'Buy', value: latest.buy, className: 'buy' },
    { label: 'Hold', value: latest.hold, className: 'hold' },
    { label: 'Sell', value: latest.sell, className: 'sell' },
    { label: 'Strong Sell', value: latest.strongSell, className: 'strong-sell' },
  ];

  // Determine consensus
  const buyTotal = latest.strongBuy + latest.buy;
  const sellTotal = latest.sell + latest.strongSell;
  let consensus = 'Hold';
  let consensusColor = '#f59e0b';
  if (buyTotal > latest.hold && buyTotal > sellTotal) {
    consensus = 'Buy';
    consensusColor = '#10b981';
  } else if (sellTotal > latest.hold && sellTotal > buyTotal) {
    consensus = 'Sell';
    consensusColor = '#ef4444';
  }

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <BarChart3 size={18} style={{ color: 'var(--primary)' }} />
          <h3 style={{ fontSize: '1.0625rem', fontWeight: 600 }}>Analyst Ratings</h3>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Consensus:</span>
          <span
            style={{
              fontSize: '0.8125rem',
              fontWeight: 700,
              color: consensusColor,
              padding: '2px 10px',
              background: `${consensusColor}15`,
              borderRadius: 'var(--radius-full)',
            }}
          >
            {consensus}
          </span>
        </div>
      </div>

      <div className="rec-bar-container">
        {bars.map(({ label, value, className }) => (
          <div key={label} className="rec-bar-row">
            <div className="rec-bar-label">{label}</div>
            <div className="rec-bar-track">
              <div
                className={`rec-bar-fill ${className}`}
                style={{ width: `${Math.max((value / total) * 100, value > 0 ? 8 : 0)}%` }}
              >
                {value > 0 ? value : ''}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ marginTop: 12, fontSize: '0.6875rem', color: 'var(--text-muted)', textAlign: 'right' }}>
        {total} analysts • Period: {latest.period}
      </div>
    </div>
  );
}
