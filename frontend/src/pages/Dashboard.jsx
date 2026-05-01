import { useState, useCallback, useMemo } from 'react';
import {
  DollarSign,
  TrendingUp,
  BarChart3,
  Activity,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import useMarketPolling from '../hooks/useMarketPolling';
import { getQuote, getChart } from '../services/marketApi';
import StatCard from '../components/ui/StatCard';
import SearchBar from '../components/ui/SearchBar';
import { SkeletonCard, ChartSkeleton } from '../components/ui/Loader';
import LineChart from '../components/charts/LineChart';
import Watchlist from '../components/Watchlist';
import AlertsPanel from '../components/AlertsPanel';
import CompanyProfile from '../components/CompanyProfile';
import Recommendations from '../components/Recommendations';

export default function Dashboard() {
  const { user } = useAuth();
  const [selectedSymbol, setSelectedSymbol] = useState('AAPL');

  // Determine currency prefix from the selected quote
  const getCurrencySymbol = (quote) => {
    if (!quote) return '$';
    return quote.currency === 'INR' ? '₹' : '$';
  };

  // ─── Fetch quote for the currently selected symbol ─────────────────────
  const fetchSelectedQuote = useCallback(async () => {
    try {
      return await getQuote(selectedSymbol);
    } catch {
      return null;
    }
  }, [selectedSymbol]);

  const { data: selectedQuote, loading: quoteLoading, refresh: refreshQuote } = useMarketPolling(
    fetchSelectedQuote,
    60000
  );

  // ─── Fetch accumulated chart data ─────────────────────────────────────
  const fetchChart = useCallback(async () => {
    try {
      return await getChart(selectedSymbol);
    } catch {
      return { series: [] };
    }
  }, [selectedSymbol]);

  const { data: chartData, loading: chartLoading, refresh: refreshChart } = useMarketPolling(
    fetchChart,
    60000,
    true
  );

  // ─── Combined refresh ────────────────────────────────────────────────
  const handleRefresh = useCallback(() => {
    refreshQuote();
    refreshChart();
  }, [refreshQuote, refreshChart]);

  // ─── Build prices map for Watchlist + Alerts ──────────────────────────
  const pricesMap = useMemo(() => {
    const map = {};
    if (selectedQuote) {
      map[selectedQuote.symbol] = selectedQuote;
    }
    return map;
  }, [selectedQuote]);

  // ─── Handlers ─────────────────────────────────────────────────────────
  const handleSearchSelect = (item) => {
    setSelectedSymbol(item.symbol);
  };

  const greeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const cs = getCurrencySymbol(selectedQuote);

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <div>
          <h1>{greeting()}, {user?.displayName?.split(' ')[0] || 'Trader'}</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginTop: 4 }}>
            Here's your market overview
          </p>
        </div>
        <div className="page-header-actions">
          <SearchBar onSelect={handleSearchSelect} />
          <button className="btn btn-ghost btn-icon" onClick={handleRefresh} title="Refresh">
            <RefreshCw size={18} />
          </button>
        </div>
      </div>

      {/* Company Profile */}
      <div style={{ marginBottom: 20 }}>
        <CompanyProfile symbol={selectedSymbol} />
      </div>

      {/* Stat Cards */}
      <div className="stats-grid">
        {quoteLoading && !selectedQuote ? (
          <>
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </>
        ) : (
          <>
            <StatCard
              icon={DollarSign}
              label={selectedQuote?.symbol || selectedSymbol}
              value={selectedQuote?.price}
              change={selectedQuote?.changePercent}
              prefix={cs}
              accentColor="#2596be"
            />
            <StatCard
              icon={TrendingUp}
              label="Change"
              value={selectedQuote?.change}
              change={selectedQuote?.changePercent}
              prefix={cs}
              accentColor="#7dc5c1"
            />
            <StatCard
              icon={BarChart3}
              label="Day Range"
              value={selectedQuote?.high && selectedQuote?.low
                ? `${selectedQuote.low.toFixed(2)} — ${selectedQuote.high.toFixed(2)}`
                : null}
              change={null}
              prefix=""
              accentColor="#f59e0b"
            />
            <StatCard
              icon={Activity}
              label="Previous Close"
              value={selectedQuote?.previousClose}
              change={null}
              prefix={cs}
              accentColor="#d6fe8f"
            />
          </>
        )}
      </div>

      {/* Main Grid: Chart + Side Panels */}
      <div className="dashboard-grid">
        {/* Left Column: Chart + Recommendations */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {chartLoading && !chartData ? (
            <ChartSkeleton height={380} />
          ) : (
            <LineChart
              data={chartData?.series || []}
              title={`${selectedSymbol} Price`}
              loading={chartLoading}
              height={320}
              currencySymbol={cs}
            />
          )}
          <Recommendations symbol={selectedSymbol} />
        </div>

        {/* Right Column: Watchlist + Alerts */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <Watchlist
            prices={pricesMap}
            onSymbolClick={(symbol) => setSelectedSymbol(symbol)}
          />
          <AlertsPanel prices={pricesMap} />
        </div>
      </div>
    </div>
  );
}
