const express = require('express');
const axios = require('axios');
const cache = require('../utils/cache');
const {
  parseQuote,
  parseSearchResults,
  parseProfile,
  parseNews,
  parseRecommendations,
  checkError,
} = require('../utils/finnhubParser');
const yahoo = require('../utils/yahooProvider');

const router = express.Router();

const FH_BASE = 'https://finnhub.io/api/v1';
const API_KEY = () => process.env.FINNHUB_API_KEY;
// ─── In-memory quote history for chart accumulation ──────────────────────────
// Stores last 200 data points per symbol
// Deduplicates: only stores a new point if price changed or 5+ min elapsed
const quoteHistory = {};
const MAX_HISTORY = 200;

function pushQuoteHistory(symbol, quote) {
  if (!quoteHistory[symbol]) quoteHistory[symbol] = [];
  const history = quoteHistory[symbol];
  const now = Date.now();

  // Skip duplicate: same price and less than 5 min since last point
  if (history.length > 0) {
    const last = history[history.length - 1];
    const elapsed = now - new Date(last.timestamp).getTime();
    if (last.price === quote.price && elapsed < 5 * 60 * 1000) {
      return; // Skip — no new information
    }
  }

  history.push({
    timestamp: new Date(now).toISOString(),
    price: quote.price,
    high: quote.high,
    low: quote.low,
    open: quote.open,
  });

  if (history.length > MAX_HISTORY) {
    quoteHistory[symbol] = history.slice(-MAX_HISTORY);
  }
}

// ─── Helper: fetch from Finnhub with caching ────────────────────────────────
async function fetchFinnhub(path, params, cacheKey, ttl = 60) {
  // Check fresh cache first
  const cached = cache.get(cacheKey);
  if (cached) {
    return { data: cached, fromCache: true };
  }

  try {
    const response = await axios.get(`${FH_BASE}${path}`, {
      params: { ...params, token: API_KEY() },
      timeout: 10000,
    });

    const data = response.data;

    // Check for Finnhub errors
    const errorCheck = checkError(data);
    if (errorCheck.isError) {
      const stale = cache.getStale(cacheKey);
      if (stale) return { data: stale, fromCache: true, rateLimited: true };
      throw new Error(errorCheck.message);
    }

    // Cache the response
    cache.set(cacheKey, data, ttl);
    return { data, fromCache: false };
  } catch (error) {
    // On error, try stale cache
    const stale = cache.getStale(cacheKey);
    if (stale) return { data: stale, fromCache: true, stale: true };
    throw error;
  }
}

// ─── GET /quote/:symbol ─────────────────────────────────────────────────────
router.get('/quote/:symbol', async (req, res) => {
  const symbol = req.params.symbol.toUpperCase();
  try {
    let parsed;

    if (yahoo.isYahooSymbol(symbol)) {
      // Route through Yahoo Finance for Indian/international stocks
      parsed = await yahoo.getQuote(symbol);
    } else {
      // Route through Finnhub for US stocks
      const { data, fromCache } = await fetchFinnhub(
        '/quote',
        { symbol },
        `quote:${symbol}`,
        30
      );
      parsed = parseQuote(data, symbol);
    }

    if (!parsed) {
      return res.status(404).json({ error: `No quote data for ${symbol}` });
    }

    // Accumulate for chart history
    pushQuoteHistory(symbol, parsed);
    res.json(parsed);
  } catch (err) {
    console.error(`[quote] ${err.message}`);
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /chart/:symbol ─────────────────────────────────────────────────────
// Returns accumulated quote history for charting
router.get('/chart/:symbol', (req, res) => {
  const symbol = req.params.symbol.toUpperCase();
  const history = quoteHistory[symbol] || [];

  res.json({
    symbol,
    series: history.map((h) => ({
      timestamp: h.timestamp,
      close: h.price,
      high: h.high,
      low: h.low,
      open: h.open,
    })),
    count: history.length,
  });
});

// ─── GET /search?q=keyword ──────────────────────────────────────────────────
// Merges results from both Finnhub (US) and Yahoo Finance (international)
router.get('/search', async (req, res) => {
  const q = req.query.q;
  if (!q) return res.status(400).json({ error: 'Query parameter "q" is required' });

  try {
    // Fetch from both providers in parallel
    const [finnhubResult, yahooResult] = await Promise.allSettled([
      fetchFinnhub('/search', { q }, `search:${q.toLowerCase()}`, 300)
        .then(({ data }) => parseSearchResults(data)),
      yahoo.search(q),
    ]);

    const fhResults = finnhubResult.status === 'fulfilled' ? finnhubResult.value : [];
    const yhResults = yahooResult.status === 'fulfilled' ? yahooResult.value : [];

    // Merge and deduplicate by symbol, Finnhub first
    const seen = new Set();
    const merged = [];
    for (const item of [...fhResults, ...yhResults]) {
      if (!seen.has(item.symbol)) {
        seen.add(item.symbol);
        merged.push(item);
      }
    }

    res.json(merged.slice(0, 15));
  } catch (err) {
    console.error(`[search] ${err.message}`);
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /profile/:symbol ───────────────────────────────────────────────────
router.get('/profile/:symbol', async (req, res) => {
  const symbol = req.params.symbol.toUpperCase();
  try {
    let parsed;

    if (yahoo.isYahooSymbol(symbol)) {
      parsed = await yahoo.getProfile(symbol);
    } else {
      const { data } = await fetchFinnhub(
        '/stock/profile2',
        { symbol },
        `profile:${symbol}`,
        3600
      );
      parsed = parseProfile(data);
    }

    if (!parsed) {
      return res.status(404).json({ error: `No profile for ${symbol}` });
    }

    res.json(parsed);
  } catch (err) {
    console.error(`[profile] ${err.message}`);
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /news/:symbol ──────────────────────────────────────────────────────
router.get('/news/:symbol', async (req, res) => {
  const symbol = req.params.symbol.toUpperCase();

  try {
    let news;

    if (yahoo.isYahooSymbol(symbol)) {
      news = await yahoo.getNews(symbol);
    } else {
      // News from last 7 days via Finnhub
      const to = new Date().toISOString().split('T')[0];
      const from = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

      const { data } = await fetchFinnhub(
        '/company-news',
        { symbol, from, to },
        `news:${symbol}`,
        300
      );
      news = parseNews(data);
    }

    res.json(news);
  } catch (err) {
    console.error(`[news] ${err.message}`);
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /news-general ──────────────────────────────────────────────────────
// General market news (category=general)
router.get('/news-general', async (req, res) => {
  try {
    const { data } = await fetchFinnhub(
      '/news',
      { category: 'general' },
      'news:general',
      300
    );

    res.json(parseNews(data));
  } catch (err) {
    console.error(`[news-general] ${err.message}`);
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /recommendations/:symbol ──────────────────────────────────────────
router.get('/recommendations/:symbol', async (req, res) => {
  const symbol = req.params.symbol.toUpperCase();
  try {
    const { data } = await fetchFinnhub(
      '/stock/recommendation',
      { symbol },
      `recs:${symbol}`,
      1800 // 30 min cache
    );

    res.json(parseRecommendations(data));
  } catch (err) {
    console.error(`[recs] ${err.message}`);
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /market-status ─────────────────────────────────────────────────────
router.get('/market-status', async (req, res) => {
  try {
    const { data } = await fetchFinnhub(
      '/stock/market-status',
      { exchange: 'US' },
      'market-status',
      60 // 1 min cache
    );

    res.json({
      isOpen: data.isOpen,
      session: data.session,
      holiday: data.holiday,
      exchange: data.exchange,
    });
  } catch (err) {
    console.error(`[market-status] ${err.message}`);
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /status (cache status) ─────────────────────────────────────────────
router.get('/status', (req, res) => {
  res.json({
    provider: 'Finnhub',
    rateLimit: '60 req/min',
    cache: cache.getStats(),
    chartSymbols: Object.keys(quoteHistory),
  });
});

module.exports = router;
