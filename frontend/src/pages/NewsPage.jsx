import { useState, useEffect, useCallback } from 'react';
import {
  Newspaper,
  ExternalLink,
  Loader2,
  BookmarkCheck,
  Globe,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getNews, getGeneralNews } from '../services/marketApi';
import { getWatchlist } from '../services/watchlistService';

function timeAgo(unixTimestamp) {
  const now = Date.now() / 1000;
  const diff = now - unixTimestamp;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export default function NewsPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('following');
  const [followingNews, setFollowingNews] = useState([]);
  const [allNews, setAllNews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [watchlistSymbols, setWatchlistSymbols] = useState([]);

  // Load watchlist symbols for "Following" tab
  useEffect(() => {
    if (!user) return;
    getWatchlist(user.uid).then((items) => {
      setWatchlistSymbols(items.map((i) => i.symbol));
    });
  }, [user]);

  // Fetch "Following" news — aggregates news for all watchlist symbols
  const loadFollowingNews = useCallback(async () => {
    if (watchlistSymbols.length === 0) {
      setFollowingNews([]);
      return;
    }
    setLoading(true);
    try {
      // Fetch news for each watchlist symbol (max 5 to conserve API calls)
      const symbolsToFetch = watchlistSymbols.slice(0, 5);
      const results = await Promise.all(
        symbolsToFetch.map((s) => getNews(s).catch(() => []))
      );
      // Merge, dedupe by id, sort by datetime desc
      const merged = results.flat();
      const seen = new Set();
      const unique = merged.filter((a) => {
        if (seen.has(a.id)) return false;
        seen.add(a.id);
        return true;
      });
      unique.sort((a, b) => b.datetime - a.datetime);
      setFollowingNews(unique.slice(0, 30));
    } catch (err) {
      console.error('[NewsPage] following error:', err);
    } finally {
      setLoading(false);
    }
  }, [watchlistSymbols]);

  // Fetch "All" news — market-wide general news
  const loadAllNews = useCallback(async () => {
    setLoading(true);
    try {
      const news = await getGeneralNews();
      setAllNews(news);
    } catch (err) {
      console.error('[NewsPage] general error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'following') {
      loadFollowingNews();
    } else {
      loadAllNews();
    }
  }, [activeTab, loadFollowingNews, loadAllNews]);

  const currentNews = activeTab === 'following' ? followingNews : allNews;

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <div>
          <h1>Market News</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginTop: 4 }}>
            Stay updated with the latest market news
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs" style={{ maxWidth: 320 }}>
        <button
          type="button"
          className={`tab ${activeTab === 'following' ? 'active' : ''}`}
          onClick={() => setActiveTab('following')}
        >
          <BookmarkCheck size={14} style={{ marginRight: 6, verticalAlign: 'text-bottom' }} />
          Following
        </button>
        <button
          type="button"
          className={`tab ${activeTab === 'all' ? 'active' : ''}`}
          onClick={() => setActiveTab('all')}
        >
          <Globe size={14} style={{ marginRight: 6, verticalAlign: 'text-bottom' }} />
          All News
        </button>
      </div>

      {/* Empty state for Following with no watchlist */}
      {activeTab === 'following' && watchlistSymbols.length === 0 && !loading && (
        <div className="card" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <Newspaper size={40} style={{ color: 'var(--text-muted)', marginBottom: 12 }} />
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
            Add symbols to your <strong>Watchlist</strong> to see personalized news
          </p>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}>
          <Loader2 size={28} className="spin" style={{ color: 'var(--primary)' }} />
        </div>
      )}

      {/* News Grid */}
      {!loading && currentNews.length > 0 && (
        <div className="news-grid">
          {currentNews.map((article) => (
            <a
              key={article.id || article.headline}
              href={article.url}
              target="_blank"
              rel="noopener noreferrer"
              className="news-card"
            >
              {article.image && (
                <img
                  className="news-card-image"
                  src={article.image}
                  alt=""
                  onError={(e) => { e.target.style.display = 'none'; }}
                />
              )}
              <div className="news-card-content">
                <div className="news-card-headline">{article.headline}</div>
                {article.summary && (
                  <div className="news-card-summary">{article.summary}</div>
                )}
                <div className="news-card-meta">
                  <span>{article.source}</span>
                  <span>•</span>
                  <span>{timeAgo(article.datetime)}</span>
                  {article.related && (
                    <>
                      <span>•</span>
                      <span style={{ color: 'var(--primary)', fontWeight: 600 }}>
                        {article.related}
                      </span>
                    </>
                  )}
                  <ExternalLink size={10} />
                </div>
              </div>
            </a>
          ))}
        </div>
      )}

      {/* No news found */}
      {!loading && currentNews.length === 0 && (activeTab === 'all' || watchlistSymbols.length > 0) && (
        <div className="card" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <Newspaper size={40} style={{ color: 'var(--text-muted)', marginBottom: 12 }} />
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
            No news found
          </p>
        </div>
      )}
    </div>
  );
}
