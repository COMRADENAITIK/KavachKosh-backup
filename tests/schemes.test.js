import { describe, it, expect } from 'vitest';
import schemes from '../src/data/schemes.json';

describe('schemes.json welfare registry', () => {
  it('contains all 10 required verified Indian welfare schemes with bilingual summaries', () => {
    expect(schemes).toHaveLength(10);

    const expectedIds = [
      'e-shram',
      'pm-sym',
      'ayushman-pmjay',
      'bocw',
      'mgnrega',
      'pmjjby',
      'pmsby',
      'onorc',
      'pm-svanidhi',
      'state-labour-welfare-board',
    ];
    expect(schemes.map((s) => s.id)).toEqual(expectedIds);

    for (const scheme of schemes) {
      expect(scheme.name_en).toBeTruthy();
      expect(scheme.name_hi).toBeTruthy();
      expect(scheme.category).toBeTruthy();
      expect(scheme.eligibility).toBeTypeOf('object');
      expect(scheme.benefit_summary_en).toBeTruthy();
      expect(scheme.benefit_summary_hi).toBeTruthy();
      expect(Array.isArray(scheme.documents_needed)).toBe(true);
      expect(scheme.documents_needed.length).toBeGreaterThan(0);
      expect(scheme.official_portal).toMatch(/^https:\/\//);
    }
  });
});
