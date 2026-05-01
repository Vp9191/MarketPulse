import { useState, useEffect, useCallback } from 'react';
import {
  Bell,
  BellRing,
  Plus,
  Trash2,
  TrendingUp,
  TrendingDown,
  Loader2,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  getAlerts,
  addAlert,
  deleteAlert,
  updateAlert,
} from '../services/alertService';
import Modal from './ui/Modal';

/**
 * AlertsPanel Component
 *
 * Manages price-above/below alerts stored in Firestore.
 * Checks triggered alerts when live prices update.
 *
 * @param {{ prices: Object }} props — live prices keyed by symbol
 */
export default function AlertsPanel({ prices = {} }) {
  const { user } = useAuth();
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    symbol: '',
    condition: 'above',
    targetPrice: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [triggered, setTriggered] = useState([]);

  // Load alerts from Firestore
  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const items = await getAlerts(user.uid);
    setAlerts(items);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  // Check for triggered alerts when prices update
  useEffect(() => {
    if (!alerts.length || !Object.keys(prices).length) return;

    const newTriggered = [];
    alerts.forEach((alert) => {
      if (alert.triggered) return;
      const quote = prices[alert.symbol];
      if (!quote) return;

      const currentPrice = quote.price;
      const hit =
        alert.condition === 'above'
          ? currentPrice >= alert.targetPrice
          : currentPrice <= alert.targetPrice;

      if (hit) {
        newTriggered.push(alert);
        // Mark as triggered in Firestore (fire-and-forget)
        updateAlert(user.uid, alert.id, { triggered: true }).catch(() => {});
      }
    });

    if (newTriggered.length > 0) {
      setTriggered((prev) => [...prev, ...newTriggered]);
      // Update local state
      setAlerts((prev) =>
        prev.map((a) =>
          newTriggered.find((t) => t.id === a.id) ? { ...a, triggered: true } : a
        )
      );
    }
  }, [prices, alerts, user]);

  const handleAdd = async () => {
    if (submitting) return;
    setFormError('');

    if (!formData.symbol || !formData.targetPrice) {
      setFormError('All fields are required');
      return;
    }
    if (Number(formData.targetPrice) <= 0) {
      setFormError('Target price must be positive');
      return;
    }

    setSubmitting(true);
    try {
      await addAlert(user.uid, {
        symbol: formData.symbol.toUpperCase(),
        condition: formData.condition,
        targetPrice: Number(formData.targetPrice),
      });
      setSubmitting(false);
      setModalOpen(false);
      setFormData({ symbol: '', condition: 'above', targetPrice: '' });
      await load();
    } catch (err) {
      setFormError(err.message || 'Failed to create alert');
      setSubmitting(false);
    }
  };

  const handleDelete = async (alertId) => {
    try {
      await deleteAlert(user.uid, alertId);
      setAlerts((prev) => prev.filter((a) => a.id !== alertId));
    } catch (err) {
      console.error('[AlertsPanel] delete error:', err);
    }
  };

  const dismissTriggered = (alertId) => {
    setTriggered((prev) => prev.filter((t) => t.id !== alertId));
  };

  const activeAlerts = alerts.filter((a) => !a.triggered);
  const triggeredAlerts = alerts.filter((a) => a.triggered);

  return (
    <div className="card">
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Bell size={18} style={{ color: 'var(--primary)' }} />
          <h3 style={{ fontSize: '1.0625rem', fontWeight: 600 }}>Price Alerts</h3>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setModalOpen(true)}
          style={{ height: 32, padding: '0 12px', fontSize: '0.75rem' }}
        >
          <Plus size={14} />
          New Alert
        </button>
      </div>

      {/* Triggered Notifications */}
      {triggered.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          {triggered.map((alert) => (
            <div
              key={alert.id}
              className="alert-triggered"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 14px',
                borderRadius: 'var(--radius-sm)',
                background: 'rgba(245, 158, 11, 0.1)',
                border: '1px solid rgba(245, 158, 11, 0.3)',
                marginBottom: 8,
                animation: 'fadeInUp 0.3s ease',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <BellRing size={16} style={{ color: '#f59e0b' }} />
                <span style={{ fontSize: '0.8125rem', fontWeight: 600 }}>
                  {alert.symbol} hit ${alert.targetPrice}!
                </span>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                onClick={() => dismissTriggered(alert.id)}
                style={{ width: 24, height: 24 }}
              >
                <Trash2 size={12} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Alerts List */}
      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {[1, 2].map((i) => (
            <div key={i} className="skeleton" style={{ height: 48, borderRadius: 8 }} />
          ))}
        </div>
      ) : alerts.length === 0 ? (
        <div className="empty-state" style={{ padding: '24px 0' }}>
          <Bell size={32} />
          <p style={{ fontSize: '0.8125rem', marginTop: 8 }}>No alerts set</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {/* Active alerts */}
          {activeAlerts.map((alert) => {
            const currentPrice = prices[alert.symbol]?.price;
            return (
              <div
                key={alert.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-sm)',
                  transition: 'background var(--transition-fast)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div className="watchlist-symbol-icon" style={{ width: 32, height: 32, fontSize: '0.625rem' }}>
                    {alert.symbol.slice(0, 2)}
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.8125rem' }}>
                      {alert.symbol}
                    </div>
                    <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                      {alert.condition === 'above' ? (
                        <TrendingUp size={10} style={{ color: 'var(--success)' }} />
                      ) : (
                        <TrendingDown size={10} style={{ color: 'var(--danger)' }} />
                      )}
                      {alert.condition === 'above' ? 'Above' : 'Below'} ${alert.targetPrice}
                      {currentPrice != null && (
                        <span style={{ marginLeft: 4 }}>
                          (now ${currentPrice.toFixed(2)})
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-icon"
                  onClick={() => handleDelete(alert.id)}
                  style={{ width: 28, height: 28, color: 'var(--text-muted)' }}
                  title="Delete alert"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            );
          })}

          {/* Triggered alerts */}
          {triggeredAlerts.length > 0 && (
            <>
              <div style={{ fontSize: '0.6875rem', fontWeight: 600, color: 'var(--text-muted)', padding: '8px 12px 4px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Triggered
              </div>
              {triggeredAlerts.map((alert) => (
                <div
                  key={alert.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 12px',
                    borderRadius: 'var(--radius-sm)',
                    opacity: 0.5,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <BellRing size={14} style={{ color: '#f59e0b' }} />
                    <span style={{ fontSize: '0.8125rem', textDecoration: 'line-through' }}>
                      {alert.symbol} {alert.condition} ${alert.targetPrice}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost btn-icon"
                    onClick={() => handleDelete(alert.id)}
                    style={{ width: 24, height: 24 }}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </>
          )}
        </div>
      )}

      {/* Add Alert Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="New Price Alert"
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
              onClick={handleAdd}
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <Loader2 size={16} className="spin" />
                  Saving…
                </>
              ) : (
                'Create Alert'
              )}
            </button>
          </>
        }
      >
        {formError && (
          <div className="auth-error" style={{ marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertTriangle size={14} />
            {formError}
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="input-group">
            <label htmlFor="alert-symbol">Symbol</label>
            <input
              id="alert-symbol"
              className="input"
              placeholder="AAPL"
              value={formData.symbol}
              onChange={(e) => setFormData({ ...formData, symbol: e.target.value.toUpperCase() })}
            />
          </div>

          <div className="input-group">
            <label htmlFor="alert-condition">Condition</label>
            <select
              id="alert-condition"
              className="input"
              value={formData.condition}
              onChange={(e) => setFormData({ ...formData, condition: e.target.value })}
              style={{ cursor: 'pointer' }}
            >
              <option value="above">Price goes above</option>
              <option value="below">Price goes below</option>
            </select>
          </div>

          <div className="input-group">
            <label htmlFor="alert-price">Target Price ($)</label>
            <input
              id="alert-price"
              className="input"
              type="number"
              step="any"
              min="0.01"
              placeholder="300.00"
              value={formData.targetPrice}
              onChange={(e) => setFormData({ ...formData, targetPrice: e.target.value })}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
