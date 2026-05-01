import {
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from './firebase';

/**
 * Get the watchlist subcollection reference for a user.
 */
function watchlistRef(uid) {
  return collection(db, 'users', uid, 'watchlist');
}

/**
 * Get all watchlist items for a user.
 * @param {string} uid
 * @returns {Promise<Array>}
 */
export async function getWatchlist(uid) {
  try {
    const snapshot = await getDocs(watchlistRef(uid));
    return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (err) {
    console.warn('[watchlistService] getWatchlist error:', err.message);
    return [];
  }
}

/**
 * Add a symbol to the watchlist. Uses symbol as doc ID to prevent duplicates.
 * @param {string} uid
 * @param {{ symbol: string, name?: string, type?: string }} item
 */
export async function addToWatchlist(uid, item) {
  const symbol = item.symbol.toUpperCase();
  const docRef = doc(db, 'users', uid, 'watchlist', symbol);
  await setDoc(docRef, {
    symbol,
    name: item.name || symbol,
    type: item.type || 'stock',
    addedAt: serverTimestamp(),
  });
}

/**
 * Remove a symbol from the watchlist.
 * @param {string} uid
 * @param {string} symbol
 */
export async function removeFromWatchlist(uid, symbol) {
  const docRef = doc(db, 'users', uid, 'watchlist', symbol.toUpperCase());
  await deleteDoc(docRef);
}

/**
 * Check if a symbol is in the watchlist.
 * @param {Array} watchlist
 * @param {string} symbol
 * @returns {boolean}
 */
export function isInWatchlist(watchlist, symbol) {
  return watchlist.some((item) => item.symbol === symbol.toUpperCase());
}
