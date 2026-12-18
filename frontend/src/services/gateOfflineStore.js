const memory = { queue: [], history: [], config: null };
const DB_NAME = 'train-ticket-gate';
const DB_VERSION = 1;

function hasIndexedDb() {
  return typeof window !== 'undefined' && 'indexedDB' in window;
}

function openDb() {
  return new Promise((resolve, reject) => {
    if (!hasIndexedDb()) {
      resolve(null);
      return;
    }
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('scan_queue')) db.createObjectStore('scan_queue', { keyPath: 'idempotencyKey' });
      if (!db.objectStoreNames.contains('scan_history')) db.createObjectStore('scan_history', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('gate_config')) db.createObjectStore('gate_config', { keyPath: 'keyId' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function transaction(db, store, mode = 'readonly') {
  return db.transaction(store, mode).objectStore(store);
}

export async function putQueue(item) {
  const db = await openDb();
  if (!db) {
    memory.queue = [...memory.queue.filter((entry) => entry.idempotencyKey !== item.idempotencyKey), item];
    return item;
  }
  await new Promise((resolve, reject) => {
    const request = transaction(db, 'scan_queue', 'readwrite').put(item);
    request.onsuccess = resolve;
    request.onerror = () => reject(request.error);
  });
  db.close();
  return item;
}

export async function getQueue() {
  const db = await openDb();
  if (!db) return [...memory.queue];
  const items = await new Promise((resolve, reject) => {
    const request = transaction(db, 'scan_queue').getAll();
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
  db.close();
  return items;
}

export async function removeQueue(keys) {
  const keySet = new Set(keys);
  const db = await openDb();
  if (!db) {
    memory.queue = memory.queue.filter((item) => !keySet.has(item.idempotencyKey));
    return;
  }
  await new Promise((resolve, reject) => {
    const store = transaction(db, 'scan_queue', 'readwrite');
    let pending = keys.length;
    if (!pending) { resolve(); return; }
    keys.forEach((key) => {
      const request = store.delete(key);
      request.onsuccess = () => { pending -= 1; if (!pending) resolve(); };
      request.onerror = () => reject(request.error);
    });
  });
  db.close();
}

export async function putHistory(item) {
  const record = { ...item, id: item.id || `${Date.now()}-${Math.random()}` };
  const db = await openDb();
  if (!db) {
    memory.history = [record, ...memory.history].slice(0, 500);
    return record;
  }
  await new Promise((resolve, reject) => {
    const request = transaction(db, 'scan_history', 'readwrite').put(record);
    request.onsuccess = resolve;
    request.onerror = () => reject(request.error);
  });
  db.close();
  return record;
}

export async function getQueueCount() {
  return (await getQueue()).length;
}

export async function putConfig(config) {
  const db = await openDb();
  if (!db) { memory.config = config; return config; }
  await new Promise((resolve, reject) => {
    const request = transaction(db, 'gate_config', 'readwrite').put(config);
    request.onsuccess = resolve;
    request.onerror = () => reject(request.error);
  });
  db.close();
  return config;
}

export async function getConfig() {
  const db = await openDb();
  if (!db) return memory.config;
  const configs = await new Promise((resolve, reject) => {
    const request = transaction(db, 'gate_config').getAll();
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
  db.close();
  return configs.sort((a, b) => (b.fetchedAt || 0) - (a.fetchedAt || 0))[0] || null;
}
