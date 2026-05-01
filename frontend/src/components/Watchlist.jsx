import { useState, useEffect, useCallback } from 'react';
import {
  Star,
  Plus,
  X,
  TrendingUp,
  TrendingDown,
  Loader2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  getWatchlist,
  addToWatchlist,
  removeFromWatchlist,
} from '../services/watchlistService';

/**
 * Watchlist Component
 *
 * Displays user's saved watchlist from Firestore.
 * Supports add/remove via search results.
 * Receives live price data from parent (Dashboard).
 *
 * @param {{ prices: Object, onSymbolClick: Function }} props
 */
export default function Watchlist({ prices = {}, onSymbolClick }) {
  const { user } = useAuth();
  const [watchlist, setWatchlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [newSymbol, setNewSymbol] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  // Load watchlist from Firestore
  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const items = await getWatchlist(user.uid);
    setWatchlist(items);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!newSymbol.trim() || adding) return;

    setAdding(true);
    try {
      await addToWatchlist(user.uid, {
        symbol: newSymbol.trim().toUpperCase(),
        type: 'stock',
      });
      setNewSymbol('');
      setShowAddForm(false);
      await load();
    } catch (err) {
      console.error('[Watchlist] add error:', err);
    } finally {
      setAdding(false);
    }
  };

  const handleRemove = async (symbol) => {
    try {
      await removeFromWatchlist(user.uid, symbol);
      setWatchlist((prev) => prev.filter((w) => w.symbol !== symbol));
    } catch (err) {
      console.error('[Watchlist] remove error:', err);
    }
  };

  // Merge watchlist items with live price data
  const enrichedItems = watchlist.map((item) => {
    const quote = prices[item.symbol];
    return {
      ...item,
      price: quote?.price || 0,
      change: quote?.changePercent || null,
    };
  });

  return (
    <div className="card">
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Star size={18} style={{ color: 'var(--primary)' }} />
          <h3 style={{ fontSize: '1.0625rem', fontWeight: 600 }}>Watchlist</h3>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="badge badge-primary">{watchlist.length} assets</span>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={() => setShowAddForm(!showAddForm)}
            title="Add symbol"
            style={{ width: 28, height: 28 }}
          >
            <Plus size={16} />
          </button>
        </div>
      </div>

      {/* Quick Add Form */}
      {showAddForm && (
        <form
          onSubmit={handleAdd}
          style={{ display: 'flex', gap: 8, marginBottom: 12 }}
        >
          <input
            className="input"
            placeholder="Symbol (e.g. TSLA)"
            value={newSymbol}
            onChange={(e) => setNewSymbol(e.target.value.toUpperCase())}
            style={{ flex: 1, height: 36, fontSize: '0.8125rem' }}
            autoFocus
          />
          <button
            type="submit"
            className="btn btn-primary"
            disabled={adding || !newSymbol.trim()}
            style={{ height: 36, padding: '0 14px', fontSize: '0.8125rem' }}
          >
            {adding ? <Loader2 size={14} className="spin" /> : 'Add'}
          </button>
        </form>
      )}

      {/* Watchlist Items */}
      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {[1, 2, 3].map((i) => (
            <div key={i} className="skeleton" style={{ height: 56, borderRadius: 8 }} />
          ))}
        </div>
      ) : enrichedItems.length === 0 ? (
        <div className="empty-state" style={{ padding: '24px 0' }}>
          <Star size={32} />
          <p style={{ fontSize: '0.8125rem', marginTop: 8 }}>
            Add symbols to track
          </p>
        </div>
      ) : (
        <div className="watchlist-panel">
          {enrichedItems.map((item) => (
            <div
              key={item.symbol}
              className="watchlist-item"
              onClick={() => onSymbolClick?.(item.symbol)}
            >
              <div className="watchlist-item-left">
                <div className="watchlist-symbol-icon">
                  {item.symbol.slice(0, 2)}
                </div>
                <div>
                  <div className="watchlist-symbol">{item.symbol}</div>
                  <div className="watchlist-name">
                    {item.name || item.symbol}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div className="watchlist-price">
                  <div className="watchlist-price-value">
                    ${item.price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                  {item.change !== null && (
                    <div
                      className={`watchlist-price-change ${
                        item.change >= 0 ? 'change-positive' : 'change-negative'
                      }`}
                      style={{ display: 'flex', alignItems: 'center', gap: 2, justifyContent: 'flex-end' }}
                    >
                      {item.change >= 0 ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
                      {item.change >= 0 ? '+' : ''}{item.change.toFixed(2)}%
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-icon"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemove(item.symbol);
                  }}
                  title="Remove"
                  style={{ width: 24, height: 24, color: 'var(--text-muted)', opacity: 0.5 }}
                >
                  <X size={12} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
