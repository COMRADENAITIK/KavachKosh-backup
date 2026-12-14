/** Language + money helpers shared by every KavachKosh screen. */

export const HI = 'hi-IN';
export const EN = 'en-IN';

export function isHindi(lang) {
  return String(lang || '').toLowerCase().startsWith('hi');
}

/** Pick the Hindi or English string for the active language. */
export function L(lang, hi, en) {
  return isHindi(lang) ? hi : en;
}

/** ₹ with Indian digit grouping, no decimals — bold and scannable. */
export function inr(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '₹0';
  return `₹${Math.round(n).toLocaleString('en-IN')}`;
}

/** "12 Feb 2026" / "12 फ़रवरी 2026" */
export function shortDate(iso, lang = EN) {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return String(iso);
  try {
    return date.toLocaleDateString(isHindi(lang) ? 'hi-IN' : 'en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

/** "10:42" clock for the record timer. */
export function clock(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/** Mask a phone number for the header chip: 98••••3210 */
export function maskPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length < 6) return digits;
  return `${digits.slice(0, 2)}••••${digits.slice(-4)}`;
}
