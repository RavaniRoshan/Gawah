/**
 * Basic offline caching utilities using localStorage + Cache API.
 * Mirrors attendance snapshots locally so records remain viewable on unstable
 * or offline connections, and registers the static asset Service Worker.
 */

import { formatIsoDate } from '../parse/date.js';

export const LEDGER_CACHE_KEY = 'gawah_ledger_cache_v1';
export const OFFLINE_CACHE_NAME = 'gawah-offline-v2';
const LEDGER_CACHE_URL = '/__offline_cache__/ledger.json';

function getStorage(storage) {
  if (storage !== undefined) return storage;
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

/**
 * Mirror the latest attendance ledger snapshot to localStorage (and Cache API when available).
 */
export function saveLedgerCache(snapshot, storage) {
  if (!snapshot || typeof snapshot !== 'object') return false;
  const payload = {
    workerName: snapshot.workerName || '',
    entries: Array.isArray(snapshot.entries) ? snapshot.entries : [],
    dealEntries: Array.isArray(snapshot.dealEntries) ? snapshot.dealEntries : [],
    activeDeal: snapshot.activeDeal || null,
    checkins: Array.isArray(snapshot.checkins) ? snapshot.checkins : [],
    todayCheckin: snapshot.todayCheckin || null,
    todayIso: snapshot.todayIso || formatIsoDate(new Date()),
    cachedAt: new Date().toISOString(),
  };

  let saved = false;
  const store = getStorage(storage);
  if (store && typeof store.setItem === 'function') {
    try {
      store.setItem(LEDGER_CACHE_KEY, JSON.stringify(payload));
      saved = true;
    } catch {
      // Ignore quota or privacy-mode storage errors
    }
  }

  // Also mirror into Cache API asynchronously when available in browser
  if (typeof caches !== 'undefined' && typeof Response !== 'undefined') {
    caches
      .open(OFFLINE_CACHE_NAME)
      .then((cache) =>
        cache.put(
          LEDGER_CACHE_URL,
          new Response(JSON.stringify(payload), {
            headers: { 'Content-Type': 'application/json; charset=utf-8' },
          })
        )
      )
      .catch(() => {});
  }

  return saved;
}

/**
 * Restore the cached attendance snapshot from localStorage.
 * Recomputes today's check-in against the current date so stale dates never carry over.
 */
export function loadLedgerCache(storage, now = new Date()) {
  const store = getStorage(storage);
  if (!store || typeof store.getItem !== 'function') return null;

  try {
    const raw = store.getItem(LEDGER_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.entries)) return null;

    const todayIso = formatIsoDate(now);
    const checkins = Array.isArray(parsed.checkins) ? parsed.checkins : [];
    const todayCheckin = checkins.find((e) => e?.data?.date === todayIso) || null;

    return {
      workerName: parsed.workerName || 'मज़दूर (स्वयं)',
      entries: parsed.entries,
      dealEntries: Array.isArray(parsed.dealEntries) ? parsed.dealEntries : [],
      activeDeal: parsed.activeDeal || null,
      checkins,
      todayCheckin,
      todayIso,
      cachedAt: parsed.cachedAt || null,
      fromCache: true,
    };
  } catch {
    return null;
  }
}

/**
 * Clear mirrored attendance cache from localStorage and Cache API.
 */
export function clearLedgerCache(storage) {
  const store = getStorage(storage);
  if (store && typeof store.removeItem === 'function') {
    try {
      store.removeItem(LEDGER_CACHE_KEY);
    } catch {
      // ignore storage errors
    }
  }

  if (typeof caches !== 'undefined') {
    caches
      .open(OFFLINE_CACHE_NAME)
      .then((cache) => cache.delete(LEDGER_CACHE_URL))
      .catch(() => {});
  }
}

/**
 * Determine whether the browser currently reports being offline.
 */
export function getIsOffline(nav) {
  const target = nav !== undefined ? nav : typeof navigator !== 'undefined' ? navigator : null;
  return Boolean(target && target.onLine === false);
}

/**
 * Register the Cache API Service Worker so static app assets load offline.
 */
export async function registerOfflineCache(swUrl = './sw.js') {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return false;
  }
  try {
    await navigator.serviceWorker.register(swUrl);
    return true;
  } catch {
    return false;
  }
}
