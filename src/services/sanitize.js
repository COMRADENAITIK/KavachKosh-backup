/**
 * Input sanitization and file-upload validation helpers for KavachKosh.
 * Protects Gemini prompts, jsPDF dossiers, IndexedDB, and Supabase payloads
 * against malformed inputs, control characters, and oversized uploads.
 */

export const MAX_DOCUMENT_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB raw upload cap
export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
]);
const ALLOWED_IMAGE_EXT_RE = /\.(jpe?g|png|webp|heic|heif)$/i;

/**
 * Strips ASCII control characters (keeping newlines/tabs when allowed),
 * collapses redundant spacing, and enforces a safe maximum character length.
 */
export function sanitizeText(value, { maxLength = 1000, allowNewlines = true } = {}) {
  if (value === null || value === undefined) return '';
  let text = String(value)
    // Remove NUL and non-printable control chars except \n, \r, \t
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\r\n?/g, '\n');

  if (!allowNewlines) {
    text = text.replace(/\s+/g, ' ');
  } else {
    text = text
      .split('\n')
      .map((line) => line.replace(/[ \t]{2,}/g, ' ').trim())
      .join('\n')
      .replace(/\n{3,}/g, '\n\n');
  }

  text = text.trim();
  if (maxLength > 0 && text.length > maxLength) {
    return text.slice(0, maxLength).trim();
  }
  return text;
}

/**
 * Normalizes a 10-digit Indian mobile number (stripping leading +91/91/0 when present).
 */
export function sanitizePhone(value) {
  let digits = String(value ?? '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  return digits.slice(0, 10);
}

/**
 * Validates and clamps a daily/paid wage or claim amount in INR.
 */
export function sanitizeWageAmount(value, { min = 0, max = 500000 } = {}) {
  const num = Number(value);
  if (!Number.isFinite(num)) return min;
  const clamped = Math.max(min, Math.min(max, num));
  return Math.round(clamped * 100) / 100;
}

/**
 * Validates an uploaded wage-slip / muster-roll image before compression or AI processing.
 * @param {File|Blob|null|undefined} file
 * @returns {{ ok: boolean, reason?: 'missing'|'invalid_type'|'too_large' }}
 */
export function validateImageUpload(file) {
  if (!file || typeof file.size !== 'number') {
    return { ok: false, reason: 'missing' };
  }
  if (file.size <= 0 || file.size > MAX_DOCUMENT_IMAGE_BYTES) {
    return { ok: false, reason: 'too_large' };
  }
  const mime = String(file.type || '').toLowerCase().trim();
  const name = String(file.name || '').trim();
  const mimeOk = mime ? ALLOWED_IMAGE_MIME_TYPES.has(mime) : false;
  const extOk = name ? ALLOWED_IMAGE_EXT_RE.test(name) : false;

  if (!mimeOk && !(mime === '' && extOk)) {
    return { ok: false, reason: 'invalid_type' };
  }
  return { ok: true };
}
