import assert from 'node:assert/strict';
import test from 'node:test';
import { CONFIRM_AUTO_DISMISS_MS, createAutoDismissTimer } from './feedbackTimer.js';

test('createAutoDismissTimer counts down 5 seconds and fires onExpire once', () => {
  let fakeNow = 1000;
  let scheduledCb = null;
  let clearedCount = 0;
  const ticks = [];
  let expireCount = 0;

  const timer = createAutoDismissTimer({
    durationMs: CONFIRM_AUTO_DISMISS_MS,
    tickMs: 1000,
    now: () => fakeNow,
    setIntervalFn: (cb) => {
      scheduledCb = cb;
      return 42;
    },
    clearIntervalFn: () => {
      clearedCount += 1;
    },
    onTick: (info) => ticks.push(info.remainingSeconds),
    onExpire: () => {
      expireCount += 1;
    },
  });

  timer.start();
  assert.equal(timer.isActive(), true);
  assert.deepEqual(ticks, [5]);

  fakeNow += 2000;
  scheduledCb();
  assert.deepEqual(ticks, [5, 3]);
  assert.equal(expireCount, 0);

  fakeNow += 3000;
  scheduledCb();
  assert.deepEqual(ticks, [5, 3, 0]);
  assert.equal(expireCount, 1);
  assert.equal(timer.isActive(), false);
  assert.equal(clearedCount, 1);

  // Extra callback after expiry must not re-fire onExpire
  scheduledCb();
  assert.equal(expireCount, 1);
});

test('createAutoDismissTimer cancel prevents onExpire when user interacts early', () => {
  let fakeNow = 5000;
  let scheduledCb = null;
  let expireCount = 0;

  const timer = createAutoDismissTimer({
    durationMs: CONFIRM_AUTO_DISMISS_MS,
    tickMs: 500,
    now: () => fakeNow,
    setIntervalFn: (cb) => {
      scheduledCb = cb;
      return 99;
    },
    clearIntervalFn: () => {},
    onExpire: () => {
      expireCount += 1;
    },
  });

  timer.start();
  assert.equal(timer.isActive(), true);

  fakeNow += 2000;
  timer.cancel();
  assert.equal(timer.isActive(), false);

  fakeNow += 5000;
  scheduledCb();
  assert.equal(expireCount, 0);
});
