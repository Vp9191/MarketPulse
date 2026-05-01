import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000',
  timeout: 15000,
});

/**
 * Get a real-time stock quote.
 * @param {string} symbol
 * @returns {Promise<Object>} { symbol, price, change, changePercent, high, low, open, previousClose }
 */
export async function getQuote(symbol) {
  const { data } = await api.get(`/api/market/quote/${symbol}`);
  return data;
}

/**
 * Get accumulated chart data for a symbol.
 * @param {string} symbol
 * @returns {Promise<Object>} { symbol, series: [{timestamp, close, high, low, open}], count }
 */
export async function getChart(symbol) {
  const { data } = await api.get(`/api/market/chart/${symbol}`);
  return data;
}

/**
 * Search for symbols.
 * @param {string} query
 * @returns {Promise<Array>} [{ symbol, name, type, displaySymbol }]
 */
export async function searchSymbols(query) {
  const { data } = await api.get('/api/market/search', { params: { q: query } });
  return data;
}

/**
 * Get company profile.
 * @param {string} symbol
 * @returns {Promise<Object>} { symbol, name, industry, logo, marketCap, ... }
 */
export async function getProfile(symbol) {
  const { data } = await api.get(`/api/market/profile/${symbol}`);
  return data;
}

/**
 * Get company news (last 7 days).
 * @param {string} symbol
 * @returns {Promise<Array>} [{ headline, summary, source, url, image, datetime }]
 */
export async function getNews(symbol) {
  const { data } = await api.get(`/api/market/news/${symbol}`);
  return data;
}

/**
 * Get general market news.
 * @returns {Promise<Array>}
 */
export async function getGeneralNews() {
  const { data } = await api.get('/api/market/news-general');
  return data;
}

/**
 * Get analyst recommendations.
 * @param {string} symbol
 * @returns {Promise<Array>} [{ period, strongBuy, buy, hold, sell, strongSell }]
 */
export async function getRecommendations(symbol) {
  const { data } = await api.get(`/api/market/recommendations/${symbol}`);
  return data;
}

/**
 * Get US market open/close status.
 * @returns {Promise<Object>} { isOpen, session, holiday, exchange }
 */
export async function getMarketStatus() {
  const { data } = await api.get('/api/market/market-status');
  return data;
}

export default api;
