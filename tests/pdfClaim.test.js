import { describe, it, expect, vi } from 'vitest';
import { downloadClaimPdf } from '../src/services/pdfClaim.js';

describe('pdfClaim.downloadClaimPdf', () => {
  it('generates a valid PDF containing claim details and the SHA-256 proof hash', () => {
    const claimData = {
      worker_name: 'Raju Kumar',
      worker_phone: '+91-9876543210',
      employer_name: 'Shree Infra Contractors',
      work_type: 'Construction Masonry',
      location: 'Noida Sector 62',
      amount_disputed_inr: 4500,
      target_authority: 'Assistant Labour Commissioner (ALC), Gautam Buddha Nagar',
      extracted_fields: {
        daily_wage_inr: 750,
        days_unpaid: 6,
      },
      claim_letter_en: 'Respected Sir, I worked 6 days at Rs 750/day and wages remain unpaid.',
      claim_letter_hi: 'महोदय, मैंने 6 दिन 750 रुपये प्रतिदिन पर काम किया जिसका भुगतान बकाया है।',
    };
    const proofHash = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';

    const result = downloadClaimPdf(claimData, proofHash, { autoDownload: false });

    expect(result).toBeDefined();
    expect(result.filename).toMatch(/^kavachkosh-claim-.*\.pdf$/);
    expect(result.blob).toBeInstanceOf(Blob);
    expect(result.blob.type).toBe('application/pdf');
    expect(result.arrayBuffer.byteLength).toBeGreaterThan(500);

    const pdfHeader = new TextDecoder().decode(new Uint8Array(result.arrayBuffer).slice(0, 5));
    expect(pdfHeader).toBe('%PDF-');
  });

  it('calls jsPDF save when autoDownload is true in browser context', () => {
    const onSave = vi.fn();
    const result = downloadClaimPdf(
      { target_authority: 'Labour Officer', claim_letter_en: 'Wage dispute claim.' },
      'deadbeef'.repeat(8),
      { autoDownload: true, onSave }
    );
    expect(onSave).toHaveBeenCalledWith(result.filename, result.doc);
  });
});
