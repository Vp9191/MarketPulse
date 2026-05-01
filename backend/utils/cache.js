/**
 * In-memory TTL cache to protect Alpha Vantage free-tier limits.
 * 25 requests/day, 5 requests/minute.
 */

class Cache {
  constructor() {
    this.store = new Map();
  }

  /**
   * Get cached value if not expired.
   * @param {string} key
   * @returns {*|null}
   */
  get(key) {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiry) {
      this.store.delete(key);
      return null;
    }
    return entry.value;
  }

  /**
   * Set a value with TTL in seconds.
   * @param {string} key
   * @param {*} value
   * @param {number} ttlSeconds
   */
  set(key, value, ttlSeconds = 300) {
    this.store.set(key, {
      value,
      expiry: Date.now() + ttlSeconds * 1000,
    });
  }

  /**
   * Get stale (expired) data for graceful degradation.
   * @param {string} key
   * @returns {*|null}
   */
  getStale(key) {
    const entry = this.store.get(key);
    return entry ? entry.value : null;
  }

  /**
   * Check if key exists (fresh or stale).
   * @param {string} key
   * @returns {boolean}
   */
  has(key) {
    return this.store.has(key);
  }

  /**
   * Delete a specific key.
   * @param {string} key
   */
  delete(key) {
    this.store.delete(key);
  }

  /**
   * Clear entire cache.
   */
  clear() {
    this.store.clear();
  }

  /**
   * Get number of items in cache (including expired).
   * @returns {number}
   */
  get size() {
    return this.store.size;
  }
}

// Cache TTL presets (in seconds)
Cache.TTL = {
  SYMBOL_SEARCH: 1800,       // 30 minutes
  TIME_SERIES_DAILY: 900,    // 15 minutes
  GLOBAL_QUOTE: 300,         // 5 minutes
  TIME_SERIES_INTRADAY: 300, // 5 minutes
  CURRENCY_EXCHANGE_RATE: 120, // 2 minutes
  MARKET_STATUS: 3600,       // 60 minutes
};

module.exports = new Cache();
module.exports.Cache = Cache;
