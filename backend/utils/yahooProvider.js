/**
 * Yahoo Finance provider — used for Indian (NSE/BSE) and other
 * international stocks that Finnhub's free tier doesn't cover.
 *
 * Endpoints:
 *   - Chart/Quote: https://query1.finance.yahoo.com/v8/finance/chart/{symbol}
 *   - Search:      https://query2.finance.yahoo.com/v1/finance/search?q={query}
 */

const axios = require('axios');
const cache = require('./cache');

const YAHOO_CHART = 'https://query1.finance.yahoo.com/v8/finance/chart';
const YAHOO_SEARCH = 'https://query2.finance.yahoo.com/v1/finance/search';

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
};

/**
 * Determine if a symbol should be routed through Yahoo Finance.
 * Indian exchanges: .NS (NSE), .BO (BSE)
 * Other international: .L (London), .T (Tokyo), .HK, .AX, etc.
 */
function isYahooSymbol(symbol) {
  return /\.(NS|BO|BSE|L|T|HK|AX|DE|PA|TO|V|SA|SI|KS|TW)$/i.test(symbol);
}

/**
 * Fetch a quote for a Yahoo Finance symbol.
 * Uses the v8 chart endpoint with range=1d to get current price data.
 */
async function getQuote(symbol) {
  const cacheKey = `yquote:${symbol}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;

  const { data } = await axios.get(`${YAHOO_CHART}/${symbol}`, {
    params: { interval: '1d', range: '1d' },
    headers: HEADERS,
    timeout: 10000,
  });

  const result = data?.chart?.result?.[0];
  if (!result) return null;

  const meta = result.meta;
  const quote = {
    symbol: meta.symbol,
    price: meta.regularMarketPrice,
    change: +(meta.regularMarketPrice - meta.chartPreviousClose).toFixed(2),
    changePercent: +(((meta.regularMarketPrice - meta.chartPreviousClose) / meta.chartPreviousClose) * 100).toFixed(4),
    high: meta.regularMarketDayHigh || meta.regularMarketPrice,
    low: meta.regularMarketDayLow || meta.regularMarketPrice,
    open: meta.regularMarketDayHigh ? meta.regularMarketPrice : 0,
    previousClose: meta.chartPreviousClose,
    timestamp: meta.regularMarketTime,
    currency: meta.currency,
    exchange: meta.fullExchangeName || meta.exchangeName,
  };

  cache.set(cacheKey, quote, 30);
  return quote;
}

/**
 * Search for symbols via Yahoo Finance.
 * Covers all international exchanges.
 */
async function search(query) {
  const cacheKey = `ysearch:${query.toLowerCase()}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;

  const { data } = await axios.get(YAHOO_SEARCH, {
    params: { q: query, quotesCount: 10, newsCount: 0 },
    headers: HEADERS,
    timeout: 10000,
  });

  const results = (data?.quotes || [])
    .filter((q) => q.quoteType === 'EQUITY' || q.quoteType === 'ETF')
    .slice(0, 10)
    .map((q) => ({
      symbol: q.symbol,
      name: q.longname || q.shortname,
      type: q.quoteType === 'EQUITY' ? 'Common Stock' : q.quoteType,
      displaySymbol: q.symbol,
      exchange: q.exchDisp || q.exchange,
      sector: q.sectorDisp || q.sector,
    }));

  cache.set(cacheKey, results, 300);
  return results;
}

/**
 * Get company profile from Yahoo Finance chart meta data.
 * Yahoo doesn't have a dedicated free profile API, so we extract
 * what we can from the chart meta.
 */
async function getProfile(symbol) {
  const cacheKey = `yprofile:${symbol}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;

  const { data } = await axios.get(`${YAHOO_CHART}/${symbol}`, {
    params: { interval: '1d', range: '5d' },
    headers: HEADERS,
    timeout: 10000,
  });

  const meta = data?.chart?.result?.[0]?.meta;
  if (!meta) return null;

  const profile = {
    symbol: meta.symbol,
    name: meta.longName || meta.shortName || meta.symbol,
    currency: meta.currency,
    exchange: meta.fullExchangeName || meta.exchangeName,
    // Yahoo chart meta doesn't include industry/logo, but we provide what's available
    industry: null,
    logo: null,
    marketCap: null,
    webUrl: null,
    ipo: null,
    country: null,
  };

  cache.set(cacheKey, profile, 3600);
  return profile;
}

/**
 * Get company news via Yahoo Finance search (limited).
 * Yahoo's search endpoint can return news.
 */
async function getNews(symbol) {
  const cacheKey = `ynews:${symbol}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;

  const { data } = await axios.get(YAHOO_SEARCH, {
    params: { q: symbol, quotesCount: 0, newsCount: 10 },
    headers: HEADERS,
    timeout: 10000,
  });

  const news = (data?.news || []).slice(0, 10).map((n, i) => ({
    id: n.uuid || `y-${i}`,
    headline: n.title,
    summary: '',
    source: n.publisher,
    url: n.link,
    image: n.thumbnail?.resolutions?.[0]?.url || '',
    category: 'company',
    datetime: Math.floor(new Date(n.providerPublishTime).getTime() / 1000),
    related: symbol,
  }));

  cache.set(cacheKey, news, 300);
  return news;
}

module.exports = {
  isYahooSymbol,
  getQuote,
  search,
  getProfile,
  getNews,
};
