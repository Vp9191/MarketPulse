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
 * Get the alerts subcollection reference for a user.
 */
function alertsRef(uid) {
  return collection(db, 'users', uid, 'alerts');
}

/**
 * Get all alerts for a user.
 * @param {string} uid
 * @returns {Promise<Array>}
 */
export async function getAlerts(uid) {
  try {
    const q = query(alertsRef(uid), orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (err) {
    console.warn('[alertService] orderBy failed, fetching unordered:', err.message);
    const snapshot = await getDocs(alertsRef(uid));
    return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
  }
}

/**
 * Add a new price alert.
 * @param {string} uid
 * @param {{ symbol, condition, targetPrice }} alert
 * @returns {Promise<string>} doc ID
 */
export async function addAlert(uid, alert) {
  const docRef = await addDoc(alertsRef(uid), {
    symbol: alert.symbol.toUpperCase(),
    condition: alert.condition, // 'above' or 'below'
    targetPrice: Number(alert.targetPrice),
    triggered: false,
    createdAt: serverTimestamp(),
  });
  return docRef.id;
}

/**
 * Update an existing alert (e.g. mark as triggered).
 * @param {string} uid
 * @param {string} alertId
 * @param {Object} updates
 */
export async function updateAlert(uid, alertId, updates) {
  const docRef = doc(db, 'users', uid, 'alerts', alertId);
  await updateDoc(docRef, updates);
}

/**
 * Delete an alert.
 * @param {string} uid
 * @param {string} alertId
 */
export async function deleteAlert(uid, alertId) {
  const docRef = doc(db, 'users', uid, 'alerts', alertId);
  await deleteDoc(docRef);
}

