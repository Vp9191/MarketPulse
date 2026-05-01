/**
 * Finnhub response parser & normalizer.
 * Converts Finnhub's compact JSON into human-readable objects.
 */

/**
 * Parse a /quote response into a normalized quote object.
 * Finnhub returns: { c, d, dp, h, l, o, pc, t }
 */
function parseQuote(data, symbol) {
  if (!data || data.c === 0 && data.d === null) return null;
  return {
    symbol: symbol.toUpperCase(),
    price: data.c,
    change: data.d,
    changePercent: data.dp,
    high: data.h,
    low: data.l,
    open: data.o,
    previousClose: data.pc,
    timestamp: data.t,
  };
}

/**
 * Parse a /search response into a clean array.
 * Finnhub returns: { count, result: [{ description, displaySymbol, symbol, type }] }
 */
function parseSearchResults(data) {
  if (!data || !data.result) return [];
  return data.result
    .filter((r) => r.type === 'Common Stock' || r.type === 'ADR' || r.type === 'ETF')
    .slice(0, 10)
    .map((r) => ({
      symbol: r.symbol,
      name: r.description,
      type: r.type,
      displaySymbol: r.displaySymbol,
    }));
}

/**
 * Parse a /stock/profile2 response.
 * Already clean, just normalize field names.
 */
function parseProfile(data) {
  if (!data || !data.ticker) return null;
  return {
    symbol: data.ticker,
    name: data.name,
    country: data.country,
    currency: data.currency,
    industry: data.finnhubIndustry,
    logo: data.logo,
    marketCap: data.marketCapitalization,
    webUrl: data.weburl,
    ipo: data.ipo,
    exchange: data.exchange,
  };
}

/**
 * Parse /company-news response into simplified articles.
 */
function parseNews(data) {
  if (!Array.isArray(data)) return [];
  return data.slice(0, 20).map((a) => ({
    id: a.id,
    headline: a.headline,
    summary: a.summary,
    source: a.source,
    url: a.url,
    image: a.image,
    category: a.category,
    datetime: a.datetime,
    related: a.related,
  }));
}

/**
 * Parse /stock/recommendation response.
 */
function parseRecommendations(data) {
  if (!Array.isArray(data)) return [];
  return data.slice(0, 6).map((r) => ({
    period: r.period,
    strongBuy: r.strongBuy,
    buy: r.buy,
    hold: r.hold,
    sell: r.sell,
    strongSell: r.strongSell,
    symbol: r.symbol,
  }));
}

/**
 * Check for Finnhub API errors.
 * Finnhub returns { error: "message" } on errors.
 */
function checkError(data) {
  if (data && data.error) {
    return { isError: true, message: data.error };
  }
  return { isError: false, message: null };
}

module.exports = {
  parseQuote,
  parseSearchResults,
  parseProfile,
  parseNews,
  parseRecommendations,
  checkError,
};
