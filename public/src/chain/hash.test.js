import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GENESIS_HASH,
  canonicalJson,
  createChainedEntry,
  verifyChain,
} from './hash.js';

test('canonicalJson sorts object keys deterministically', () => {
  const a = canonicalJson({ b: 2, a: 1, nested: { z: true, m: 'hi' } });
  const b = canonicalJson({ nested: { m: 'hi', z: true }, a: 1, b: 2 });
  assert.equal(a, b);
});

test('verifyChain passes for a valid multi-entry SHA-256 chain', async () => {
  const e1 = await createChainedEntry(GENESIS_HASH, {
    seq: 1,
    type: 'deal',
    dealId: 'deal-1',
    capturedAt: '2026-11-01T08:00:00.000Z',
    data: { contractorName: 'रमेश ठेकेदार', dailyRate: 700 },
  });

  const e2 = await createChainedEntry(e1.hash, {
    seq: 2,
    type: 'checkin',
    dealId: 'deal-1',
    capturedAt: '2026-11-01T08:15:00.000Z',
    data: { date: '2026-11-01', time: '08:15' },
  });

  const e3 = await createChainedEntry(e2.hash, {
    seq: 3,
    type: 'checkin',
    dealId: 'deal-1',
    capturedAt: '2026-11-02T08:10:00.000Z',
    data: { date: '2026-11-02', time: '08:10' },
  });

  const res = await verifyChain([e1, e2, e3]);
  assert.equal(res.valid, true);
  assert.equal(res.checkedCount, 3);
  assert.equal(res.firstBrokenIndex, null);
  assert.equal(res.firstBrokenSeq, null);
});

test('verifyChain detects the exact first tampered entry', async () => {
  const e1 = await createChainedEntry(GENESIS_HASH, {
    seq: 1,
    type: 'deal',
    dealId: 'deal-1',
    capturedAt: '2026-11-01T08:00:00.000Z',
    data: { contractorName: 'रमेश ठेकेदार', dailyRate: 700 },
  });
  const e2 = await createChainedEntry(e1.hash, {
    seq: 2,
    type: 'checkin',
    dealId: 'deal-1',
    capturedAt: '2026-11-01T08:15:00.000Z',
    data: { date: '2026-11-01', time: '08:15' },
  });
  const e3 = await createChainedEntry(e2.hash, {
    seq: 3,
    type: 'checkin',
    dealId: 'deal-1',
    capturedAt: '2026-11-02T08:10:00.000Z',
    data: { date: '2026-11-02', time: '08:10' },
  });

  // Tamper with entry #2 (index 1, seq 2) without updating hash
  const tampered2 = {
    ...e2,
    data: { ...e2.data, time: '11:45' },
  };

  const res = await verifyChain([e1, tampered2, e3]);
  assert.equal(res.valid, false);
  assert.equal(res.firstBrokenIndex, 1);
  assert.equal(res.firstBrokenSeq, 2);
  assert.equal(res.details[0].ok, true);
  assert.equal(res.details[1].ok, false);
  assert.equal(res.details[1].hashOk, false);
});

test('verifyChain detects broken prevHash link', async () => {
  const e1 = await createChainedEntry(GENESIS_HASH, {
    seq: 1,
    type: 'deal',
    dealId: 'deal-1',
    capturedAt: '2026-11-01T08:00:00.000Z',
    data: { contractorName: 'रमेश', dailyRate: 700 },
  });
  const e2 = await createChainedEntry('f'.repeat(64), {
    seq: 2,
    type: 'checkin',
    dealId: 'deal-1',
    capturedAt: '2026-11-01T08:15:00.000Z',
    data: { date: '2026-11-01', time: '08:15' },
  });

  const res = await verifyChain([e1, e2]);
  assert.equal(res.valid, false);
  assert.equal(res.firstBrokenSeq, 2);
  assert.equal(res.details[1].linkOk, false);
});
