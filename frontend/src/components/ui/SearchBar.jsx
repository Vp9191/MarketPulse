import { useState, useEffect, useRef, useCallback } from 'react';
import { Search, X, Loader2 } from 'lucide-react';
import { searchSymbols } from '../../services/marketApi';

export default function SearchBar({ onSelect, placeholder = 'Search stocks, crypto…' }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const debounceRef = useRef(null);

  const doSearch = useCallback(async (q) => {
    if (!q || q.trim().length < 1) {
      setResults([]);
      setOpen(false);
      return;
    }
    setLoading(true);
    try {
      const data = await searchSymbols(q);
      setResults(data || []);
      setOpen(data && data.length > 0);
    } catch (err) {
      console.error('Search error:', err);
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => doSearch(query), 500);
    return () => clearTimeout(debounceRef.current);
  }, [query, doSearch]);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleSelect = (item) => {
    setOpen(false);
    setQuery('');
    setResults([]);
    onSelect?.(item);
  };

  const handleClear = () => {
    setQuery('');
    setResults([]);
    setOpen(false);
  };

  return (
    <div className="search-bar" ref={containerRef}>
      <div className="search-bar-icon">
        {loading ? <Loader2 size={16} className="spin" /> : <Search size={16} />}
      </div>
      <input
        type="text"
        placeholder={placeholder}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => results.length > 0 && setOpen(true)}
        id="search-input"
      />
      {query && (
        <button
          onClick={handleClear}
          style={{
            position: 'absolute',
            right: 12,
            top: '50%',
            transform: 'translateY(-50%)',
            color: 'var(--text-muted)',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            padding: 4,
          }}
        >
          <X size={14} />
        </button>
      )}

      {open && results.length > 0 && (
        <div className="search-dropdown">
          {results.map((item, i) => (
            <div
              key={`${item.symbol}-${i}`}
              className="search-item"
              onClick={() => handleSelect(item)}
            >
              <div>
                <div className="search-item-symbol">{item.symbol}</div>
                <div className="search-item-name">{item.name}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div className="search-item-type">{item.type}</div>
                <div className="search-item-type">{item.region}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
