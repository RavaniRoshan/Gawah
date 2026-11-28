import assert from 'node:assert/strict';
import test from 'node:test';
import {
  LEDGER_CACHE_KEY,
  clearLedgerCache,
  getIsOffline,
  loadLedgerCache,
  saveLedgerCache,
} from './offlineCache.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem(k) {
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      map.set(k, String(v));
    },
    removeItem(k) {
      map.delete(k);
    },
  };
}

test('saveLedgerCache and loadLedgerCache persist and restore attendance records', () => {
  const storage = createMemoryStorage();
  const sample = {
    workerName: 'सुरेश कुमार',
    entries: [
      { seq: 1, type: 'deal', dealId: 'd1', data: { contractorName: 'रमेश', dailyRate: 700 } },
      { seq: 2, type: 'checkin', dealId: 'd1', data: { date: '2026-11-28', time: '08:10' } },
    ],
    dealEntries: [{ seq: 1, type: 'deal', dealId: 'd1', data: { contractorName: 'रमेश', dailyRate: 700 } }],
    activeDeal: { seq: 1, type: 'deal', dealId: 'd1', data: { contractorName: 'रमेश', dailyRate: 700 } },
    checkins: [{ seq: 2, type: 'checkin', dealId: 'd1', data: { date: '2026-11-28', time: '08:10' } }],
    todayCheckin: { seq: 2, type: 'checkin', dealId: 'd1', data: { date: '2026-11-28', time: '08:10' } },
    todayIso: '2026-11-28',
  };

  assert.equal(saveLedgerCache(sample, storage), true);
  assert.ok(storage.getItem(LEDGER_CACHE_KEY));

  // Same day restores todayCheckin
  const restoredSameDay = loadLedgerCache(storage, new Date(2026, 10, 28, 10, 0, 0));
  assert.equal(restoredSameDay.fromCache, true);
  assert.equal(restoredSameDay.entries.length, 2);
  assert.equal(restoredSameDay.checkins.length, 1);
  assert.equal(restoredSameDay.todayCheckin.data.time, '08:10');

  // Next day keeps checkins history but clears todayCheckin
  const restoredNextDay = loadLedgerCache(storage, new Date(2026, 10, 29, 9, 0, 0));
  assert.equal(restoredNextDay.checkins.length, 1);
  assert.equal(restoredNextDay.todayCheckin, null);
});

test('clearLedgerCache removes cached snapshot and corrupt JSON returns null', () => {
  const storage = createMemoryStorage();
  saveLedgerCache({ workerName: 'Test', entries: [], checkins: [] }, storage);
  clearLedgerCache(storage);
  assert.equal(loadLedgerCache(storage), null);

  storage.setItem(LEDGER_CACHE_KEY, '{bad-json');
  assert.equal(loadLedgerCache(storage), null);
});

test('getIsOffline accurately reports navigator.onLine state', () => {
  assert.equal(getIsOffline({ onLine: false }), true);
  assert.equal(getIsOffline({ onLine: true }), false);
  assert.equal(getIsOffline(null), false);
});
