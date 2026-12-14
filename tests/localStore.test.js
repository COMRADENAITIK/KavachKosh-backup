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
});
