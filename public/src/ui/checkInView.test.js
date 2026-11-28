import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialCheckInState,
  processCheckInAudio,
  renderCheckInView,
  requestAudioPermission,
} from './checkInView.js';

test('requestAudioPermission grants and stops media tracks cleanly', async () => {
  let stopped = false;
  const fakeDevices = {
    getUserMedia: async () => ({
      getTracks: () => [{ stop: () => { stopped = true; } }],
    }),
  };
  const fakePerms = {
    query: async () => ({ state: 'prompt' }),
  };

  const res = await requestAudioPermission({ mediaDevices: fakeDevices, permissions: fakePerms });
  assert.equal(res.status, 'granted');
  assert.equal(stopped, true);
});

test('requestAudioPermission detects denied permission via Permissions API or NotAllowedError', async () => {
  const deniedViaPerms = await requestAudioPermission({
    permissions: { query: async () => ({ state: 'denied' }) },
    mediaDevices: { getUserMedia: async () => { throw new Error('should not call'); } },
  });
  assert.equal(deniedViaPerms.status, 'denied');

  const deniedViaError = await requestAudioPermission({
    permissions: null,
    mediaDevices: {
      getUserMedia: async () => {
        const err = new Error('Permission denied');
        err.name = 'NotAllowedError';
        throw err;
      },
    },
  });
  assert.equal(deniedViaError.status, 'denied');
});

test('requestAudioPermission returns unavailable when mediaDevices is absent', async () => {
  const res = await requestAudioPermission({ mediaDevices: null, permissions: null });
  assert.equal(res.status, 'unavailable');
});

test('processCheckInAudio produces deterministic mock confirmation payload when live speech unavailable', async () => {
  const ref = new Date(2026, 10, 27, 9, 15, 0);
  const hiRes = await processCheckInAudio({ lang: 'hi', liveListen: null, now: ref, mockDelayMs: 0 });
  assert.equal(hiRes.transcript, 'आज आया');
  assert.equal(hiRes.date, '2026-11-27');
  assert.equal(hiRes.time, '09:15');
  assert.equal(hiRes.isMockAudio, true);

  const enRes = await processCheckInAudio({ lang: 'en', liveListen: null, now: ref, mockDelayMs: 0 });
  assert.equal(enRes.transcript, 'Arrived today');
  assert.equal(enRes.isMockAudio, true);
});

test('renderCheckInView renders mic-btn in idle state and confirm-box in confirm state', () => {
  const escapeHtml = (v) => String(v ?? '');
  const idleHtml = renderCheckInView({
    checkInState: createInitialCheckInState(),
    lang: 'hi',
    activeDeal: { data: { contractorName: 'रमेश', site: 'नोएडा' } },
    todayCheckin: null,
    micIcon: '<svg></svg>',
    checkIcon: '<svg></svg>',
    escapeHtml,
  });
  assert.ok(idleHtml.includes('class="mic-btn '));

  const confirmHtml = renderCheckInView({
    checkInState: {
      ...createInitialCheckInState(),
      active: true,
      phase: 'confirm',
      heardText: 'आज आया',
      processedDate: '2026-11-27',
      processedTime: '09:15',
      isMockAudio: true,
    },
    lang: 'hi',
    activeDeal: { data: { contractorName: 'रमेश', site: 'नोएडा' } },
    todayCheckin: null,
    micIcon: '<svg></svg>',
    checkIcon: '<svg></svg>',
    escapeHtml,
  });
  assert.ok(confirmHtml.includes('checkin-confirm-box'));
  assert.ok(confirmHtml.includes('09:15'));
});
