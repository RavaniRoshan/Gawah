# गवाह (Gawah) — Voice-First Proof-of-Work Ledger

Static, offline-capable Hindi proof-of-work web app for daily-wage workers in India. Built with vanilla JS ES modules, IndexedDB, Web Crypto SHA-256 hash chaining, bundled Noto Sans Devanagari, and vendored jsPDF — zero backend, zero API keys, zero runtime npm or bundler.

## Quick Start (3 Commands)

```bash
git clone <repo-url> gawah
cd gawah
docker compose up --build
```

Open **http://localhost:3000** in Google Chrome.

> **Important:** **Chrome + internet required for speech recognition** (`webkitSpeechRecognition` routes audio through Google's speech service in Chrome). Every step also includes a full tap/keyboard fallback that works completely offline.

## Running Parser & Hash-Chain Tests

Tests use Node's built-in test runner (`node --test`) and are not required to start the app:

```bash
node --test public/src/parse/parse.test.js public/src/chain/hash.test.js
```

## Hindi / Hinglish Test Sentences

Try speaking (or typing via tap fallback) these during **नया काम** (New Deal):

1. **ठेकेदार का नाम (Contractor Name):** `रमेश यादव ठेकेदार` or `Ramesh Sharma`
2. **ठेकेदार का फ़ोन (10-digit Phone):** `9876543210` or `नौ आठ सात छह पांच चार तीन दो एक शून्य` or `nau aath saat chhah paanch chaar teen do ek zero`
3. **काम की जगह (Work Site):** `नोएडा सेक्टर 62 मेट्रो साइट`
4. **रोज़ की मज़दूरी (Daily Rate):** `सात सौ`, `saat sau`, `साढ़े सात सौ`, `do hazaar`, `850 रुपये`, `१२००`
5. **मज़दूरों की संख्या (Number of Workers):** `तीन`, `paanch`, `4`, `एक`
6. **शुरू की तारीख (Start Date):** `आज`, `aaj`, `कल`, `kal`, `परसों`, `सोमवार`, `somwar`, `शुक्रवार`, `15/11/2026`
7. **पुष्टि (Confirmation — "सही है?"):** `हाँ`, `haan`, `सही है`, `theek hai`, `नहीं`, `nahi`, `गलत`
8. **हाज़िरी (Check-in):** Tap or say `आज आया`

## Demo & Tamper Verification Flow

1. Tap **डेमो मोड** (Demo Mode) to seed one worker, one deal, and 24 days of attendance with realistic gaps.
2. Open **केस फ़ाइल** (Case File) to inspect deal terms, attendance calendar, total days, amount owed (`days × rate`), and the SHA-256 hash chain table.
3. Tap **PDF डाउनलोड करें** to generate the client-side PDF with jsPDF.
4. Tap **जाँच करें** (Verify) to recompute every SHA-256 hash in the chain.
5. Open the discreet **डेव** toggle in the footer and tap **छेड़छाड़ करें (डेमो)** to tamper with one stored record directly in IndexedDB, then tap **जाँच करें** again to see the exact first broken entry flagged.

## Known Limits

- **Speech Recognition:** Requires Google Chrome (desktop or Android) and an active internet connection. Firefox and Safari do not support `webkitSpeechRecognition` for `hi-IN` reliably; the tap/type fallback works everywhere.
- **Speech Synthesis (`hi-IN`):** Voice quality depends on the Hindi TTS voices installed on the user's device/OS.
- **Local-Only Storage:** Records live in the browser's IndexedDB on that device. Clearing browser storage removes unsaved records — workers should periodically export the PDF case file.
- **Legal Disclaimer:** The SHA-256 hash chain proves only that the local record has not been altered since capture; it is not legal advice or a court certificate.
