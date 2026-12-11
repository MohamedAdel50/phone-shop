// Storage for the shop. IndexedDB is the source of truth, localStorage is a mirror
// so a browser that blocks IndexedDB (private mode on some phones) still works.

const DB_NAME = 'phone-shop';
const DB_VERSION = 1;
const STORE = 'kv';
const KEY = 'state';
const LS_KEY = 'phone-shop:state';

function openDB() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB غير متاح'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('فشل فتح قاعدة البيانات'));
    request.onblocked = () => reject(new Error('قاعدة البيانات مقفولة في تاب تاني'));
  });
}

async function withStore(mode, run) {
  const db = await openDB();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const store = tx.objectStore(STORE);
      let result;
      try {
        result = run(store);
      } catch (error) {
        reject(error);
        return;
      }
      tx.oncomplete = () => resolve(result && result.result !== undefined ? result.result : undefined);
      tx.onerror = () => reject(tx.error || new Error('فشل الوصول للتخزين'));
      tx.onabort = () => reject(tx.error || new Error('اتلغى الحفظ'));
    });
  } finally {
    db.close();
  }
}

export async function loadState() {
  try {
    const value = await withStore('readonly', (store) => store.get(KEY));
    if (value) return value;
  } catch (error) {
    console.warn('IndexedDB read failed, trying localStorage', error);
  }
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) return JSON.parse(raw);
  } catch (error) {
    console.warn('localStorage read failed', error);
  }
  return null;
}

export async function saveState(state) {
  let saved = false;
  try {
    await withStore('readwrite', (store) => store.put(state, KEY));
    saved = true;
  } catch (error) {
    console.warn('IndexedDB write failed, keeping the localStorage copy', error);
  }
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(state));
    saved = true;
  } catch (error) {
    console.warn('localStorage write failed', error);
  }
  return saved;
}

/** Ask the browser to keep this origin's data instead of clearing it under pressure. */
export async function requestPersistence() {
  try {
    if (navigator.storage && navigator.storage.persist) {
      return await navigator.storage.persist();
    }
  } catch (error) {
    console.warn('persist() failed', error);
  }
  return false;
}

export async function storageEstimate() {
  try {
    if (navigator.storage && navigator.storage.estimate) return await navigator.storage.estimate();
  } catch (error) {
    console.warn('estimate() failed', error);
  }
  return null;
}
