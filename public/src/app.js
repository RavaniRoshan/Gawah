/**
 * Gawah (गवाह) — Main Application Controller (Vanilla JS ES Modules, Zero Bundler).
 * Supports bilingual Hindi ('hi') and English ('en') UI + hi-IN / en-IN voice flows.
 */

import { verifyChain } from './chain/hash.js';
import {
  clearAllData,
  getLedgerSnapshot,
  recordTodayCheckin,
  saveDeal,
  seedDemoData,
  tamperOneEntry,
} from './db/store.js';
import {
  createInitialDialogueState,
  getDealSteps,
  interpretConfirmationTranscript,
} from './dialogue.js';
import { LANG_STORAGE_KEY, loadSavedLang, saveLang, t } from './i18n.js';
import { generateCaseFilePdf, PDF_LEGAL_FOOTER } from './pdf/caseFile.js';
import {
  buildCalendarMonths,
  formatHindiDate,
  formatRupees,
  getWeekdaysShort,
} from './ui/calendar.js';
import {
  isSpeechRecognitionSupported,
  listenOnceHindi,
  speakHindi,
  stopListening,
  stopSpeaking,
} from './voice/speech.js';

const appRoot = document.getElementById('app');

const state = {
  lang: loadSavedLang(), // 'hi' | 'en'
  mobileTab: 'home', // 'home' | 'case'
  muted: false,
  devOpen: new URLSearchParams(window.location.search).get('dev') === '1',
  brandTaps: 0,
  brandTapTimer: null,

  // Ledger state from IndexedDB
  loading: true,
  workerName: '',
  entries: [],
  activeDeal: null,
  checkins: [],
  todayCheckin: null,
  todayIso: '',

  // Guided deal dialogue
  dialogue: createInitialDialogueState(),

  // Verification & feedback
  verification: null,
  feedback: null, // { kind: 'ok' | 'danger' | 'info', title: string, body: string }
  voiceCheckinListening: false,
  busyPdf: false,
};

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getSteps() {
  return getDealSteps(state.lang);
}

function displayWorkerName() {
  const s = t(state.lang);
  if (!state.workerName || state.workerName === 'मज़दूर (स्वयं)') {
    return s.defaultWorkerName;
  }
  if (state.lang === 'en' && state.workerName === 'सुरेश कुमार (राजमिस्त्री)') {
    return s.demoWorkerName;
  }
  return state.workerName;
}

function syncDocumentLanguage() {
  const s = t(state.lang);
  document.documentElement.lang = state.lang;
  document.title = s.pageTitle;
}

function setLanguage(nextLang) {
  const normalized = saveLang(nextLang);
  if (state.lang === normalized) return;
  stopListening();
  stopSpeaking();
  state.lang = normalized;
  syncDocumentLanguage();
  // Clear transient feedback so stale single-language banner doesn't linger
  state.feedback = null;
  render();
}

function setFeedback(kind, title, body) {
  state.feedback = { kind, title, body };
}

async function refreshLedger({ autoVerify = false } = {}) {
  const snap = await getLedgerSnapshot();
  state.workerName = snap.workerName;
  state.entries = snap.entries;
  state.activeDeal = snap.activeDeal;
  state.checkins = snap.checkins;
  state.todayCheckin = snap.todayCheckin;
  state.todayIso = snap.todayIso;
  state.loading = false;

  if (autoVerify && state.entries.length > 0) {
    state.verification = await verifyChain(state.entries);
  } else if (state.entries.length === 0) {
    state.verification = null;
  }
  render();
}

/* ============================================================================
 * Guided Deal Dialogue Flow (Voice-First + Tap Fallback)
 * ========================================================================== */

async function startDealDialogue() {
  stopListening();
  stopSpeaking();
  state.dialogue = {
    ...createInitialDialogueState(),
    active: true,
    stepIndex: 0,
    phase: 'ask',
  };
  state.mobileTab = 'home';
  state.feedback = null;
  render();
  await promptCurrentStep({ autoListen: isSpeechRecognitionSupported() });
}

function cancelDealDialogue() {
  stopListening();
  stopSpeaking();
  state.dialogue = createInitialDialogueState();
  render();
}

async function promptCurrentStep({ autoListen = false } = {}) {
  const step = getSteps()[state.dialogue.stepIndex];
  if (!step || !state.dialogue.active) return;

  state.dialogue.phase = 'ask';
  state.dialogue.heardText = '';
  state.dialogue.parsedValue = null;
  state.dialogue.error = null;
  state.dialogue.interimText = '';
  render();

  await speakHindi(step.question, { muted: state.muted, lang: state.lang });

  if (autoListen && state.dialogue.active && state.dialogue.phase === 'ask') {
    await startStepListening();
  }
}

async function startStepListening() {
  const step = getSteps()[state.dialogue.stepIndex];
  if (!step || !state.dialogue.active) return;

  const s = t(state.lang);
  stopSpeaking();
  state.dialogue.phase = 'listening';
  state.dialogue.error = null;
  state.dialogue.interimText = '';
  render();

  try {
    const { transcript } = await listenOnceHindi({
      lang: state.lang,
      onInterim: (txt) => {
        state.dialogue.interimText = txt;
        const interimEl = document.getElementById('interim-transcript');
        if (interimEl) interimEl.textContent = txt ? s.interimPrefix(txt) : '';
      },
    });
    await handleStepTranscript(transcript, { fromVoice: true });
  } catch (err) {
    if (!state.dialogue.active) return;
    state.dialogue.phase = 'ask';
    state.dialogue.error = err.message || s.speechGenericError;
    render();
  }
}

async function handleStepTranscript(rawInput, { fromVoice = false } = {}) {
  const step = getSteps()[state.dialogue.stepIndex];
  if (!step || !state.dialogue.active) return;

  const s = t(state.lang);
  const trimmed = String(rawInput ?? '').trim();
  if (!trimmed) {
    state.dialogue.error = step.errorMsg;
    state.dialogue.phase = 'ask';
    render();
    return;
  }

  const parsed = step.parse(trimmed);
  state.dialogue.heardText = trimmed;

  if (parsed === null) {
    state.dialogue.parsedValue = null;
    state.dialogue.phase = 'ask';
    state.dialogue.error = `${step.errorMsg} ${s.parseHeardSuffix(trimmed)}`;
    render();
    await speakHindi(step.errorMsg, { muted: state.muted, lang: state.lang });
    return;
  }

  state.dialogue.parsedValue = parsed;
  state.dialogue.error = null;
  state.dialogue.phase = 'confirm';
  render();

  await speakHindi(step.readBack(parsed), { muted: state.muted, lang: state.lang });

  if (fromVoice && isSpeechRecognitionSupported() && state.dialogue.active && state.dialogue.phase === 'confirm') {
    await startConfirmListening();
  }
}

async function startConfirmListening() {
  if (!state.dialogue.active || state.dialogue.phase !== 'confirm') return;
  const s = t(state.lang);
  stopSpeaking();
  state.dialogue.phase = 'confirm_listening';
  state.dialogue.error = null;
  render();

  try {
    const { transcript } = await listenOnceHindi({ lang: state.lang });
    const verdict = interpretConfirmationTranscript(transcript);
    if (verdict === 'yes') {
      await confirmCurrentStep(true);
    } else if (verdict === 'no') {
      await confirmCurrentStep(false);
    } else {
      state.dialogue.phase = 'confirm';
      state.dialogue.error = s.confirmUnclear(transcript);
      render();
    }
  } catch (err) {
    if (!state.dialogue.active) return;
    state.dialogue.phase = 'confirm';
    state.dialogue.error = err.message;
    render();
  }
}

async function confirmCurrentStep(isYes) {
  stopListening();
  stopSpeaking();
  const steps = getSteps();
  const step = steps[state.dialogue.stepIndex];
  if (!step || !state.dialogue.active) return;

  if (!isYes) {
    await promptCurrentStep({ autoListen: false });
    return;
  }

  state.dialogue.slots[step.key] = state.dialogue.parsedValue;

  if (state.dialogue.stepIndex + 1 < steps.length) {
    state.dialogue.stepIndex += 1;
    await promptCurrentStep({ autoListen: false });
    return;
  }

  state.dialogue.phase = 'saving';
  render();

  const s = t(state.lang);
  try {
    const dealEntry = await saveDeal(state.dialogue.slots);
    state.dialogue = createInitialDialogueState();
    await refreshLedger({ autoVerify: true });
    setFeedback(
      'ok',
      s.dealSavedTitle,
      s.dealSavedBody(dealEntry.data.contractorName, formatRupees(dealEntry.data.dailyRate), dealEntry.seq)
    );
    render();
    await speakHindi(s.dealSavedSpeech, { muted: state.muted, lang: state.lang });
  } catch (err) {
    state.dialogue.phase = 'confirm';
    state.dialogue.error = s.saveError(err.message);
    render();
  }
}

/* ============================================================================
 * Daily Check-in ("आज आया" / "Arrived Today")
 * ========================================================================== */

async function handleCheckin() {
  stopListening();
  stopSpeaking();
  const s = t(state.lang);

  if (!state.activeDeal) {
    setFeedback('info', s.needDealTitle, s.needDealBody);
    render();
    await speakHindi(s.needDealSpeech, { muted: state.muted, lang: state.lang });
    return;
  }

  try {
    const res = await recordTodayCheckin(state.activeDeal.dealId, new Date());
    await refreshLedger({ autoVerify: true });
    const dateLabel = formatHindiDate(res.entry.data.date, state.lang);

    if (res.alreadyCheckedIn) {
      setFeedback('info', s.dupCheckinTitle, s.dupCheckinBody(dateLabel, res.entry.data.time));
      render();
      await speakHindi(s.dupCheckinSpeech(res.entry.data.time), { muted: state.muted, lang: state.lang });
    } else {
      setFeedback('ok', s.checkinSavedTitle, s.checkinSavedBody(dateLabel, res.entry.data.time, res.entry.seq));
      render();
      await speakHindi(s.checkinSavedSpeech, { muted: state.muted, lang: state.lang });
    }
  } catch (err) {
    setFeedback('danger', s.checkinErrTitle, err.message);
    render();
  }
}

async function handleVoiceCheckin() {
  const s = t(state.lang);
  if (!isSpeechRecognitionSupported()) {
    setFeedback('info', s.voiceUnsupportedTitle, s.voiceUnsupportedBody);
    render();
    return;
  }

  state.voiceCheckinListening = true;
  render();

  try {
    const { transcript } = await listenOnceHindi({ lang: state.lang });
    state.voiceCheckinListening = false;
    const lower = transcript.toLowerCase();
    const isCheckinPhrase =
      lower.includes('आया') ||
      lower.includes('aaya') ||
      lower.includes('aya') ||
      lower.includes('हाज़िरी') ||
      lower.includes('haziri') ||
      lower.includes('आज') ||
      lower.includes('arrived') ||
      lower.includes('present') ||
      lower.includes('check in') ||
      lower.includes('checkin') ||
      lower.includes('today');

    if (isCheckinPhrase) {
      await handleCheckin();
    } else {
      setFeedback('info', s.voiceHeardTitle(transcript), s.voiceCheckinRetryBody);
      render();
    }
  } catch (err) {
    state.voiceCheckinListening = false;
    setFeedback('info', s.voiceNoAudioTitle, err.message);
    render();
  }
}

/* ============================================================================
 * Chain Verification, Demo Mode, PDF Export, Hidden Dev Tamper
 * ========================================================================== */

async function handleVerifyChain() {
  const s = t(state.lang);
  if (state.entries.length === 0) {
    setFeedback('info', s.noRecordsVerifyTitle, s.noRecordsVerifyBody);
    render();
    return;
  }

  const result = await verifyChain(state.entries);
  state.verification = result;
  state.feedback = null;
  state.mobileTab = 'case';
  render();

  const el = document.querySelector('[data-testid="verify-result"]');
  if (el && typeof el.scrollIntoView === 'function') {
    el.scrollIntoView({ behavior: 'auto', block: 'nearest' });
  }
}

async function handleDemoMode() {
  stopListening();
  stopSpeaking();
  state.dialogue = createInitialDialogueState();
  const s = t(state.lang);

  try {
    const seeded = await seedDemoData();
    await refreshLedger({ autoVerify: true });
    state.mobileTab = 'case';
    setFeedback(
      'ok',
      s.demoReadyTitle,
      s.demoReadyBody(displayWorkerName(), seeded.workedDays, seeded.count)
    );
    render();
  } catch (err) {
    setFeedback('danger', s.demoErrTitle, err.message);
    render();
  }
}

async function handleDownloadPdf() {
  const s = t(state.lang);
  if (!state.activeDeal) {
    setFeedback('info', s.noPdfTitle, s.noPdfBody);
    render();
    return;
  }

  state.busyPdf = true;
  render();

  try {
    const verification = await verifyChain(state.entries);
    state.verification = verification;
    const out = await generateCaseFilePdf({
      workerName: displayWorkerName(),
      deal: state.activeDeal,
      checkins: state.checkins,
      entries: state.entries,
      verification,
      lang: state.lang,
    });
    setFeedback(
      'ok',
      s.pdfDoneTitle,
      s.pdfDoneBody(out.filename, out.workedDays, formatRupees(out.amountOwed), out.pageCount)
    );
  } catch (err) {
    setFeedback('danger', s.pdfErrTitle, err.message);
  } finally {
    state.busyPdf = false;
    render();
  }
}

async function handleDevTamper() {
  const s = t(state.lang);
  if (state.entries.length === 0) {
    setFeedback('info', s.tamperNoDataTitle, s.tamperNoDataBody);
    render();
    return;
  }
  const res = await tamperOneEntry();
  await refreshLedger({ autoVerify: false });
  state.verification = null;
  setFeedback('danger', s.tamperDoneTitle(res.seq), s.tamperDoneBody);
  state.mobileTab = 'case';
  render();
}

async function handleClearAll() {
  const s = t(state.lang);
  await clearAllData();
  state.verification = null;
  state.dialogue = createInitialDialogueState();
  await refreshLedger({ autoVerify: false });
  setFeedback('info', s.clearedTitle, s.clearedBody);
  render();
}

/* ============================================================================
 * SVG Affordance Icons (Functional Only, Inline, Zero External Assets)
 * ========================================================================== */

const ICONS = {
  mic: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>`,
  check: `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>`,
  plus: `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" x2="12" y1="5" y2="19"/><line x1="5" x2="19" y1="12" y2="12"/></svg>`,
  shield: `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>`,
  download: `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>`,
  volume: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`,
};

/* ============================================================================
 * View Renderers
 * ========================================================================== */

function renderFeedback() {
  if (!state.feedback) return '';
  const cls =
    state.feedback.kind === 'ok'
      ? 'notice notice-ok'
      : state.feedback.kind === 'danger'
        ? 'notice notice-danger'
        : 'notice notice-info';
  return `
    <div class="${cls}" role="status" aria-live="polite" data-testid="feedback-banner">
      <p class="notice-title">${escapeHtml(state.feedback.title)}</p>
      <p class="notice-body">${escapeHtml(state.feedback.body)}</p>
    </div>
  `;
}

function renderDialoguePanel() {
  const s = t(state.lang);
  const steps = getSteps();
  const d = state.dialogue;
  const step = steps[d.stepIndex];
  const progressPct = Math.round(((d.stepIndex + (d.phase === 'confirm' ? 0.5 : 0)) / steps.length) * 100);
  const isListening = d.phase === 'listening' || d.phase === 'confirm_listening';
  const isConfirming = d.phase === 'confirm' || d.phase === 'confirm_listening';

  const capturedEntries = Object.entries(d.slots);

  return `
    <section class="panel" aria-label="${escapeHtml(s.dialogueAria)}" data-testid="deal-dialogue">
      <div class="step-progress">
        <span>${escapeHtml(s.stepCounter(d.stepIndex + 1, steps.length, step.label))}</span>
        <button type="button" class="btn btn-ghost" data-action="cancel-dialogue">${escapeHtml(s.closeBtn)}</button>
      </div>

      <div class="progress-track" aria-hidden="true">
        <div class="progress-fill" style="width: ${progressPct}%"></div>
      </div>

      <h2 class="question-prompt">${escapeHtml(step.question)}</h2>
      <p class="question-hint">${escapeHtml(step.hint)}</p>

      ${
        !isConfirming
          ? `
        <button
          type="button"
          class="mic-btn ${isListening ? 'is-listening' : ''}"
          data-action="listen-step"
        >
          ${ICONS.mic}
          <span>${escapeHtml(isListening ? s.micListeningBtn : s.micSpeakBtn)}</span>
        </button>

        <p id="interim-transcript" class="heard-line" style="margin-top: 8px; min-height: 20px;">
          ${d.interimText ? escapeHtml(s.interimPrefix(d.interimText)) : ''}
        </p>

        <div class="fallback-divider"><span>${escapeHtml(s.fallbackDivider)}</span></div>

        ${
          step.chips.length > 0
            ? `<div class="quick-chips">
                ${step.chips
                  .map(
                    (chip) =>
                      `<button type="button" class="chip-btn" data-action="pick-chip" data-value="${escapeHtml(chip)}">${escapeHtml(chip)}</button>`
                  )
                  .join('')}
              </div>`
            : ''
        }

        <form class="input-row" data-form="step-fallback">
          <label class="sr-only" for="step-text-input">${escapeHtml(step.label)}</label>
          <input
            id="step-text-input"
            name="answer"
            type="${step.inputType}"
            class="text-input"
            placeholder="${escapeHtml(step.placeholder)}"
            autocomplete="off"
          />
          <button type="submit" class="btn btn-primary">${escapeHtml(s.nextBtn)}</button>
        </form>
      `
          : `
        <div class="confirm-box" data-testid="confirm-step-box">
          <p class="heard-line">${escapeHtml(s.heardPrefix)} <strong>"${escapeHtml(d.heardText)}"</strong></p>
          <p class="parsed-value tabular">${escapeHtml(step.formatDisplay(d.parsedValue))}</p>
          <p class="confirm-question">${escapeHtml(s.confirmQuestion)}</p>

          <div class="confirm-buttons">
            <button type="button" class="btn btn-ok btn-lg" data-action="confirm-yes">
              ${escapeHtml(s.confirmYesBtn)}
            </button>
            <button type="button" class="btn btn-secondary btn-lg" data-action="confirm-no">
              ${escapeHtml(s.confirmNoBtn)}
            </button>
          </div>

          <div class="confirm-voice-row">
            <button type="button" class="btn btn-ghost" data-action="listen-confirm">
              ${ICONS.mic}
              <span>${escapeHtml(d.phase === 'confirm_listening' ? s.confirmVoiceListening : s.confirmVoiceBtn)}</span>
            </button>
          </div>
        </div>
      `
      }

      ${
        d.error
          ? `<div class="notice notice-danger" role="alert"><p class="notice-body">${escapeHtml(d.error)}</p></div>`
          : ''
      }

      ${
        capturedEntries.length > 0
          ? `
        <div class="captured-list">
          ${capturedEntries
            .map(([k, v]) => {
              const st = steps.find((x) => x.key === k);
              return `
                <div>
                  <div class="captured-item-label">${escapeHtml(st ? st.label : k)}</div>
                  <div class="captured-item-val tabular">${escapeHtml(st ? st.formatDisplay(v) : String(v))}</div>
                </div>
              `;
            })
            .join('')}
        </div>
      `
          : ''
      }
    </section>
  `;
}

function renderHomePanel() {
  if (state.dialogue.active) {
    return renderDialoguePanel();
  }

  const s = t(state.lang);
  const checkedInToday = Boolean(state.todayCheckin);
  const todayFormatted = formatHindiDate(state.todayIso, state.lang);
  const checkinCaption = checkedInToday
    ? s.checkinDoneCaption(state.todayCheckin.data.time)
    : state.activeDeal
      ? s.checkinReadyCaption(todayFormatted)
      : s.checkinNeedDealCaption;

  return `
    <section class="panel" aria-label="${escapeHtml(s.homeAria)}">
      <h1 class="home-heading">${escapeHtml(s.homeHeading)}</h1>
      <div class="home-meta-bar">
        <div class="home-meta-info">
          <span>${escapeHtml(displayWorkerName())}</span>
          <span aria-hidden="true">·</span>
          <span class="tabular">${escapeHtml(todayFormatted)}</span>
        </div>
        <button type="button" class="mute-toggle" data-action="toggle-mute">
          ${ICONS.volume}
          <span>${escapeHtml(state.muted ? s.soundOff : s.soundOn)}</span>
        </button>
      </div>

      <div class="giant-actions">
        <button
          type="button"
          class="giant-btn giant-btn-checkin ${checkedInToday ? 'is-done' : ''}"
          data-action="checkin"
          data-testid="btn-checkin"
        >
          <span class="giant-btn-text">
            <span class="giant-btn-title">${escapeHtml(s.checkinTitle)}</span>
            <span class="giant-btn-caption">${escapeHtml(checkinCaption)}</span>
          </span>
          <span class="giant-btn-icon">${ICONS.check}</span>
        </button>

        <button
          type="button"
          class="giant-btn giant-btn-primary"
          data-action="new-deal"
          data-testid="btn-new-deal"
        >
          <span class="giant-btn-text">
            <span class="giant-btn-title">${escapeHtml(s.newDealTitle)}</span>
            <span class="giant-btn-caption">${escapeHtml(s.newDealCaption)}</span>
          </span>
          <span class="giant-btn-icon">${ICONS.plus}</span>
        </button>
      </div>

      <div class="voice-checkin-row">
        <span style="font-size: 0.88rem; color: var(--ink-secondary);">
          ${escapeHtml(s.voiceCheckinHint)}
        </span>
        <button type="button" class="btn btn-secondary" data-action="voice-checkin">
          ${ICONS.mic}
          <span>${escapeHtml(state.voiceCheckinListening ? s.voiceCheckinListening : s.voiceCheckinBtn)}</span>
        </button>
      </div>

      ${renderFeedback()}
    </section>

    ${
      state.activeDeal
        ? `
      <section class="panel mobile-only" aria-label="${escapeHtml(s.mobileSummaryAria)}">
        <div class="panel-header" style="margin-bottom: 10px;">
          <div>
            <h2 class="panel-title">${escapeHtml(state.activeDeal.data.contractorName)}</h2>
            <p class="panel-subtitle">${escapeHtml(state.activeDeal.data.site)}</p>
          </div>
          <span class="tabular" style="font-weight:700; font-size:1.15rem; color:var(--semantic-ok);">
            ${formatRupees(state.checkins.length * state.activeDeal.data.dailyRate)}
          </span>
        </div>
        <div class="home-meta" style="margin-bottom: 12px;">
          <span class="tabular">${escapeHtml(s.daysWorkedShort(state.checkins.length))}</span>
          <span aria-hidden="true">·</span>
          <span class="tabular">${escapeHtml(s.perDayShort(formatRupees(state.activeDeal.data.dailyRate)))}</span>
        </div>
        <button type="button" class="btn btn-secondary btn-block" data-action="switch-tab" data-tab="case">
          ${escapeHtml(s.openCaseFileBtn)}
        </button>
      </section>
    `
        : ''
    }
  `;
}

function renderCaseFilePanel() {
  const s = t(state.lang);

  if (!state.activeDeal) {
    return `
      <section class="panel" aria-label="${escapeHtml(s.navCase)}" data-testid="case-file-empty">
        <div class="empty-state">
          <h3>${escapeHtml(s.caseEmptyTitle)}</h3>
          <p>${escapeHtml(s.caseEmptyBody)}</p>
          <div style="display:flex; flex-wrap:wrap; justify-content:center; gap:10px;">
            <button type="button" class="btn btn-primary" data-action="new-deal">${escapeHtml(s.newDealStartBtn)}</button>
            <button type="button" class="btn btn-secondary" data-action="demo-mode">${escapeHtml(s.demoModeFull)}</button>
          </div>
        </div>
      </section>
    `;
  }

  const deal = state.activeDeal;
  const workedDays = state.checkins.length;
  const dailyRate = Number(deal.data.dailyRate || 0);
  const amountOwed = workedDays * dailyRate;
  const months = buildCalendarMonths(deal.data.startDate, state.checkins, state.lang);
  const weekdays = getWeekdaysShort(state.lang);
  const detailBySeq = new Map((state.verification?.details || []).map((x) => [x.seq, x]));

  let brokenReasonText = '';
  if (state.verification && !state.verification.valid) {
    const brokenRow = state.verification.details[state.verification.firstBrokenIndex];
    brokenReasonText = brokenRow && !brokenRow.linkOk ? s.verifyBrokenReasonLink : s.verifyBrokenReasonHash;
  }

  return `
    <section class="panel" aria-label="${escapeHtml(s.navCase)}" data-testid="case-file-panel">
      <div class="panel-header">
        <div>
          <h2 class="panel-title">${escapeHtml(s.caseFileTitle)}</h2>
          <p class="panel-subtitle">
            ${escapeHtml(displayWorkerName())} · ${escapeHtml(deal.data.contractorName)} · ${escapeHtml(deal.data.site)}
          </p>
        </div>
      </div>

      <div class="kpi-strip">
        <div class="kpi-item">
          <p class="kpi-label">${escapeHtml(s.kpiDaysLabel)}</p>
          <p class="kpi-value tabular" data-testid="total-days">${escapeHtml(s.kpiDaysValue(workedDays))}</p>
        </div>
        <div class="kpi-item">
          <p class="kpi-label">${escapeHtml(s.kpiRateLabel)}</p>
          <p class="kpi-value tabular">${formatRupees(dailyRate)}</p>
        </div>
        <div class="kpi-item kpi-item-total">
          <p class="kpi-label">${escapeHtml(s.kpiOwedLabel)}</p>
          <p class="kpi-value tabular" data-testid="amount-owed">${formatRupees(amountOwed)}</p>
        </div>
      </div>

      <div class="toolbar-actions">
        <button
          type="button"
          class="btn btn-primary"
          data-action="download-pdf"
          data-testid="btn-download-pdf"
          ${state.busyPdf ? 'disabled' : ''}
        >
          ${ICONS.download}
          <span>${escapeHtml(state.busyPdf ? s.buildingPdfBtn : s.downloadPdfBtn)}</span>
        </button>

        <button
          type="button"
          class="btn btn-secondary"
          data-action="verify-chain"
          data-testid="btn-verify"
        >
          ${ICONS.shield}
          <span>${escapeHtml(s.verifyBtn)}</span>
        </button>
      </div>

      ${
        state.verification
          ? `
        <div
          class="notice ${state.verification.valid ? 'notice-ok' : 'notice-danger'}"
          data-testid="verify-result"
          data-valid="${state.verification.valid ? 'true' : 'false'}"
        >
          <p class="notice-title">
            ${escapeHtml(
              state.verification.valid
                ? s.verifyOkTitle(state.verification.checkedCount)
                : s.verifyBrokenTitle(state.verification.firstBrokenSeq)
            )}
          </p>
          <p class="notice-body">
            ${escapeHtml(state.verification.valid ? s.verifyOkBody : brokenReasonText)}
          </p>
        </div>
      `
          : ''
      }

      <div class="terms-list" style="margin-top: 18px;">
        <div>
          <p class="term-label">${escapeHtml(s.termContractorName)}</p>
          <p class="term-value">${escapeHtml(deal.data.contractorName)}</p>
        </div>
        <div>
          <p class="term-label">${escapeHtml(s.termContractorPhone)}</p>
          <p class="term-value mono">${escapeHtml(deal.data.contractorPhone)}</p>
        </div>
        <div>
          <p class="term-label">${escapeHtml(s.termSite)}</p>
          <p class="term-value">${escapeHtml(deal.data.site)}</p>
        </div>
        <div>
          <p class="term-label">${escapeHtml(s.termDailyRate)}</p>
          <p class="term-value tabular">${escapeHtml(s.ratePerDayDisplay(formatRupees(dailyRate)))}</p>
        </div>
        <div>
          <p class="term-label">${escapeHtml(s.termWorkers)}</p>
          <p class="term-value tabular">${escapeHtml(s.workersUnit(deal.data.workerCount))}</p>
        </div>
        <div>
          <p class="term-label">${escapeHtml(s.termStartDate)}</p>
          <p class="term-value tabular">${escapeHtml(formatHindiDate(deal.data.startDate, state.lang))}</p>
        </div>
      </div>

      <div class="calendar-section-header">
        <h3 class="section-heading">${escapeHtml(s.calendarHeading)}</h3>
        <div class="calendar-legend">
          <span class="legend-item"><span class="legend-swatch swatch-worked"></span> ${escapeHtml(s.legendWorked(workedDays))}</span>
          <span class="legend-item"><span class="legend-swatch swatch-gap"></span> ${escapeHtml(s.legendGap)}</span>
        </div>
      </div>

      <div class="calendar-months" data-testid="attendance-calendar">
        ${months
          .map(
            (month) => `
          <div class="month-block">
            <div class="month-header">
              <h4 class="month-title">${escapeHtml(month.title)}</h4>
              <span class="month-stats tabular">${escapeHtml(s.monthStats(month.workedCount, month.gapCount))}</span>
            </div>
            <div class="weekday-row">
              ${weekdays.map((d) => `<div class="weekday-cell">${escapeHtml(d)}</div>`).join('')}
            </div>
            <div class="days-grid">
              ${month.cells
                .map((c) => {
                  if (c.empty) return `<div class="day-cell is-empty"></div>`;
                  const title =
                    c.status === 'worked'
                      ? s.dayWorkedTooltip(c.iso, c.time)
                      : c.status === 'gap'
                        ? s.dayGapTooltip(c.iso)
                        : c.iso;
                  return `<div class="day-cell is-${c.status}" title="${escapeHtml(title)}">${c.day}</div>`;
                })
                .join('')}
            </div>
          </div>
        `
          )
          .join('')}
      </div>

      <div class="calendar-section-header" style="margin-top: 24px;">
        <h3 class="section-heading">${escapeHtml(s.hashTableHeading(state.entries.length))}</h3>
      </div>

      <div class="table-wrap">
        <table class="hash-table" data-testid="hash-chain-table">
          <thead>
            <tr>
              <th>${escapeHtml(s.colSeq)}</th>
              <th>${escapeHtml(s.colType)}</th>
              <th>${escapeHtml(s.colDateTime)}</th>
              <th>${escapeHtml(s.colPrevHash)}</th>
              <th>${escapeHtml(s.colHash)}</th>
              <th>${escapeHtml(s.colStatus)}</th>
            </tr>
          </thead>
          <tbody>
            ${state.entries
              .map((entry) => {
                const check = detailBySeq.get(entry.seq);
                const isBroken = check ? !check.ok : false;
                const typeLabel = entry.type === 'deal' ? s.typeDeal : s.typeCheckin;
                const dtLabel =
                  entry.type === 'checkin'
                    ? `${entry.data.date} · ${entry.data.time}`
                    : `${entry.data.startDate} ${s.dealStartSuffix}`;
                const statusHtml = !check
                  ? `<span style="color:var(--ink-muted)">${escapeHtml(s.statusPending)}</span>`
                  : check.ok
                    ? `<span class="status-ok">${escapeHtml(s.statusOk)}</span>`
                    : `<span class="status-broken">${escapeHtml(s.statusBroken)}</span>`;
                return `
                  <tr class="${isBroken ? 'row-broken' : ''}" data-seq="${entry.seq}">
                    <td class="mono" data-label="${escapeHtml(s.colSeq)}">#${entry.seq}</td>
                    <td data-label="${escapeHtml(s.colType)}">${escapeHtml(typeLabel)}</td>
                    <td class="mono" data-label="${escapeHtml(s.colDateTime)}">${escapeHtml(dtLabel)}</td>
                    <td class="mono" data-label="${escapeHtml(s.colPrevHash)}" title="${escapeHtml(entry.prevHash)}">${escapeHtml(entry.prevHash.slice(0, 10))}…</td>
                    <td class="mono" data-label="${escapeHtml(s.colHash)}" title="${escapeHtml(entry.hash)}">${escapeHtml(entry.hash.slice(0, 14))}…</td>
                    <td data-label="${escapeHtml(s.colStatus)}">${statusHtml}</td>
                  </tr>
                `;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    </section>
  `;
}

function render() {
  syncDocumentLanguage();
  const s = t(state.lang);
  const showHomeOnMobile = state.mobileTab === 'home';
  const showCaseOnMobile = state.mobileTab === 'case';

  appRoot.innerHTML = `
    <div class="app-shell">
      <header class="topbar">
        <div class="topbar-inner">
          <button type="button" class="brand-mark" data-action="brand-tap" aria-label="${escapeHtml(s.brandAria)}">
            ${escapeHtml(s.brand)}
          </button>

          <nav class="top-nav" aria-label="${escapeHtml(s.navAria)}">
            <button
              type="button"
              class="nav-link ${showHomeOnMobile ? 'is-active' : ''}"
              data-action="switch-tab"
              data-tab="home"
            >
              ${escapeHtml(s.navHome)}
            </button>
            <button
              type="button"
              class="nav-link ${showCaseOnMobile ? 'is-active' : ''}"
              data-action="switch-tab"
              data-tab="case"
            >
              ${escapeHtml(s.navCase)}
            </button>
          </nav>

          <button
            type="button"
            class="topbar-action"
            data-action="demo-mode"
            data-testid="btn-demo-mode"
          >
            ${escapeHtml(s.demoMode)}
          </button>
        </div>
      </header>

      <main class="workspace">
        <div class="workspace-toolbar">
          <div class="lang-switch" role="group" aria-label="${escapeHtml(s.langGroupAria)}" data-testid="lang-switch">
            <button
              type="button"
              class="lang-btn ${state.lang === 'hi' ? 'is-active' : ''}"
              aria-pressed="${state.lang === 'hi' ? 'true' : 'false'}"
              data-action="set-lang"
              data-lang="hi"
              data-testid="btn-lang-hi"
            >
              हिंदी
            </button>
            <button
              type="button"
              class="lang-btn ${state.lang === 'en' ? 'is-active' : ''}"
              aria-pressed="${state.lang === 'en' ? 'true' : 'false'}"
              data-action="set-lang"
              data-lang="en"
              data-testid="btn-lang-en"
            >
              English
            </button>
          </div>
        </div>

        <div class="workspace-grid">
          <div class="${showHomeOnMobile ? '' : 'desktop-panel-hidden'}">
            ${renderHomePanel()}
          </div>
          <div class="${showCaseOnMobile ? '' : 'desktop-panel-hidden'}">
            ${renderCaseFilePanel()}
          </div>
        </div>
      </main>

      <footer class="site-footer">
        <div class="footer-inner">
          <p class="footer-disclaimer">${escapeHtml(PDF_LEGAL_FOOTER)}</p>
          <button
            type="button"
            class="dev-toggle"
            data-action="toggle-dev"
            aria-expanded="${state.devOpen ? 'true' : 'false'}"
            data-testid="btn-dev-toggle"
          >
            ${escapeHtml(state.devOpen ? s.devCloseBtn : s.devOpenBtn)}
          </button>
        </div>

        ${
          state.devOpen
            ? `
          <div class="dev-drawer" data-testid="dev-drawer">
            <p class="dev-drawer-info">
              <strong>${escapeHtml(s.devDrawerLabel)}</strong> ${escapeHtml(s.devDrawerText)}
            </p>
            <div class="dev-drawer-actions">
              <button type="button" class="btn btn-danger" data-action="dev-tamper" data-testid="btn-dev-tamper">
                ${escapeHtml(s.devTamperBtn)}
              </button>
              <button type="button" class="btn btn-secondary" data-action="clear-all">
                ${escapeHtml(s.devClearBtn)}
              </button>
            </div>
          </div>
        `
            : ''
        }
      </footer>
    </div>
  `;
}

/* ============================================================================
 * Event Delegation
 * ========================================================================== */

appRoot.addEventListener('click', (event) => {
  const btn = event.target.closest('[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;

  if (action === 'set-lang') {
    setLanguage(btn.dataset.lang);
  } else if (action === 'new-deal') {
    startDealDialogue();
  } else if (action === 'cancel-dialogue') {
    cancelDealDialogue();
  } else if (action === 'listen-step') {
    startStepListening();
  } else if (action === 'pick-chip') {
    handleStepTranscript(btn.dataset.value, { fromVoice: false });
  } else if (action === 'confirm-yes') {
    confirmCurrentStep(true);
  } else if (action === 'confirm-no') {
    confirmCurrentStep(false);
  } else if (action === 'listen-confirm') {
    startConfirmListening();
  } else if (action === 'checkin') {
    handleCheckin();
  } else if (action === 'voice-checkin') {
    handleVoiceCheckin();
  } else if (action === 'demo-mode') {
    handleDemoMode();
  } else if (action === 'verify-chain') {
    handleVerifyChain();
  } else if (action === 'download-pdf') {
    handleDownloadPdf();
  } else if (action === 'switch-tab') {
    state.mobileTab = btn.dataset.tab || 'home';
    render();
  } else if (action === 'toggle-mute') {
    state.muted = !state.muted;
    if (state.muted) stopSpeaking();
    render();
  } else if (action === 'toggle-dev') {
    state.devOpen = !state.devOpen;
    render();
  } else if (action === 'brand-tap') {
    state.mobileTab = 'home';
    state.brandTaps += 1;
    clearTimeout(state.brandTapTimer);
    state.brandTapTimer = setTimeout(() => {
      state.brandTaps = 0;
    }, 1200);
    if (state.brandTaps >= 3) {
      state.devOpen = !state.devOpen;
      state.brandTaps = 0;
    }
    render();
  } else if (action === 'dev-tamper') {
    handleDevTamper();
  } else if (action === 'clear-all') {
    handleClearAll();
  }
});

appRoot.addEventListener('submit', (event) => {
  const form = event.target.closest('[data-form="step-fallback"]');
  if (!form) return;
  event.preventDefault();
  const input = form.querySelector('input[name="answer"]');
  if (input) {
    handleStepTranscript(input.value, { fromVoice: false });
  }
});

window.addEventListener('storage', (event) => {
  if (event.key !== LANG_STORAGE_KEY) return;
  const nextLang = event.newValue === 'en' ? 'en' : 'hi';
  if (state.lang !== nextLang) {
    state.lang = nextLang;
    syncDocumentLanguage();
    render();
  }
});

// Boot application
refreshLedger({ autoVerify: true });
