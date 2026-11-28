/**
 * Chrome-first Hindi Web Speech wrapper (speechSynthesis hi-IN + webkitSpeechRecognition hi-IN).
 * Gracefully degrades when speech APIs are unavailable so tap/type fallback always works.
 */

import { t } from '../i18n.js';

const SpeechRecognitionCtor =
  typeof window !== 'undefined'
    ? window.SpeechRecognition || window.webkitSpeechRecognition || null
    : null;

export function isSpeechRecognitionSupported() {
  return Boolean(SpeechRecognitionCtor);
}

export function isSpeechSynthesisSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

let activeRecognition = null;

export function stopListening() {
  if (activeRecognition) {
    try {
      activeRecognition.abort();
    } catch {
      // ignore abort errors
    }
    activeRecognition = null;
  }
}

export function stopSpeaking() {
  if (isSpeechSynthesisSupported()) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore cancel errors
    }
  }
}

/**
 * Speak a prompt using speechSynthesis (hi-IN or en-IN).
 * Resolves cleanly even if voices aren't installed or speech is blocked.
 */
export function speakHindi(text, { muted = false, lang = 'hi' } = {}) {
  if (muted || !isSpeechSynthesisSupported() || !text) {
    return Promise.resolve();
  }

  const locale = lang === 'en' ? 'en-IN' : 'hi-IN';
  const prefix = lang === 'en' ? 'en' : 'hi';

  return new Promise((resolve) => {
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = locale;
      utterance.rate = 0.96;
      utterance.pitch = 1.0;

      const voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
      const exactVoice = voices.find((v) => v.lang && v.lang.toLowerCase() === locale.toLowerCase());
      const fallbackVoice = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith(prefix));
      if (exactVoice || fallbackVoice) {
        utterance.voice = exactVoice || fallbackVoice;
      }

      let settled = false;
      const done = () => {
        if (!settled) {
          settled = true;
          resolve();
        }
      };

      utterance.onend = done;
      utterance.onerror = done;

      const safetyMs = Math.min(8000, Math.max(1800, text.length * 85));
      setTimeout(done, safetyMs);

      window.speechSynthesis.speak(utterance);
    } catch {
      resolve();
    }
  });
}

/**
 * Listen once in Hindi (hi-IN) or Indian English (en-IN) using webkitSpeechRecognition.
 */
export function listenOnceHindi({ onStart, onInterim, lang = 'hi' } = {}) {
  stopListening();
  const s = t(lang);

  if (!SpeechRecognitionCtor) {
    return Promise.reject(new Error(s.speechUnsupported));
  }

  return new Promise((resolve, reject) => {
    const recognition = new SpeechRecognitionCtor();
    activeRecognition = recognition;
    recognition.lang = lang === 'en' ? 'en-IN' : 'hi-IN';
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;

    let finalTranscript = '';
    let settled = false;

    const cleanup = () => {
      if (activeRecognition === recognition) {
        activeRecognition = null;
      }
    };

    recognition.onstart = () => {
      if (onStart) onStart();
    };

    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const res = event.results[i];
        const txt = res[0]?.transcript || '';
        if (res.isFinal) {
          finalTranscript += txt;
        } else {
          interim += txt;
        }
      }
      if (onInterim) {
        onInterim((finalTranscript || interim).trim());
      }
    };

    recognition.onerror = (event) => {
      cleanup();
      if (settled) return;
      settled = true;
      const code = event.error;
      if (code === 'not-allowed' || code === 'service-not-allowed') {
        reject(new Error(s.speechNotAllowed));
      } else if (code === 'network') {
        reject(new Error(s.speechNetwork));
      } else if (code === 'no-speech') {
        reject(new Error(s.speechNoSpeech));
      } else {
        reject(new Error(s.speechGenericError));
      }
    };

    recognition.onend = () => {
      cleanup();
      if (settled) return;
      settled = true;
      const trimmed = finalTranscript.trim();
      if (trimmed) {
        resolve({ transcript: trimmed });
      } else {
        reject(new Error(s.speechNoSpeech));
      }
    };

    try {
      recognition.start();
    } catch {
      cleanup();
      if (!settled) {
        settled = true;
        reject(new Error(s.speechStartFailed));
      }
    }
  });
}
