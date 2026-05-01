import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * Custom hook for polling market data with auto-pause on tab hidden.
 *
 * @param {Function} fetchFn - Async function to call on each poll
 * @param {number} intervalMs - Polling interval in milliseconds (default: 60000)
 * @param {boolean} enabled - Whether polling is active
 * @returns {{ data, loading, error, refresh }}
 */
export default function useMarketPolling(fetchFn, intervalMs = 60000, enabled = true) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const intervalRef = useRef(null);

  const doFetch = useCallback(async (showLoading = false) => {
    if (showLoading) setLoading(true);
    try {
      const result = await fetchFn();
      setData(result);
      setError(null);
    } catch (err) {
      console.error('[useMarketPolling] error:', err.message);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [fetchFn]); // ← depend on fetchFn directly so doFetch updates when it changes

  // Initial fetch + polling — re-runs when doFetch changes (i.e. when fetchFn changes)
  useEffect(() => {
    if (!enabled) return;

    doFetch(true);

    intervalRef.current = setInterval(() => doFetch(false), intervalMs);
    return () => clearInterval(intervalRef.current);
  }, [doFetch, intervalMs, enabled]);

  // Pause polling when tab is hidden (Page Visibility API)
  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden) {
        clearInterval(intervalRef.current);
      } else {
        doFetch(false);
        intervalRef.current = setInterval(() => doFetch(false), intervalMs);
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      clearInterval(intervalRef.current);
    };
  }, [doFetch, intervalMs]);

  const refresh = useCallback(() => doFetch(true), [doFetch]);

  return { data, loading, error, refresh };
}
