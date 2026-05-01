import { useState, useEffect } from 'react';
import { Building2, Globe, TrendingUp, Loader2 } from 'lucide-react';
import { getProfile } from '../services/marketApi';

/**
 * Company Profile component.
 * Shows logo, name, industry, market cap for the selected symbol.
 *
 * @param {{ symbol: string }} props
 */
export default function CompanyProfile({ symbol }) {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!symbol) return;
    let mounted = true;

    setLoading(true);
    getProfile(symbol)
      .then((data) => {
        if (mounted) setProfile(data);
      })
      .catch(() => {
        if (mounted) setProfile(null);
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

  if (!profile) return null;

  // Finnhub gives marketCapitalization in millions (e.g. 3983.7 = $3,983.7M)
  const formatMarketCap = (mc) => {
    if (!mc) return 'N/A';
    if (mc >= 1000000) return `$${(mc / 1000000).toFixed(2)}T`;
    if (mc >= 1000) return `$${(mc / 1000).toFixed(2)}B`;
    return `$${mc.toFixed(0)}M`;
  };

  return (
    <div className="card">
      <div className="profile-header">
        {profile.logo ? (
          <img
            className="profile-logo"
            src={profile.logo}
            alt={profile.name}
            onError={(e) => { e.target.style.display = 'none'; }}
          />
        ) : (
          <div
            className="profile-logo"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'var(--primary-light)',
              color: 'var(--primary)',
              fontWeight: 700,
              fontSize: '1rem',
            }}
          >
            {symbol.slice(0, 2)}
          </div>
        )}
        <div className="profile-info">
          <h2>{profile.name}</h2>
          <div className="profile-meta">
            {profile.industry && (
              <>
                <Building2 size={12} />
                <span>{profile.industry}</span>
              </>
            )}
            {profile.country && (
              <>
                <span>•</span>
                <Globe size={12} />
                <span>{profile.country}</span>
              </>
            )}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
        <div>
          <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Market Cap
          </div>
          <div style={{ fontSize: '1rem', fontWeight: 700, marginTop: 2 }}>
            {formatMarketCap(profile.marketCap)}
          </div>
        </div>
        {profile.exchange && (
          <div>
            <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Exchange
            </div>
            <div style={{ fontSize: '1rem', fontWeight: 700, marginTop: 2 }}>
              {profile.exchange}
            </div>
          </div>
        )}
        {profile.ipo && (
          <div>
            <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              IPO Date
            </div>
            <div style={{ fontSize: '1rem', fontWeight: 700, marginTop: 2 }}>
              {profile.ipo}
            </div>
          </div>
        )}
        {profile.webUrl && (
          <div>
            <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Website
            </div>
            <a
              href={profile.webUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--primary)', marginTop: 2, display: 'block' }}
            >
              {profile.webUrl.replace('https://', '').replace('http://', '').replace(/\/$/, '')}
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
