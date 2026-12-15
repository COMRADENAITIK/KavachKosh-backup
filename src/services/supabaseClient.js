import { createClient } from '@supabase/supabase-js';
import { getUnsyncedRecords, markRecordSynced } from '../db/localStore.js';
import { sanitizeText, sanitizeWageAmount } from './sanitize.js';

const AUDIO_BUCKET = 'contract-audio';
const CONTRACT_STATUSES = new Set(['active', 'completed', 'disputed', 'settled']);
const PAYMENT_MODES = new Set(['cash', 'upi', 'bank', 'unpaid']);
const CLAIM_TYPES = new Set(['wage_theft', 'welfare_scheme', 'workplace_injury', 'other']);
const CLAIM_STATUSES = new Set(['draft', 'submitted', 'under_review', 'resolved']);

const env = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};
const SUPABASE_URL = typeof env.VITE_SUPABASE_URL === 'string' ? env.VITE_SUPABASE_URL.trim() : '';
const SUPABASE_ANON_KEY =
  typeof env.VITE_SUPABASE_ANON_KEY === 'string' ? env.VITE_SUPABASE_ANON_KEY.trim() : '';

export const supabase =
  SUPABASE_URL && SUPABASE_ANON_KEY ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

export function isSupabaseConfigured(client = supabase) {
  return Boolean(client);
}

function isBrowserOnline(explicitFlag) {
  if (typeof explicitFlag === 'boolean') return explicitFlag;
  if (typeof globalThis.navigator !== 'undefined' && typeof globalThis.navigator.onLine === 'boolean') {
    return globalThis.navigator.onLine;
  }
  return true;
}

/**
 * Uploads recorded verbal contract audio into the `contract-audio` storage bucket.
 */
export async function uploadAudio(audioBlob, fileName, options = {}) {
  const client = options.client !== undefined ? options.client : supabase;
  if (!client || !isBrowserOnline(options.isOnline)) {
    return { ok: false, offline: true, path: null, url: null, error: 'Supabase unavailable or offline.' };
  }
  if (!audioBlob) {
    return { ok: false, offline: false, path: null, url: null, error: 'No audio blob provided.' };
  }

  const safeName = String(fileName || `contract-${Date.now()}.webm`).replace(/^\/+/, '');
  const objectPath = safeName.startsWith('contracts/') ? safeName : `contracts/${safeName}`;

  const { data, error } = await client.storage.from(AUDIO_BUCKET).upload(objectPath, audioBlob, {
    contentType: audioBlob.type || 'audio/webm',
    upsert: true,
  });

  if (error) {
    return { ok: false, offline: false, path: null, url: null, error: error.message || String(error) };
  }

  const uploadedPath = data?.path || objectPath;
  const { data: signedData } = await client.storage
    .from(AUDIO_BUCKET)
    .createSignedUrl(uploadedPath, 60 * 60 * 24 * 7);

  return {
    ok: true,
    offline: false,
    path: uploadedPath,
    url: signedData?.signedUrl || null,
    error: null,
  };
}

/**
 * Upserts a verbal/digital contract row into `public.contracts` using `client_id`.
 */
export async function saveContract(contractData, options = {}) {
  const client = options.client !== undefined ? options.client : supabase;
  if (!client || !isBrowserOnline(options.isOnline)) {
    return { ok: false, offline: true, data: null, error: 'Supabase unavailable or offline.' };
  }

  const payload = {
    client_id: sanitizeText(contractData.client_id, { maxLength: 100, allowNewlines: false }),
    worker_id: contractData.worker_id || null,
    employer_name: sanitizeText(contractData.employer_name, { maxLength: 120, allowNewlines: false }) || 'Unknown Employer',
    work_type: sanitizeText(contractData.work_type, { maxLength: 120, allowNewlines: false }) || 'General Labour',
    daily_wage_inr: sanitizeWageAmount(contractData.daily_wage_inr, { min: 0, max: 100000 }),
    duration_days: Math.max(1, Math.min(3650, Math.round(Number(contractData.duration_days || 1)) || 1)),
    start_date: contractData.start_date || null,
    location: sanitizeText(contractData.location, { maxLength: 140, allowNewlines: false }) || null,
    language: sanitizeText(contractData.language, { maxLength: 16, allowNewlines: false }) || 'hi-IN',
    transcript_original: sanitizeText(contractData.transcript_original, { maxLength: 2000 }) || null,
    summary_spoken: sanitizeText(contractData.summary_spoken, { maxLength: 500, allowNewlines: false }) || null,
    audio_path: contractData.audio_path || null,
    audio_url: contractData.audio_url || null,
    proof_hash: sanitizeText(contractData.proof_hash, { maxLength: 128, allowNewlines: false }),
    proof_timestamp: contractData.proof_timestamp || new Date().toISOString(),
    status: CONTRACT_STATUSES.has(contractData.status) ? contractData.status : 'active',
  };

  const { data, error } = await client
    .from('contracts')
    .upsert(payload, { onConflict: 'client_id' })
    .select()
    .single();

  if (error) {
    return { ok: false, offline: false, data: null, error: error.message || String(error) };
  }
  return { ok: true, offline: false, data, error: null };
}

/**
 * Upserts a daily wage log row into `public.wage_logs` using `client_id`.
 */
export async function saveWageLog(wageData, options = {}) {
  const client = options.client !== undefined ? options.client : supabase;
  if (!client || !isBrowserOnline(options.isOnline)) {
    return { ok: false, offline: true, data: null, error: 'Supabase unavailable or offline.' };
  }

  const payload = {
    client_id: sanitizeText(wageData.client_id, { maxLength: 100, allowNewlines: false }),
    worker_id: wageData.worker_id || null,
    contract_id: wageData.contract_id || null,
    contract_client_id: wageData.contract_client_id || null,
    work_date: wageData.work_date || new Date().toISOString().slice(0, 10),
    hours_worked: Math.max(0, Math.min(24, Number(wageData.hours_worked ?? 8) || 8)),
    expected_wage_inr: sanitizeWageAmount(wageData.expected_wage_inr, { min: 0, max: 100000 }),
    paid_wage_inr: sanitizeWageAmount(wageData.paid_wage_inr, { min: 0, max: 100000 }),
    payment_mode: PAYMENT_MODES.has(wageData.payment_mode) ? wageData.payment_mode : 'cash',
    notes: sanitizeText(wageData.notes, { maxLength: 500 }) || null,
    proof_hash: sanitizeText(wageData.proof_hash, { maxLength: 128, allowNewlines: false }) || null,
  };

  const { data, error } = await client
    .from('wage_logs')
    .upsert(payload, { onConflict: 'client_id' })
    .select()
    .single();

  if (error) {
    return { ok: false, offline: false, data: null, error: error.message || String(error) };
  }
  return { ok: true, offline: false, data, error: null };
}

export async function saveClaim(claimData, options = {}) {
  const client = options.client !== undefined ? options.client : supabase;
  if (!client || !isBrowserOnline(options.isOnline)) {
    return { ok: false, offline: true, data: null, error: 'Supabase unavailable or offline.' };
  }

  const payload = {
    client_id: sanitizeText(claimData.client_id, { maxLength: 100, allowNewlines: false }),
    worker_id: claimData.worker_id || null,
    contract_id: claimData.contract_id || null,
    contract_client_id: claimData.contract_client_id || null,
    claim_type: CLAIM_TYPES.has(claimData.claim_type) ? claimData.claim_type : 'wage_theft',
    target_authority: sanitizeText(claimData.target_authority, { maxLength: 180, allowNewlines: false }) || 'Assistant Labour Commissioner',
    grievance_text: sanitizeText(claimData.grievance_text, { maxLength: 2000 }) || null,
    extracted_fields: claimData.extracted_fields || {},
    claim_letter_en: sanitizeText(claimData.claim_letter_en, { maxLength: 5000 }) || null,
    claim_letter_hi: sanitizeText(claimData.claim_letter_hi, { maxLength: 5000 }) || null,
    contract_proof_hash: sanitizeText(claimData.contract_proof_hash, { maxLength: 128, allowNewlines: false }) || null,
    amount_disputed_inr: sanitizeWageAmount(claimData.amount_disputed_inr, { min: 0, max: 500000 }),
    status: CLAIM_STATUSES.has(claimData.status) ? claimData.status : 'draft',
  };

  const { data, error } = await client
    .from('claims')
    .upsert(payload, { onConflict: 'client_id' })
    .select()
    .single();

  if (error) {
    return { ok: false, offline: false, data: null, error: error.message || String(error) };
  }
  return { ok: true, offline: false, data, error: null };
}

/**
 * Flushes all unsynced IndexedDB records (contracts, wage_logs, claims) to Supabase
 * when connectivity and credentials are present, marking successfully synced rows locally.
 */
export async function syncOfflineData(options = {}) {
  const client = options.client !== undefined ? options.client : supabase;
  if (!client || !isBrowserOnline(options.isOnline)) {
    return {
      ok: false,
      offline: true,
      synced: { contracts: 0, wage_logs: 0, claims: 0 },
      errors: [],
    };
  }

  const unsynced = await getUnsyncedRecords();
  const syncedCounts = { contracts: 0, wage_logs: 0, claims: 0 };
  const errors = [];
  const contractIdMap = new Map();

  for (const contract of unsynced.contracts) {
    let audioPath = contract.audio_path || null;
    let audioUrl = contract.audio_url || null;

    if (contract.audio_blob && !audioPath) {
      const up = await uploadAudio(contract.audio_blob, `${contract.client_id}.webm`, options);
      if (up.ok) {
        audioPath = up.path;
        audioUrl = up.url;
      }
    }

    const res = await saveContract({ ...contract, audio_path: audioPath, audio_url: audioUrl }, options);
    if (res.ok && res.data?.id) {
      contractIdMap.set(contract.client_id, res.data.id);
      await markRecordSynced('contracts', contract.client_id, res.data.id);
      syncedCounts.contracts += 1;
    } else if (!res.ok) {
      errors.push({ store: 'contracts', client_id: contract.client_id, error: res.error });
    }
  }

  for (const wage of unsynced.wage_logs) {
    const resolvedContractId =
      wage.contract_id || contractIdMap.get(wage.contract_client_id) || null;
    const res = await saveWageLog({ ...wage, contract_id: resolvedContractId }, options);
    if (res.ok) {
      await markRecordSynced('wage_logs', wage.client_id, res.data?.id ?? null);
      syncedCounts.wage_logs += 1;
    } else {
      errors.push({ store: 'wage_logs', client_id: wage.client_id, error: res.error });
    }
  }

  for (const claim of unsynced.claims) {
    const resolvedContractId =
      claim.contract_id || contractIdMap.get(claim.contract_client_id) || null;
    const res = await saveClaim({ ...claim, contract_id: resolvedContractId }, options);
    if (res.ok) {
      await markRecordSynced('claims', claim.client_id, res.data?.id ?? null);
      syncedCounts.claims += 1;
    } else {
      errors.push({ store: 'claims', client_id: claim.client_id, error: res.error });
    }
  }

  return {
    ok: errors.length === 0,
    offline: false,
    synced: syncedCounts,
    errors,
  };
}
