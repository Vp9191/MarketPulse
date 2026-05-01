import {
  collection,
  doc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from './firebase';

/**
 * Get the portfolio subcollection reference for a user.
 */
function portfolioRef(uid) {
  return collection(db, 'users', uid, 'portfolio');
}

/**
 * Get all portfolio holdings for a user.
 * @param {string} uid
 * @returns {Promise<Array>}
 */
export async function getPortfolio(uid) {
  try {
    // Try ordered query first (requires Firestore index)
    const q = query(portfolioRef(uid), orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (err) {
    // Fallback: query without ordering if index doesn't exist
    console.warn('[portfolioService] orderBy failed, fetching unordered:', err.message);
    const snapshot = await getDocs(portfolioRef(uid));
    return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
  }
}

/**
 * Add a new holding to the portfolio.
 * @param {string} uid
 * @param {{ symbol, name, shares, avgCost }} holding
 * @returns {Promise<string>} doc ID
 */
export async function addHolding(uid, holding) {
  const docRef = await addDoc(portfolioRef(uid), {
    symbol: holding.symbol.toUpperCase(),
    name: holding.name || holding.symbol,
    shares: Number(holding.shares),
    avgCost: Number(holding.avgCost),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
}

/**
 * Update an existing holding.
 * @param {string} uid
 * @param {string} holdingId
 * @param {Object} updates
 */
export async function updateHolding(uid, holdingId, updates) {
  const docRef = doc(db, 'users', uid, 'portfolio', holdingId);
  await updateDoc(docRef, {
    ...updates,
    updatedAt: serverTimestamp(),
  });
}

/**
 * Delete a holding.
 * @param {string} uid
 * @param {string} holdingId
 */
export async function deleteHolding(uid, holdingId) {
  const docRef = doc(db, 'users', uid, 'portfolio', holdingId);
  await deleteDoc(docRef);
}
