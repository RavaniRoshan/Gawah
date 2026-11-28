/**
 * IndexedDB persistence layer for Gawah.
 * Stores cryptographically hash-chained ledger entries (deals + daily check-ins)
 * and worker metadata locally in the browser.
 */

import { GENESIS_HASH, createChainedEntry } from '../chain/hash.js';
import { formatIsoDate } from '../parse/date.js';
import { clearLedgerCache, loadLedgerCache, saveLedgerCache } from './offlineCache.js';

const DB_NAME = 'gawah_ledger_v1';
const DB_VERSION = 1;
const STORE_ENTRIES = 'entries';
const STORE_META = 'meta';

let dbPromise = null;

function openDb() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_ENTRIES)) {
        const entryStore = db.createObjectStore(STORE_ENTRIES, { keyPath: 'seq' });
        entryStore.createIndex('dealId', 'dealId', { unique: false });
        entryStore.createIndex('type', 'type', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function txPromise(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted'));
  });
}

function reqPromise(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function getAllEntries() {
  const db = await openDb();
  const tx = db.transaction(STORE_ENTRIES, 'readonly');
  const rows = await reqPromise(tx.objectStore(STORE_ENTRIES).getAll());
  return rows.sort((a, b) => a.seq - b.seq);
}

export async function getMeta(key) {
  const db = await openDb();
  const tx = db.transaction(STORE_META, 'readonly');
  const row = await reqPromise(tx.objectStore(STORE_META).get(key));
  return row ? row.value : null;
}

export async function setMeta(key, value) {
  const db = await openDb();
  const tx = db.transaction(STORE_META, 'readwrite');
  tx.objectStore(STORE_META).put({ key, value });
  await txPromise(tx);
}

export async function getWorkerName() {
  return (await getMeta('workerName')) || 'मज़दूर (स्वयं)';
}

export async function setWorkerName(name) {
  await setMeta('workerName', name);
}

/**
 * Append a new cryptographically chained entry to IndexedDB.
 */
export async function appendEntry({ type, dealId, capturedAt, data }) {
  const entries = await getAllEntries();
  const last = entries.length > 0 ? entries[entries.length - 1] : null;
  const seq = last ? last.seq + 1 : 1;
  const prevHash = last ? last.hash : GENESIS_HASH;

  const entry = await createChainedEntry(prevHash, {
    seq,
    type,
    dealId,
    capturedAt: capturedAt || new Date().toISOString(),
    data,
  });

  const db = await openDb();
  const tx = db.transaction(STORE_ENTRIES, 'readwrite');
  tx.objectStore(STORE_ENTRIES).add(entry);
  await txPromise(tx);
  return entry;
}

/**
 * Save a new deal (contractor terms) and make it the active deal.
 */
export async function saveDeal(dealTerms) {
  const dealId = `deal-${Date.now()}`;
  const entry = await appendEntry({
    type: 'deal',
    dealId,
    capturedAt: new Date().toISOString(),
    data: {
      contractorName: dealTerms.contractorName,
      contractorPhone: dealTerms.contractorPhone,
      site: dealTerms.site,
      dailyRate: Number(dealTerms.dailyRate),
      workerCount: Number(dealTerms.workerCount),
      startDate: dealTerms.startDate,
    },
  });
  await setMeta('activeDealId', dealId);
  return entry;
}

/**
 * Record today's check-in ("आज आया"). Enforces strictly one entry per day per active deal.
 */
export async function recordTodayCheckin(dealId, now = new Date()) {
  const todayIso = formatIsoDate(now);
  const entries = await getAllEntries();
  const existing = entries.find(
    (e) => e.type === 'checkin' && e.dealId === dealId && e.data?.date === todayIso
  );
  if (existing) {
    return { alreadyCheckedIn: true, entry: existing };
  }

  const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const entry = await appendEntry({
    type: 'checkin',
    dealId,
    capturedAt: now.toISOString(),
    data: {
      date: todayIso,
      time: timeStr,
      note: 'आज आया',
    },
  });
  return { alreadyCheckedIn: false, entry };
}

/**
 * Clear all IndexedDB entries and metadata.
 */
export async function clearAllData() {
  clearLedgerCache();
  const db = await openDb();
  const tx = db.transaction([STORE_ENTRIES, STORE_META], 'readwrite');
  tx.objectStore(STORE_ENTRIES).clear();
  tx.objectStore(STORE_META).clear();
  await txPromise(tx);
}

/**
 * Derive current active deal and its check-ins from the immutable ledger.
 * Mirrors snapshots to offline cache and falls back to cached records if IndexedDB is unavailable.
 */
export async function getLedgerSnapshot() {
  try {
    const [entries, activeDealId, workerName] = await Promise.all([
      getAllEntries(),
      getMeta('activeDealId'),
      getWorkerName(),
    ]);

    const dealEntries = entries.filter((e) => e.type === 'deal');
    let activeDeal = dealEntries.find((e) => e.dealId === activeDealId) || null;
    if (!activeDeal && dealEntries.length > 0) {
      activeDeal = dealEntries[dealEntries.length - 1];
    }

    const checkins = activeDeal
      ? entries.filter((e) => e.type === 'checkin' && e.dealId === activeDeal.dealId)
      : [];

    const todayIso = formatIsoDate(new Date());
    const todayCheckin = checkins.find((e) => e.data?.date === todayIso) || null;

    const snapshot = {
      workerName,
      entries,
      dealEntries,
      activeDeal,
      checkins,
      todayCheckin,
      todayIso,
      fromCache: false,
    };

    saveLedgerCache(snapshot);
    return snapshot;
  } catch (err) {
    const cached = loadLedgerCache();
    if (cached) {
      return cached;
    }
    throw err;
  }
}

/**
 * Demo Mode: Seed 1 worker, 1 deal, and 24 days of attendance with realistic gaps.
 * All 25 entries (1 deal + 24 check-ins) are cryptographically SHA-256 chained.
 */
export async function seedDemoData() {
  await clearAllData();

  const workerName = 'सुरेश कुमार (राजमिस्त्री)';
  await setWorkerName(workerName);

  const dealId = 'deal-demo-2026';
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  // Span 31 calendar days ending yesterday/today, picking 24 worked days with 7 realistic gap days (Sundays + 2 off days)
  const totalSpanDays = 31;
  const startDt = new Date(today);
  startDt.setDate(today.getDate() - (totalSpanDays - 1));
  const startDateIso = formatIsoDate(startDt);

  // Build 24 worked offsets out of 31 days (leaving 7 clear gaps)
  const gapOffsets = new Set([4, 9, 14, 19, 23, 27, 29]);
  const workedDates = [];
  for (let offset = 0; offset < totalSpanDays; offset += 1) {
    if (gapOffsets.has(offset)) continue;
    const d = new Date(startDt);
    d.setDate(startDt.getDate() + offset);
    workedDates.push(d);
    if (workedDates.length === 24) break;
  }

  const allEntries = [];
  let prevHash = GENESIS_HASH;
  let seq = 1;

  // Entry 1: Deal agreement
  const dealCapturedAt = new Date(
    startDt.getFullYear(),
    startDt.getMonth(),
    startDt.getDate(),
    7,
    45,
    12
  ).toISOString();

  const dealEntry = await createChainedEntry(prevHash, {
    seq,
    type: 'deal',
    dealId,
    capturedAt: dealCapturedAt,
    data: {
      contractorName: 'रमेश यादव ठेकेदार',
      contractorPhone: '9876543210',
      site: 'नोएडा सेक्टर 62, ब्लॉक-सी साइट',
      dailyRate: 750,
      workerCount: 3,
      startDate: startDateIso,
    },
  });
  allEntries.push(dealEntry);
  prevHash = dealEntry.hash;
  seq += 1;

  // Entries 2..25: 24 daily check-ins with realistic morning arrival times
  const arrivalMinutes = [5, 12, 8, 22, 14, 3, 18, 9, 27, 11, 6, 15, 20, 4, 16, 10, 25, 7, 13, 19, 2, 17, 21, 9];
  for (let i = 0; i < workedDates.length; i += 1) {
    const dt = workedDates[i];
    const mins = arrivalMinutes[i % arrivalMinutes.length];
    const hh = mins > 20 ? 8 : 8;
    const captured = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate(), hh, mins, (i * 7) % 60);
    const timeStr = `${String(hh).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
    const checkinEntry = await createChainedEntry(prevHash, {
      seq,
      type: 'checkin',
      dealId,
      capturedAt: captured.toISOString(),
      data: {
        date: formatIsoDate(dt),
        time: timeStr,
        note: 'आज आया',
      },
    });
    allEntries.push(checkinEntry);
    prevHash = checkinEntry.hash;
    seq += 1;
  }

  const db = await openDb();
  const tx = db.transaction([STORE_ENTRIES, STORE_META], 'readwrite');
  const entryStore = tx.objectStore(STORE_ENTRIES);
  for (const e of allEntries) {
    entryStore.add(e);
  }
  tx.objectStore(STORE_META).put({ key: 'activeDealId', value: dealId });
  tx.objectStore(STORE_META).put({ key: 'workerName', value: workerName });
  await txPromise(tx);

  return { workerName, dealEntry, count: allEntries.length, workedDays: workedDates.length };
}

/**
 * Hidden Dev Tool for Demo: Tamper with one stored entry directly in IndexedDB
 * without recomputing hashes, so "जाँच करें" (Verify) catches the exact broken record.
 */
export async function tamperOneEntry() {
  const entries = await getAllEntries();
  if (entries.length === 0) return null;

  // Pick a middle check-in entry if available, otherwise the first entry
  const targetIdx = entries.length >= 6 ? Math.floor(entries.length / 2) : 0;
  const target = entries[targetIdx];

  let tampered;
  if (target.type === 'checkin') {
    tampered = {
      ...target,
      data: {
        ...target.data,
        time: target.data.time === '14:30' ? '15:45' : '14:30',
        note: 'छेड़छाड़ किया गया समय',
      },
    };
  } else {
    tampered = {
      ...target,
      data: {
        ...target.data,
        dailyRate: Number(target.data.dailyRate) - 200,
      },
    };
  }

  const db = await openDb();
  const tx = db.transaction(STORE_ENTRIES, 'readwrite');
  tx.objectStore(STORE_ENTRIES).put(tampered);
  await txPromise(tx);

  return { seq: tampered.seq, index: targetIdx, type: tampered.type };
}
