import { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  TrendingUp,
  TrendingDown,
  DollarSign,
  PieChart,
  Briefcase,
  Trash2,
  Edit3,
  Loader2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  getPortfolio,
  addHolding,
  updateHolding,
  deleteHolding,
} from '../services/portfolioService';
import { getQuote } from '../services/marketApi';
import Modal from '../components/ui/Modal';
import StatCard from '../components/ui/StatCard';

export default function Portfolio() {
  const { user } = useAuth();
  const [holdings, setHoldings] = useState([]);
  const [prices, setPrices] = useState({});
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHolding, setEditingHolding] = useState(null);
  const [formData, setFormData] = useState({
    symbol: '',
    name: '',
    shares: '',
    avgCost: '',
  });
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // ─── Load portfolio ─────────────────────────────────────────────────────
  const loadPortfolio = useCallback(async () => {
    if (!user) return;
    try {
      setLoading(true);
      const data = await getPortfolio(user.uid);
      setHoldings(data);

      // Fetch current prices for all holdings
      const uniqueSymbols = [...new Set(data.map((h) => h.symbol))];
      const priceMap = {};
      await Promise.all(
        uniqueSymbols.map(async (sym) => {
          try {
            const q = await getQuote(sym);
            priceMap[sym] = q;
          } catch {
            // ignore
          }
        })
      );
      setPrices(priceMap);
    } catch (err) {
      console.error('Failed to load portfolio:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadPortfolio();
  }, [loadPortfolio]);

  // ─── Form handlers ──────────────────────────────────────────────────────
  const openAddModal = () => {
    setEditingHolding(null);
    setFormData({ symbol: '', name: '', shares: '', avgCost: '' });
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (holding) => {
    setEditingHolding(holding);
    setFormData({
      symbol: holding.symbol,
      name: holding.name,
      shares: String(holding.shares),
      avgCost: String(holding.avgCost),
    });
    setFormError('');
    setModalOpen(true);
  };

  // Timeout wrapper — Firestore hangs if security rules block the write
  const withTimeout = (promise, ms = 10000) =>
    Promise.race([
      promise,
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Request timed out. Check your Firestore security rules — writes must be allowed for authenticated users.')), ms)
      ),
    ]);

  const doSubmit = async () => {
    if (submitting) return;
    setFormError('');

    if (!formData.symbol || !formData.shares || !formData.avgCost) {
      setFormError('All fields are required');
      return;
    }
    if (Number(formData.shares) <= 0 || Number(formData.avgCost) <= 0) {
      setFormError('Shares and cost must be positive');
      return;
    }

    setSubmitting(true);
    try {
      if (editingHolding) {
        await withTimeout(updateHolding(user.uid, editingHolding.id, {
          symbol: formData.symbol.toUpperCase(),
          name: formData.name || formData.symbol,
          shares: Number(formData.shares),
          avgCost: Number(formData.avgCost),
        }));
      } else {
        await withTimeout(addHolding(user.uid, formData));
      }
      setSubmitting(false);
      setModalOpen(false);
      loadPortfolio().catch((e) => console.error('[Portfolio] reload error:', e));
    } catch (err) {
      console.error('[Portfolio] save error:', err);
      setFormError(err.message || 'Failed to save holding.');
      setSubmitting(false);
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    doSubmit();
  };

  const handleDelete = async (holdingId) => {
    if (!window.confirm('Delete this holding?')) return;
    try {
      await deleteHolding(user.uid, holdingId);
      await loadPortfolio();
    } catch (err) {
      console.error('Delete error:', err);
    }
  };

  // ─── Calculations ───────────────────────────────────────────────────────
  let totalInvested = 0;
  let totalCurrent = 0;

  const enrichedHoldings = holdings.map((h) => {
    const currentPrice = prices[h.symbol]?.price || 0;
    const costBasis = h.shares * h.avgCost;
    const currentValue = h.shares * currentPrice;
    const pnl = currentValue - costBasis;
    const pnlPercent = costBasis > 0 ? (pnl / costBasis) * 100 : 0;

    totalInvested += costBasis;
    totalCurrent += currentValue;

    return {
      ...h,
      currentPrice,
      costBasis,
      currentValue,
      pnl,
      pnlPercent,
    };
  });

  const totalPnl = totalCurrent - totalInvested;
  const totalPnlPercent = totalInvested > 0 ? (totalPnl / totalInvested) * 100 : 0;

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <h1>Portfolio</h1>
        <button className="btn btn-primary" onClick={openAddModal}>
          <Plus size={18} />
          Add Holding
        </button>
      </div>

      {/* Summary Stats */}
      <div className="portfolio-summary">
        <StatCard
          icon={DollarSign}
          label="Total Value"
          value={totalCurrent}
          change={totalPnlPercent}
          accentColor="#2596be"
        />
        <StatCard
          icon={Briefcase}
          label="Total Invested"
          value={totalInvested}
          change={null}
          accentColor="#7dc5c1"
        />
        <StatCard
          icon={PieChart}
          label="Total P/L"
          value={totalPnl}
          change={totalPnlPercent}
          accentColor={totalPnl >= 0 ? '#22c55e' : '#ef4444'}
        />
      </div>

      {/* Holdings Table */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h3 style={{ fontSize: '1.0625rem', fontWeight: 600 }}>Holdings</h3>
          <span className="badge badge-primary">{holdings.length} positions</span>
        </div>

        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[1, 2, 3].map((i) => (
              <div key={i} className="skeleton" style={{ height: 48, borderRadius: 8 }} />
            ))}
          </div>
        ) : holdings.length === 0 ? (
          <div className="empty-state">
            <Briefcase size={48} />
            <h3>No holdings yet</h3>
            <p>Click "Add Holding" to start tracking your investments</p>
          </div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Symbol</th>
                  <th>Shares</th>
                  <th>Avg Cost</th>
                  <th>Current</th>
                  <th>Value</th>
                  <th>P/L</th>
                  <th style={{ width: 80 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {enrichedHoldings.map((h) => (
                  <tr key={h.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div className="watchlist-symbol-icon" style={{ width: 32, height: 32, fontSize: '0.6875rem' }}>
                          {h.symbol.slice(0, 2)}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600 }}>{h.symbol}</div>
                          <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)' }}>{h.name}</div>
                        </div>
                      </div>
                    </td>
                    <td>{h.shares}</td>
                    <td>${h.avgCost.toFixed(2)}</td>
                    <td>${h.currentPrice.toFixed(2)}</td>
                    <td style={{ fontWeight: 600 }}>${h.currentValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td>
                      <div className={h.pnl >= 0 ? 'change-positive' : 'change-negative'} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        {h.pnl >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                        <div>
                          <div style={{ fontWeight: 600 }}>
                            {h.pnl >= 0 ? '+' : ''}${Math.abs(h.pnl).toFixed(2)}
                          </div>
                          <div style={{ fontSize: '0.6875rem' }}>
                            {h.pnlPercent >= 0 ? '+' : ''}{h.pnlPercent.toFixed(2)}%
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button
                          className="btn btn-ghost btn-icon"
                          onClick={() => openEditModal(h)}
                          style={{ width: 32, height: 32 }}
                          title="Edit"
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          className="btn btn-ghost btn-icon"
                          onClick={() => handleDelete(h.id)}
                          style={{ width: 32, height: 32, color: 'var(--danger)' }}
                          title="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingHolding ? 'Edit Holding' : 'Add Holding'}
        footer={
          <>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={doSubmit}
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <Loader2 size={16} className="spin" />
                  Saving…
                </>
              ) : editingHolding ? (
                'Update'
              ) : (
                'Add'
              )}
            </button>
          </>
        }
      >
        {formError && <div className="auth-error" style={{ marginBottom: 16 }}>{formError}</div>}

        <form
          className="auth-form"
          onSubmit={handleFormSubmit}
          style={{ gap: 16 }}
        >
          <div className="input-group">
            <label htmlFor="holding-symbol">Symbol</label>
            <input
              id="holding-symbol"
              className="input"
              placeholder="AAPL"
              value={formData.symbol}
              onChange={(e) => setFormData({ ...formData, symbol: e.target.value.toUpperCase() })}
              required
              disabled={!!editingHolding}
            />
          </div>

          <div className="input-group">
            <label htmlFor="holding-name">Company Name</label>
            <input
              id="holding-name"
              className="input"
              placeholder="Apple Inc."
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div className="input-group">
              <label htmlFor="holding-shares">Shares</label>
              <input
                id="holding-shares"
                className="input"
                type="number"
                step="any"
                min="0.001"
                placeholder="10"
                value={formData.shares}
                onChange={(e) => setFormData({ ...formData, shares: e.target.value })}
                required
              />
            </div>
            <div className="input-group">
              <label htmlFor="holding-cost">Avg Cost ($)</label>
              <input
                id="holding-cost"
                className="input"
                type="number"
                step="any"
                min="0.01"
                placeholder="150.00"
                value={formData.avgCost}
                onChange={(e) => setFormData({ ...formData, avgCost: e.target.value })}
                required
              />
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
