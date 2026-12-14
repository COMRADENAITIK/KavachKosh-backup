import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  uploadAudio,
  saveContract,
  saveWageLog,
  syncOfflineData,
} from '../src/services/supabaseClient.js';
import { saveContractLocal, saveWageLogLocal, clearLocalStore, getUnsyncedRecords } from '../src/db/localStore.js';

describe('supabaseClient offline-safe sync', () => {
  beforeEach(async () => {
    await clearLocalStore();
  });

  it('returns graceful offline status when Supabase credentials are missing', async () => {
    const audioRes = await uploadAudio(new Blob(['abc'], { type: 'audio/webm' }), 'c-1.webm', { client: null });
    expect(audioRes.ok).toBe(false);
    expect(audioRes.offline).toBe(true);

    const contractRes = await saveContract({ client_id: 'c-1', employer_name: 'Test', work_type: 'Mason', proof_hash: '00' }, { client: null });
    expect(contractRes.ok).toBe(false);
    expect(contractRes.offline).toBe(true);

    const wageRes = await saveWageLog({ client_id: 'w-1', expected_wage_inr: 600, paid_wage_inr: 400 }, { client: null });
    expect(wageRes.ok).toBe(false);
    expect(wageRes.offline).toBe(true);
  });

  it('uploads audio, saves records, and syncs unsynced IndexedDB rows via Supabase client', async () => {
    const uploadMock = vi.fn(async () => ({ data: { path: 'contracts/c1.webm' }, error: null }));
    const createSignedUrlMock = vi.fn(async () => ({ data: { signedUrl: 'https://example.supabase.co/signed' }, error: null }));
    const upsertMock = vi.fn((row) => ({
      select: () => ({
        single: async () => ({ data: { id: `remote-${row.client_id}`, ...row }, error: null }),
      }),
    }));

    const fakeClient = {
      storage: {
        from: vi.fn(() => ({
          upload: uploadMock,
          createSignedUrl: createSignedUrlMock,
        })),
      },
      from: vi.fn(() => ({
        upsert: upsertMock,
      })),
    };

    await saveContractLocal({
      client_id: 'c1',
      employer_name: 'Sharma Builders',
      work_type: 'Plumber',
      daily_wage_inr: 700,
      duration_days: 5,
      proof_hash: 'h123',
      proof_timestamp: '2026-12-14T10:00:00.000Z',
    });
    await saveWageLogLocal({
      client_id: 'w1',
      contract_client_id: 'c1',
      work_date: '2026-12-14',
      expected_wage_inr: 700,
      paid_wage_inr: 700,
    });

    const syncRes = await syncOfflineData({ client: fakeClient, isOnline: true });

    expect(syncRes.ok).toBe(true);
    expect(syncRes.synced.contracts).toBe(1);
    expect(syncRes.synced.wage_logs).toBe(1);

    const remaining = await getUnsyncedRecords();
    expect(remaining.contracts).toHaveLength(0);
    expect(remaining.wage_logs).toHaveLength(0);
  });
});
