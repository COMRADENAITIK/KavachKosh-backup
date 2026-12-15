import { describe, it, expect } from 'vitest';
import {
  generateContractHash,
  generatePinSalt,
  hashPin,
  verifyPin,
} from '../src/services/cryptoProof.js';

describe('cryptoProof.generateContractHash', () => {
  it('returns a 64-character lowercase SHA-256 hex digest', async () => {
    const audioBlob = new Blob([new Uint8Array([1, 2, 3, 4, 5])], { type: 'audio/webm' });
    const contract = {
      employer_name: 'Ramesh Contractor',
      work_type: 'Masonry',
      daily_wage_inr: 700,
      duration_days: 15,
    };
    const hash = await generateContractHash(audioBlob, contract, '2026-12-14T10:00:00.000Z');

    expect(hash).toMatch(/^[0-9a-f]{64}$/);
  });

  it('is deterministic regardless of object key order', async () => {
    const audioA = new Blob(['verbal-agreement-bytes'], { type: 'audio/webm' });
    const audioB = new Blob(['verbal-agreement-bytes'], { type: 'audio/webm' });
    const ts = '2026-12-14T10:00:00.000Z';

    const hash1 = await generateContractHash(audioA, { a: 1, b: 'x', c: { d: 2, e: 3 } }, ts);
    const hash2 = await generateContractHash(audioB, { c: { e: 3, d: 2 }, b: 'x', a: 1 }, ts);

    expect(hash1).toBe(hash2);
  });

  it('changes when audio, contract JSON, or timestamp changes', async () => {
    const ts = '2026-12-14T10:00:00.000Z';
    const baseAudio = new Blob(['audio-1'], { type: 'audio/webm' });
    const changedAudio = new Blob(['audio-2'], { type: 'audio/webm' });
    const contract = { employer_name: 'Ramesh', daily_wage_inr: 700 };

    const hBase = await generateContractHash(baseAudio, contract, ts);
    const hDiffAudio = await generateContractHash(changedAudio, contract, ts);
    const hDiffContract = await generateContractHash(baseAudio, { ...contract, daily_wage_inr: 650 }, ts);
    const hDiffTs = await generateContractHash(baseAudio, contract, '2026-12-14T10:00:01.000Z');

    expect(hBase).not.toBe(hDiffAudio);
    expect(hBase).not.toBe(hDiffContract);
    expect(hBase).not.toBe(hDiffTs);
  });

  it('handles null audioBlob cleanly for text-only contracts', async () => {
    const hash = await generateContractHash(null, { employer_name: 'Suresh', daily_wage_inr: 600 }, 1734170400000);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe('cryptoProof PIN hashing & verification', () => {
  it('hashes 4-digit PINs to a 64-char SHA-256 hex digest without storing plaintext', async () => {
    const salt = generatePinSalt();
    expect(salt).toMatch(/^[0-9a-f]{32}$/);

    const digest = await hashPin('4821', salt);
    expect(digest).toMatch(/^[0-9a-f]{64}$/);
    expect(digest).not.toContain('4821');
  });

  it('produces different hashes for the same PIN under different salts', async () => {
    const h1 = await hashPin('1234', generatePinSalt());
    const h2 = await hashPin('1234', generatePinSalt());
    expect(h1).not.toBe(h2);
  });

  it('verifies matching PINs and rejects wrong PINs or malformed inputs', async () => {
    const salt = generatePinSalt();
    const storedHash = await hashPin('9042', salt);

    expect(await verifyPin('9042', storedHash, salt)).toBe(true);
    expect(await verifyPin('9041', storedHash, salt)).toBe(false);
    expect(await verifyPin('9042', storedHash, 'wrong-salt')).toBe(false);
    expect(await verifyPin('abc', storedHash, salt)).toBe(false);
    expect(await verifyPin('9042', '', salt)).toBe(false);
  });

  it('rejects non-4-to-8-digit PINs when hashing', async () => {
    await expect(hashPin('12', 'salt')).rejects.toThrow(/4 to 8 digits/i);
    await expect(hashPin('abcd', 'salt')).rejects.toThrow(/4 to 8 digits/i);
  });
});
