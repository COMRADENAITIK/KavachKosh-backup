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
