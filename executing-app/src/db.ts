// Legacy IndexedDB helpers are retained only for migration reference. The
// authenticated workspace provider intentionally does not import this module.
import type { DemoState } from './types';

const DB_NAME = 'executing-web-overview';
const DB_VERSION = 1;
const STORE = 'demo-state';
const KEY = 'workspace';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Could not open IndexedDB'));
  });
}

export async function loadDemoState(): Promise<DemoState | null> {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const request = db.transaction(STORE, 'readonly').objectStore(STORE).get(KEY);
      request.onsuccess = () => resolve((request.result as DemoState | undefined) || null);
      request.onerror = () => reject(request.error || new Error('Could not read demo state'));
    });
  } finally {
    db.close();
  }
}

export async function saveDemoState(state: DemoState): Promise<void> {
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE, 'readwrite');
      transaction.objectStore(STORE).put(state, KEY);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error || new Error('Could not save demo state'));
      transaction.onabort = () => reject(transaction.error || new Error('Demo save was interrupted'));
    });
  } finally {
    db.close();
  }
}

export async function clearDemoState(): Promise<void> {
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE, 'readwrite');
      transaction.objectStore(STORE).delete(KEY);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error || new Error('Could not reset demo state'));
    });
  } finally {
    db.close();
  }
}
