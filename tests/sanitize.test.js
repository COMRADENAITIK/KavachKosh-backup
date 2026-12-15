import { describe, it, expect } from 'vitest';
import {
  MAX_DOCUMENT_IMAGE_BYTES,
  sanitizePhone,
  sanitizeText,
  sanitizeWageAmount,
  validateImageUpload,
} from '../src/services/sanitize.js';

describe('sanitize input & file upload validation', () => {
  it('strips control characters, collapses extra spaces, and enforces maxLength', () => {
    const dirty = 'Ramesh\u0000\u0007   Contractor  \n\n\n\nLine 2';
    expect(sanitizeText(dirty, { maxLength: 100 })).toBe('Ramesh Contractor\n\nLine 2');
    expect(sanitizeText('abcdef', { maxLength: 4 })).toBe('abcd');
    expect(sanitizeText('a\nb', { allowNewlines: false })).toBe('a b');
  });

  it('normalizes 10-digit Indian phone numbers safely', () => {
    expect(sanitizePhone('+91 98765 43210')).toBe('9876543210');
    expect(sanitizePhone('09876543210')).toBe('9876543210');
    expect(sanitizePhone('98765-abc-43210')).toBe('9876543210');
    expect(sanitizePhone('12345')).toBe('12345');
  });

  it('clamps and sanitizes INR wage amounts', () => {
    expect(sanitizeWageAmount('700')).toBe(700);
    expect(sanitizeWageAmount(-50)).toBe(0);
    expect(sanitizeWageAmount(Infinity)).toBe(0);
    expect(sanitizeWageAmount(9999999, { max: 100000 })).toBe(100000);
  });

  it('validates image upload MIME types, extensions, and 10 MB size limit', () => {
    expect(validateImageUpload({ type: 'image/jpeg', name: 'slip.jpg', size: 1024 }).ok).toBe(true);
    expect(validateImageUpload({ type: 'image/png', name: 'muster.png', size: 5000 }).ok).toBe(true);
    expect(validateImageUpload({ type: '', name: 'photo.webp', size: 5000 }).ok).toBe(true);

    const badType = validateImageUpload({ type: 'application/pdf', name: 'script.pdf', size: 1024 });
    expect(badType).toEqual({ ok: false, reason: 'invalid_type' });

    const badExt = validateImageUpload({ type: '', name: 'payload.exe', size: 1024 });
    expect(badExt).toEqual({ ok: false, reason: 'invalid_type' });

    const tooBig = validateImageUpload({
      type: 'image/jpeg',
      name: 'huge.jpg',
      size: MAX_DOCUMENT_IMAGE_BYTES + 1,
    });
    expect(tooBig).toEqual({ ok: false, reason: 'too_large' });
  });
});
