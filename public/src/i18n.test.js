import test from 'node:test';
import assert from 'node:assert/strict';
import { LANG_STORAGE_KEY, loadSavedLang, saveLang } from './i18n.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
  };
}

test('loadSavedLang defaults to Hindi when storage is empty or invalid', () => {
  const storage = createMemoryStorage();
  assert.equal(loadSavedLang(storage), 'hi');
  storage.setItem(LANG_STORAGE_KEY, 'fr');
  assert.equal(loadSavedLang(storage), 'hi');
});

test('saveLang persists preference and loadSavedLang restores it', () => {
  const storage = createMemoryStorage();
  saveLang('en', storage);
  assert.equal(storage.getItem(LANG_STORAGE_KEY), 'en');
  assert.equal(loadSavedLang(storage), 'en');

  saveLang('hi', storage);
  assert.equal(storage.getItem(LANG_STORAGE_KEY), 'hi');
  assert.equal(loadSavedLang(storage), 'hi');
});

test('loadSavedLang and saveLang handle inaccessible storage gracefully', () => {
  const throwingStorage = {
    getItem: () => {
      throw new Error('blocked');
    },
    setItem: () => {
      throw new Error('blocked');
    },
  };
  assert.equal(loadSavedLang(throwingStorage), 'hi');
  assert.equal(saveLang('en', throwingStorage), 'en');
});
