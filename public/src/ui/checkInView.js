/**
 * CheckInView — Voice-first daily attendance check-in component.
 * Uses the `.mic-btn` control to initiate voice input, handles browser audio
 * recording permissions (`getUserMedia` / Permissions API), processes audio
 * (live Web Speech when available, or deterministic mock audio processing in
 * headless/offline environments), and presents a 'confirm' step before writing
 * the SHA-256 hash-chained attendance record to IndexedDB.
 */

import { t } from '../i18n.js';
import { formatIsoDate } from '../parse/date.js';
import { formatHindiDate } from './calendar.js';

export function createInitialCheckInState() {
  return {
    active: false,
    phase: 'idle', // 'idle' | 'requesting_permission' | 'recording' | 'processing' | 'confirm' | 'permission_denied' | 'saving'
    permission: 'unknown', // 'unknown' | 'granted' | 'denied' | 'unavailable'
    heardText: '',
    processedDate: '',
    processedTime: '',
    isMockAudio: false,
    error: null,
  };
}

/**
 * Request browser microphone recording permission cleanly.
 * Releases the MediaStream immediately after verifying permission.
 * Accepts optional injected `mediaDevices` and `permissions` for pure unit tests.
 */
export async function requestAudioPermission({ mediaDevices, permissions } = {}) {
  const nav = typeof navigator !== 'undefined' ? navigator : null;
  const perms = permissions !== undefined ? permissions : nav?.permissions;
  const devices = mediaDevices !== undefined ? mediaDevices : nav?.mediaDevices;

  if (perms && typeof perms.query === 'function') {
    try {
      const status = await perms.query({ name: 'microphone' });
      if (status && status.state === 'denied') {
        return { status: 'denied', reason: 'PermissionDenied' };
      }
    } catch {
      // Some browsers do not support permissions.query({ name: 'microphone' })
    }
  }

  if (!devices || typeof devices.getUserMedia !== 'function') {
    return { status: 'unavailable', reason: 'MediaDevicesUnavailable' };
  }

  try {
    const stream = await devices.getUserMedia({ audio: true });
    if (stream && typeof stream.getTracks === 'function') {
      for (const track of stream.getTracks()) {
        try {
          track.stop();
        } catch {
          // ignore track cleanup error
        }
      }
    }
    return { status: 'granted', reason: null };
  } catch (err) {
    const name = err?.name || '';
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
      return { status: 'denied', reason: name };
    }
    return { status: 'unavailable', reason: name || 'AudioDeviceError' };
  }
}

/**
 * Process captured check-in audio.
 * Uses live speech recognition when `liveListen` resolves; otherwise runs a short
 * mock audio-processing pass so the confirmation step is always reachable and testable.
 */
export async function processCheckInAudio({
  lang = 'hi',
  liveListen = null,
  now = new Date(),
  mockDelayMs = 350,
} = {}) {
  const date = formatIsoDate(now);
  const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  if (typeof liveListen === 'function') {
    try {
      const res = await liveListen();
      const transcript = String(res?.transcript || '').trim();
      if (transcript) {
        return { transcript, date, time, isMockAudio: false };
      }
    } catch {
      // Fall through to mock audio processing when speech backend is unavailable
    }
  }

  if (mockDelayMs > 0) {
    await new Promise((resolve) => setTimeout(resolve, mockDelayMs));
  }

  return {
    transcript: lang === 'en' ? 'Arrived today' : 'आज आया',
    date,
    time,
    isMockAudio: true,
  };
}

/**
 * Render the CheckInView component HTML.
 * Uses `.mic-btn` for voice initiation and `.confirm-box` for post-processing confirmation.
 */
export function renderCheckInView({
  checkInState,
  lang,
  activeDeal,
  todayCheckin,
  micIcon,
  checkIcon,
  escapeHtml,
}) {
  const s = t(lang);
  const ci = checkInState;
  const isBusy =
    ci.phase === 'requesting_permission' ||
    ci.phase === 'recording' ||
    ci.phase === 'processing' ||
    ci.phase === 'saving';
  const isConfirming = ci.phase === 'confirm';
  const isDenied = ci.phase === 'permission_denied';

  const micLabel =
    ci.phase === 'requesting_permission'
      ? s.checkInViewRequestingPerm
      : ci.phase === 'recording'
        ? s.checkInViewRecording
        : ci.phase === 'processing'
          ? s.checkInViewProcessing
          : s.checkInViewMicBtn;

  const dealLine = activeDeal
    ? `${activeDeal.data.contractorName} · ${activeDeal.data.site}`
    : s.checkinNeedDealCaption;

  return `
    <section class="panel" aria-label="${escapeHtml(s.checkInViewAria)}" data-testid="checkin-view">
      <div class="step-progress">
        <span>${escapeHtml(s.checkInViewTitle)}</span>
        <button type="button" class="btn btn-ghost" data-action="close-checkin-view">
          ${escapeHtml(s.closeBtn)}
        </button>
      </div>

      <h2 class="question-prompt">${escapeHtml(s.checkInViewPrompt)}</h2>
      <p class="question-hint">${escapeHtml(dealLine)}</p>

      ${
        todayCheckin
          ? `
        <div class="notice notice-ok" data-testid="checkin-already-done">
          <p class="notice-title">${escapeHtml(s.dupCheckinTitle)}</p>
          <p class="notice-body">${escapeHtml(
            s.dupCheckinBody(formatHindiDate(todayCheckin.data.date, lang), todayCheckin.data.time)
          )}</p>
        </div>
      `
          : !isConfirming
            ? `
        <button
          type="button"
          class="mic-btn ${isBusy ? 'is-listening' : ''}"
          data-action="checkin-view-mic"
          data-testid="checkin-mic-btn"
          ${isBusy ? 'disabled' : ''}
        >
          ${micIcon}
          <span>${escapeHtml(micLabel)}</span>
        </button>

        ${
          isDenied
            ? `
          <div class="notice notice-danger" role="alert" data-testid="checkin-permission-denied">
            <p class="notice-title">${escapeHtml(s.checkInViewPermDeniedTitle)}</p>
            <p class="notice-body">${escapeHtml(s.checkInViewPermDeniedBody)}</p>
          </div>
        `
            : ''
        }

        ${
          ci.error && !isDenied
            ? `<div class="notice notice-danger" role="alert"><p class="notice-body">${escapeHtml(ci.error)}</p></div>`
            : ''
        }

        <div class="fallback-divider"><span>${escapeHtml(s.checkInViewTapDivider)}</span></div>

        <button
          type="button"
          class="btn btn-ok btn-lg btn-block"
          data-action="checkin"
          data-testid="checkin-tap-fallback"
        >
          ${checkIcon}
          <span>${escapeHtml(s.checkInViewTapFallbackBtn)}</span>
        </button>
      `
            : `
        <div class="confirm-box" data-testid="checkin-confirm-box">
          <p class="heard-line">
            ${escapeHtml(s.heardPrefix)} <strong>"${escapeHtml(ci.heardText)}"</strong>
            ${ci.isMockAudio ? ` · ${escapeHtml(s.checkInViewMockTag)}` : ''}
          </p>
          <p class="parsed-value tabular">
            ${escapeHtml(formatHindiDate(ci.processedDate, lang))} · ${escapeHtml(ci.processedTime)}
          </p>
          <p class="confirm-question">${escapeHtml(s.checkInViewConfirmQuestion)}</p>

          <div class="confirm-buttons">
            <button
              type="button"
              class="btn btn-ok btn-lg"
              data-action="checkin-view-confirm-yes"
              data-testid="checkin-confirm-yes"
            >
              ${escapeHtml(s.confirmYesBtn)}
            </button>
            <button
              type="button"
              class="btn btn-secondary btn-lg"
              data-action="checkin-view-confirm-no"
              data-testid="checkin-confirm-no"
            >
              ${escapeHtml(s.confirmNoBtn)}
            </button>
          </div>
        </div>
      `
      }
    </section>
  `;
}
