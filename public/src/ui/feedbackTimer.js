/**
 * Pure 5-second auto-dismiss timer controller for confirmation notices.
 * Supports dependency injection for deterministic `node:test` verification.
 */

export const CONFIRM_AUTO_DISMISS_MS = 5000;

export function createAutoDismissTimer({
  durationMs = CONFIRM_AUTO_DISMISS_MS,
  tickMs = 200,
  now = () => Date.now(),
  setIntervalFn = setInterval,
  clearIntervalFn = clearInterval,
  onTick = () => {},
  onExpire = () => {},
} = {}) {
  let intervalId = null;
  let active = false;
  let settled = false;
  let endAt = 0;

  function emitTick() {
    const remainingMs = Math.max(0, endAt - now());
    const remainingSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
    const progressRatio = durationMs > 0 ? Math.max(0, Math.min(1, remainingMs / durationMs)) : 0;
    onTick({ remainingMs, remainingSeconds, progressRatio });
    return remainingMs;
  }

  function stop() {
    if (intervalId !== null) {
      clearIntervalFn(intervalId);
      intervalId = null;
    }
    active = false;
  }

  function start() {
    stop();
    settled = false;
    active = true;
    endAt = now() + durationMs;

    const initialRemaining = emitTick();
    if (initialRemaining <= 0) {
      stop();
      settled = true;
      onExpire();
      return;
    }

    intervalId = setIntervalFn(() => {
      if (!active || settled) return;
      const remainingMs = emitTick();
      if (remainingMs <= 0) {
        stop();
        settled = true;
        onExpire();
      }
    }, tickMs);
  }

  function cancel() {
    settled = true;
    stop();
  }

  function isActive() {
    return active && !settled;
  }

  return {
    start,
    cancel,
    isActive,
  };
}
