/**
 * Pure SHA-256 hash chain engine using Web Crypto API (works in browsers & Node 22).
 * Each entry hash = SHA-256(previous_hash + canonical JSON of payload).
 */

export const GENESIS_HASH = '0'.repeat(64);

/**
 * Produce deterministic canonical JSON by sorting all object keys recursively.
 */
export function canonicalJson(value) {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalJson(item)).join(',')}]`;
  }
  const keys = Object.keys(value).sort();
  const parts = [];
  for (const key of keys) {
    if (value[key] === undefined) continue;
    parts.push(`${JSON.stringify(key)}:${canonicalJson(value[key])}`);
  }
  return `{${parts.join(',')}}`;
}

/**
 * Compute lowercase hexadecimal SHA-256 digest of a UTF-8 string.
 */
export async function sha256Hex(message) {
  const data = new TextEncoder().encode(message);
  const hashBuffer = await globalThis.crypto.subtle.digest('SHA-256', data);
  const bytes = new Uint8Array(hashBuffer);
  let hex = '';
  for (let i = 0; i < bytes.length; i += 1) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

/**
 * Extract the canonical payload fields of a ledger entry (excluding `hash` and `prevHash`).
 */
export function extractEntryPayload(entry) {
  return {
    seq: entry.seq,
    type: entry.type,
    dealId: entry.dealId,
    capturedAt: entry.capturedAt,
    data: entry.data,
  };
}

/**
 * Compute entry hash = SHA-256(prevHash + canonicalJson(payload)).
 */
export async function computeEntryHash(prevHash, payload) {
  const preimage = `${prevHash}${canonicalJson(payload)}`;
  return sha256Hex(preimage);
}

/**
 * Create a new chained entry object given the previous hash and payload.
 */
export async function createChainedEntry(prevHash, payload) {
  const hash = await computeEntryHash(prevHash, payload);
  return {
    ...payload,
    prevHash,
    hash,
  };
}

/**
 * Verify an ordered array of ledger entries.
 * Recomputes every entry's SHA-256 hash and checks linkage to the previous entry.
 * Reports the first broken entry (if any).
 */
export async function verifyChain(entries) {
  const sorted = [...entries].sort((a, b) => a.seq - b.seq);
  const details = [];
  let expectedPrevHash = GENESIS_HASH;
  let firstBroken = null;

  for (let i = 0; i < sorted.length; i += 1) {
    const entry = sorted[i];
    const payload = extractEntryPayload(entry);
    const recomputedHash = await computeEntryHash(entry.prevHash, payload);
    const linkOk = entry.prevHash === expectedPrevHash;
    const hashOk = recomputedHash === entry.hash;
    const ok = linkOk && hashOk;

    let reason = null;
    if (!linkOk) {
      reason = 'पिछले रिकॉर्ड का हैश मेल नहीं खाता (Chain link broken)';
    } else if (!hashOk) {
      reason = 'रिकॉर्ड के डेटा में बदलाव मिला (Hash mismatch)';
    }

    const row = {
      index: i,
      seq: entry.seq,
      type: entry.type,
      capturedAt: entry.capturedAt,
      ok,
      linkOk,
      hashOk,
      storedHash: entry.hash,
      recomputedHash,
      expectedPrevHash,
      storedPrevHash: entry.prevHash,
      reason,
    };
    details.push(row);

    if (!ok && !firstBroken) {
      firstBroken = row;
    }

    expectedPrevHash = entry.hash;
  }

  return {
    valid: firstBroken === null,
    checkedCount: sorted.length,
    firstBrokenIndex: firstBroken ? firstBroken.index : null,
    firstBrokenSeq: firstBroken ? firstBroken.seq : null,
    reason: firstBroken ? firstBroken.reason : null,
    details,
  };
}
