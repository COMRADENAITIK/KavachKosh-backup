import { describe, it, expect, vi } from 'vitest';
import schemes from '../src/data/schemes.json';
import {
  extractVerbalContract,
  scanDocumentAndDraftClaim,
  matchWelfareSchemes,
} from '../src/ai/geminiService.js';

describe('geminiService core AI & failover engine', () => {
  it('falls back to realistic Offline Demo Mode JSON when both keys fail or are absent', async () => {
    const audioBlob = new Blob(['fake-audio'], { type: 'audio/webm' });

    const contract = await extractVerbalContract(audioBlob, 'hi-IN', {
      keys: [],
    });

    expect(contract).toMatchObject({
      employer_name: expect.any(String),
      work_type: expect.any(String),
      daily_wage_inr: expect.any(Number),
      duration_days: expect.any(Number),
      start_date: expect.any(String),
      location: expect.any(String),
      transcript_original: expect.any(String),
      summary_spoken: expect.any(String),
    });
    expect(contract._meta.mode).toBe('offline_demo');

    const claim = await scanDocumentAndDraftClaim(null, 'Contractor did not pay for 5 days', 'hi-IN', {
      keys: [],
    });
    expect(claim).toMatchObject({
      extracted_fields: expect.any(Object),
      claim_letter_en: expect.any(String),
      claim_letter_hi: expect.any(String),
      target_authority: expect.any(String),
    });
    expect(claim._meta.mode).toBe('offline_demo');

    const ledgerClaim = await scanDocumentAndDraftClaim(
      null,
      'My wages of ₹200 for 1 day have not been paid.',
      'en-IN',
      { keys: [] }
    );
    expect(ledgerClaim.extracted_fields.amount_disputed_inr).toBe(200);
    expect(ledgerClaim.extracted_fields.days_unpaid).toBe(1);
    expect(ledgerClaim.claim_letter_en).not.toContain('..');

    const matched = await matchWelfareSchemes(
      { age: 32, occupation: 'construction', monthly_income_inr: 12000, state: 'Uttar Pradesh', rural: false },
      schemes,
      'hi-IN',
      { keys: [] }
    );
    expect(Array.isArray(matched.ranked_schemes)).toBe(true);
    expect(matched.ranked_schemes.length).toBeGreaterThan(0);
    expect(matched.ranked_schemes[0]).toMatchObject({
      scheme_id: expect.any(String),
      name_en: expect.any(String),
      name_hi: expect.any(String),
      eligibility_score: expect.any(Number),
      spoken_explanation_hi: expect.any(String),
      spoken_explanation_en: expect.any(String),
    });
    expect(matched._meta.mode).toBe('offline_demo');
  });

  it('tries primary key first and automatically fails over to backup key when primary fails', async () => {
    const callOrder = [];
    const mockClientFactory = (apiKey) => ({
      models: {
        generateContent: vi.fn(async () => {
          callOrder.push(apiKey);
          if (apiKey === 'PRIMARY_KEY') {
            const err = new Error('429 RESOURCE_EXHAUSTED');
            err.status = 429;
            throw err;
          }
          return {
            text: JSON.stringify({
              employer_name: 'Mahesh Infra',
              work_type: 'Painting',
              daily_wage_inr: 750,
              duration_days: 10,
              start_date: '2026-12-14',
              location: 'Lucknow',
              transcript_original: 'महेश ठेकेदार ने 750 रुपये रोज पर 10 दिन पेंटिंग का काम बोला है',
              summary_spoken: 'महेश ठेकेदार के साथ 10 दिन के लिए 750 रुपये प्रतिदिन पेंटिंग का करार दर्ज हुआ।',
            }),
          };
        }),
      },
    });

    const audioBlob = new Blob(['audio-data'], { type: 'audio/webm' });
    const res = await extractVerbalContract(audioBlob, 'hi-IN', {
      keys: ['PRIMARY_KEY', 'BACKUP_KEY'],
      clientFactory: mockClientFactory,
    });

    expect(callOrder).toEqual(['PRIMARY_KEY', 'BACKUP_KEY']);
    expect(res.employer_name).toBe('Mahesh Infra');
    expect(res.daily_wage_inr).toBe(750);
    expect(res._meta.mode).toBe('live');
    expect(res._meta.keyUsed).toBe('backup');
  });

  it('times out stalled Gemini API requests cleanly and falls back to offline_demo', async () => {
    const stalledClientFactory = () => ({
      models: {
        generateContent: () => new Promise(() => {}),
      },
    });

    const res = await extractVerbalContract(new Blob(['a'], { type: 'audio/webm' }), 'hi-IN', {
      keys: ['STALLED_KEY'],
      timeoutMs: 30,
      clientFactory: stalledClientFactory,
    });

    expect(res._meta.mode).toBe('offline_demo');
    expect(res._meta.reason).toMatch(/timed out/i);
  });
});
