/**
 * Deterministic canonical JSON serialization so equivalent objects hash identically
 * regardless of property insertion order.
 */
function canonicalizeJson(value) {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalizeJson(item)).join(',')}]`;
  }
  const keys = Object.keys(value).sort();
  const entries = keys
    .filter((k) => value[k] !== undefined)
    .map((k) => `${JSON.stringify(k)}:${canonicalizeJson(value[k])}`);
  return `{${entries.join(',')}}`;
}

async function toBytes(input) {
  if (input == null) {
    return new Uint8Array(0);
  }
  if (input instanceof Uint8Array) {
    return input;
  }
  if (input instanceof ArrayBuffer) {
    return new Uint8Array(input);
  }
  if (typeof input.arrayBuffer === 'function') {
    const buf = await input.arrayBuffer();
    return new Uint8Array(buf);
  }
  if (typeof input === 'string') {
    return new TextEncoder().encode(input);
  }
  return new TextEncoder().encode(canonicalizeJson(input));
}

/**
 * Generates a tamper-evident SHA-256 hex digest over the verbal contract audio,
 * structured contract payload, and ISO/numeric timestamp using browser Web Crypto.
 *
 * @param {Blob|ArrayBuffer|Uint8Array|null} audioBlob
 * @param {object} contractJson
 * @param {string|number} [timestamp]
 * @returns {Promise<string>} 64-character lowercase SHA-256 hex digest
 */
export async function generateContractHash(
  audioBlob,
  contractJson = {},
  timestamp = new Date().toISOString()
) {
  const cryptoApi = globalThis.crypto;
  if (!cryptoApi?.subtle) {
    throw new Error('Web Crypto SubtleCrypto API is unavailable in this environment.');
  }

  const encoder = new TextEncoder();
  const audioBytes = await toBytes(audioBlob);
  const contractBytes = encoder.encode(canonicalizeJson(contractJson ?? {}));
  const sep1 = encoder.encode('\n|KAVACHKOSH_CONTRACT|\n');
  const sep2 = encoder.encode('\n|KAVACHKOSH_TIMESTAMP|\n');
  const tsBytes = encoder.encode(String(timestamp));

  const combined = new Uint8Array(
    audioBytes.length + sep1.length + contractBytes.length + sep2.length + tsBytes.length
  );

  let offset = 0;
  for (const chunk of [audioBytes, sep1, contractBytes, sep2, tsBytes]) {
    combined.set(chunk, offset);
    offset += chunk.length;
  }

  const digestBuffer = await cryptoApi.subtle.digest('SHA-256', combined);
  const digestBytes = new Uint8Array(digestBuffer);
  return Array.from(digestBytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * Generates a random 16-byte hex salt for per-worker PIN hashing.
 * @returns {string}
 */
export function generatePinSalt() {
  const cryptoApi = globalThis.crypto;
  if (cryptoApi?.getRandomValues) {
    const bytes = new Uint8Array(16);
    cryptoApi.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return `${Date.now().toString(16)}${Math.random().toString(16).slice(2, 10)}`;
}

/**
 * Hashes a worker's 4-digit PIN using browser Web Crypto SHA-256 with a salt
 * so plaintext PINs are never stored in localStorage or IndexedDB.
 *
 * @param {string|number} pin
 * @param {string} [salt=""]
 * @returns {Promise<string>} 64-character lowercase SHA-256 hex digest
 */
export async function hashPin(pin, salt = '') {
  const cryptoApi = globalThis.crypto;
  if (!cryptoApi?.subtle) {
    throw new Error('Web Crypto SubtleCrypto API is unavailable in this environment.');
  }

  const normalizedPin = String(pin ?? '').trim();
  if (!/^\d{4,8}$/.test(normalizedPin)) {
    throw new Error('PIN must be 4 to 8 digits.');
  }

  const payload = `KAVACHKOSH_PIN_V1|${String(salt ?? '')}|${normalizedPin}`;
  const bytes = new TextEncoder().encode(payload);
  const digestBuffer = await cryptoApi.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digestBuffer), (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Verifies a candidate PIN against a stored SHA-256 hash using constant-time comparison.
 *
 * @param {string|number} pin
 * @param {string} expectedHash
 * @param {string} [salt=""]
 * @returns {Promise<boolean>}
 */
export async function verifyPin(pin, expectedHash, salt = '') {
  if (!expectedHash || typeof expectedHash !== 'string') {
    return false;
  }
  try {
    const candidateHash = await hashPin(pin, salt);
    if (candidateHash.length !== expectedHash.length) {
      return false;
    }
    let diff = 0;
    for (let i = 0; i < candidateHash.length; i += 1) {
      diff |= candidateHash.charCodeAt(i) ^ expectedHash.charCodeAt(i);
    }
    return diff === 0;
  } catch {
    return false;
  }
}
