import { openDB } from 'idb';

const DB_NAME = 'kavachkosh-db';
const DB_VERSION = 1;
const STORES = ['contracts', 'wage_logs', 'claims'];

function createClientId(prefix) {
  if (globalThis.crypto?.randomUUID) {
    return `${prefix}_${globalThis.crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Opens (and upgrades if needed) the offline IndexedDB store for KavachKosh.
 */
export function getDb() {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      for (const storeName of STORES) {
        if (!db.objectStoreNames.contains(storeName)) {
          const store = db.createObjectStore(storeName, { keyPath: 'client_id' });
          store.createIndex('by_created_at', 'created_at');
          if (storeName !== 'contracts') {
            store.createIndex('by_contract_client_id', 'contract_client_id');
          }
        }
      }
    },
  });
}

async function saveRecord(storeName, prefix, record) {
  const db = await getDb();
  const now = new Date().toISOString();
  const normalized = {
    ...record,
    client_id: record.client_id || createClientId(prefix),
    created_at: record.created_at || now,
    updated_at: now,
    synced: record.synced === true,
  };
  await db.put(storeName, normalized);
  return normalized;
}

async function getAllRecords(storeName) {
  const db = await getDb();
  const rows = await db.getAll(storeName);
  return rows.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
}

export function saveContractLocal(contract) {
  return saveRecord('contracts', 'contract', contract);
}

export function getContractsLocal() {
  return getAllRecords('contracts');
}

export async function getContractByIdLocal(clientId) {
  const db = await getDb();
  return db.get('contracts', clientId);
}

export function saveWageLogLocal(wageLog) {
  return saveRecord('wage_logs', 'wage', wageLog);
}

export function getWageLogsLocal() {
  return getAllRecords('wage_logs');
}

export function saveClaimLocal(claim) {
  return saveRecord('claims', 'claim', claim);
}

export function getClaimsLocal() {
  return getAllRecords('claims');
}

export async function getUnsyncedRecords() {
  const [contracts, wage_logs, claims] = await Promise.all([
    getContractsLocal(),
    getWageLogsLocal(),
    getClaimsLocal(),
  ]);
  return {
    contracts: contracts.filter((row) => !row.synced),
    wage_logs: wage_logs.filter((row) => !row.synced),
    claims: claims.filter((row) => !row.synced),
  };
}

export async function markRecordSynced(storeName, clientId, remoteId = null) {
  if (!STORES.includes(storeName)) {
    throw new Error(`Invalid localStore name: ${storeName}`);
  }
  const db = await getDb();
  const existing = await db.get(storeName, clientId);
  if (!existing) {
    return null;
  }
  const updated = {
    ...existing,
    synced: true,
    remote_id: remoteId ?? existing.remote_id ?? null,
    synced_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  await db.put(storeName, updated);
  return updated;
}

export async function clearLocalStore() {
  const db = await getDb();
  await Promise.all(STORES.map((storeName) => db.clear(storeName)));
}

/**
 * Permanently wipes all worker data from IndexedDB and local session storage.
 */
export async function clearAllLocalData() {
  try {
    await clearLocalStore();
  } catch {
    /* IndexedDB may be unavailable in restricted contexts */
  }

  try {
    const storage = globalThis.localStorage;
    if (storage) {
      const keysToRemove = [];
      for (let i = 0; i < storage.length; i += 1) {
        const key = storage.key(i);
        if (key && key.startsWith('kavachkosh.')) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((key) => storage.removeItem(key));
    }
  } catch {
    /* ignore storage access errors */
  }
}
