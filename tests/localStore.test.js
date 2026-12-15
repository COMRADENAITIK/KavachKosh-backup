import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach } from 'vitest';
import {
  saveContractLocal,
  getContractsLocal,
  saveWageLogLocal,
  getWageLogsLocal,
  saveClaimLocal,
  getClaimsLocal,
  getUnsyncedRecords,
  markRecordSynced,
  clearLocalStore,
  clearAllLocalData,
} from '../src/db/localStore.js';

describe('localStore IndexedDB offline wrapper', () => {
  beforeEach(async () => {
    await clearLocalStore();
  });

  it('saves and retrieves contracts, wage_logs, and claims offline', async () => {
    const contract = await saveContractLocal({
      employer_name: 'Vikram Builders',
      work_type: 'Rajmistri',
      daily_wage_inr: 800,
      proof_hash: 'abc123',
    });
    const wageLog = await saveWageLogLocal({
      contract_client_id: contract.client_id,
      work_date: '2026-12-14',
      expected_wage_inr: 800,
      paid_wage_inr: 500,
    });
    const claim = await saveClaimLocal({
      contract_client_id: contract.client_id,
      target_authority: 'Assistant Labour Commissioner',
      amount_disputed_inr: 300,
    });

    const contracts = await getContractsLocal();
    const wageLogs = await getWageLogsLocal();
    const claims = await getClaimsLocal();

    expect(contracts).toHaveLength(1);
    expect(contracts[0].employer_name).toBe('Vikram Builders');
    expect(contracts[0].synced).toBe(false);

    expect(wageLogs).toHaveLength(1);
    expect(wageLogs[0].paid_wage_inr).toBe(500);

    expect(claims).toHaveLength(1);
    expect(claims[0].target_authority).toBe('Assistant Labour Commissioner');
  });

  it('tracks unsynced records and marks them synced cleanly', async () => {
    const saved = await saveContractLocal({ employer_name: 'Site B', work_type: 'Helper', daily_wage_inr: 550 });
    await saveWageLogLocal({ contract_client_id: saved.client_id, expected_wage_inr: 550, paid_wage_inr: 0 });

    const beforeSync = await getUnsyncedRecords();
    expect(beforeSync.contracts).toHaveLength(1);
    expect(beforeSync.wage_logs).toHaveLength(1);
    expect(beforeSync.claims).toHaveLength(0);

    await markRecordSynced('contracts', saved.client_id, 'remote-uuid-1');

    const afterSync = await getUnsyncedRecords();
    expect(afterSync.contracts).toHaveLength(0);
    expect(afterSync.wage_logs).toHaveLength(1);

    const allContracts = await getContractsLocal();
    expect(allContracts[0].synced).toBe(true);
    expect(allContracts[0].remote_id).toBe('remote-uuid-1');
  });

  it('wipes IndexedDB stores and kavachkosh.* localStorage session state on clearAllLocalData', async () => {
    await saveContractLocal({ employer_name: 'Ramesh', work_type: 'Mason', daily_wage_inr: 700, proof_hash: 'h1' });
    await saveWageLogLocal({ expected_wage_inr: 700, paid_wage_inr: 500 });
    await saveClaimLocal({ target_authority: 'ALC', amount_disputed_inr: 200 });

    const store = new Map();
    const fakeStorage = {
      get length() {
        return store.size;
      },
      key(idx) {
        return Array.from(store.keys())[idx] ?? null;
      },
      getItem(k) {
        return store.has(k) ? store.get(k) : null;
      },
      setItem(k, v) {
        store.set(k, String(v));
      },
      removeItem(k) {
        store.delete(k);
      },
    };
    fakeStorage.setItem('kavachkosh.worker', JSON.stringify({ phone: '9876543210', pin_hash: 'abc' }));
    fakeStorage.setItem('kavachkosh.lang', 'hi-IN');
    fakeStorage.setItem('unrelated.key', 'keep-me');

    const prevStorage = globalThis.localStorage;
    Object.defineProperty(globalThis, 'localStorage', { value: fakeStorage, configurable: true });
    try {
      await clearAllLocalData();
    } finally {
      Object.defineProperty(globalThis, 'localStorage', { value: prevStorage, configurable: true });
    }

    expect(await getContractsLocal()).toHaveLength(0);
    expect(await getWageLogsLocal()).toHaveLength(0);
    expect(await getClaimsLocal()).toHaveLength(0);
    expect(fakeStorage.getItem('kavachkosh.worker')).toBeNull();
    expect(fakeStorage.getItem('kavachkosh.lang')).toBeNull();
    expect(fakeStorage.getItem('unrelated.key')).toBe('keep-me');
  });
});
