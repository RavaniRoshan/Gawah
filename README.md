# गवाह (Gawah) — Voice-First Proof-of-Work Ledger

Static, offline-capable Hindi & English proof-of-work web app for daily-wage workers in India. Built with vanilla JS ES modules in `public/`, IndexedDB, Web Crypto SHA-256 hash chaining, locally bundled Noto Sans Devanagari, and vendored jsPDF — zero backend, zero API keys, and zero runtime npm or bundler in the shipped app.

## Quick Start (3 Commands)

```bash
git clone https://github.com/RavaniRoshan/Gawah gawah
cd gawah
docker compose up --build
```

Open **http://localhost:3000** in Google Chrome.

> **Important:** **Chrome + internet required for speech recognition** (`webkitSpeechRecognition` routes audio through Google's speech service in Chrome). Every step also includes a full tap/keyboard fallback that works completely offline.

## What I wrote

Line counts measured with `wc -l` across authored files (excluding vendored `public/vendor/jspdf.umd.min.js` and `public/vendor/fonts/*.woff2`):

| File | Lines (`wc -l`) | Purpose |
| --- | ---: | --- |
| `public/src/styles.css` | 1,441 | Mobile-first responsive stylesheet, locally bundled Noto Sans Devanagari `@font-face` rules, `.mic-btn` & stacked ledger cards |
| `public/src/app.js` | 1,244 | Main SPA controller, guided deal dialogue loop, CheckInView wiring, IndexedDB refresh, Case File & tamper demo UI |
| `public/src/i18n.js` | 438 | Bilingual Hindi (`hi`) & English (`en`) copy dictionary + `localStorage` persistence (`gawah_lang`) |
| `public/src/pdf/caseFile.js` | 383 | Client-side PDF case file generator (Canvas-rendered Devanagari/Latin pages + vendored jsPDF + legal footer) |
| `public/src/db/store.js` | 338 | IndexedDB persistence, deal/check-in writes, 24-day demo seeder with gaps, and dev tamper trigger |
| `public/src/parse/number.js` | 259 | Pure parser for digits, Devanagari numerals, and Hindi/Hinglish number words (`सात सौ`, `saat sau`, `do hazaar`, `साढ़े सात सौ`) |
| `public/src/ui/checkInView.js` | 245 | `CheckInView` component with `.mic-btn`, microphone permission handling (`Permissions API` / `getUserMedia`), mock/live audio processing, and confirm step |
| `public/src/voice/speech.js` | 178 | `webkitSpeechRecognition` + `speechSynthesis` (`hi-IN` / `en-IN`) wrapper with clean cancellation |
| `public/src/parse/date.js` | 165 | Pure parser for relative dates (`आज`/`aaj`, `कल`/`kal`, `परसों`), Hindi/Roman weekdays, and DD/MM/YYYY |
| `public/src/dialogue.js` | 151 | 6-slot guided deal state machine (contractor name, phone, site, daily rate, worker count, start date) |
| `public/src/chain/hash.js` | 131 | Canonical JSON serializer, Web Crypto SHA-256 hash chaining, and chain verifier reporting the first broken entry |
| `public/src/ui/calendar.js` | 122 | Month calendar grid builder and Hindi/English date & INR currency formatters |
| `public/src/parse/phone.js` | 83 | 10-digit Indian phone number parser (digits + spoken Hindi/English digit words) |
| `public/src/parse/yesno.js` | 42 | Spoken confirmation parser (`हाँ`/`haan`/`सही` vs `नहीं`/`nahi`/`गलत`) |
| `public/src/parse/index.js` | 5 | Parser barrel export |
| `public/index.html` | 25 | Static SPA entry point (zero external CDN links) |
| `public/src/parse/parse.test.js` | 109 | `node:test` unit tests for number, phone, date, and yes/no parsers |
| `public/src/chain/hash.test.js` | 106 | `node:test` unit tests for SHA-256 hash chain creation and tamper detection |
| `public/src/ui/checkInView.test.js` | 96 | `node:test` unit tests for `CheckInView` audio permissions, mock processing, and confirm UI |
| `public/src/i18n.test.js` | 42 | `node:test` unit tests for `localStorage` language persistence |
| `serve-public.mjs` & `scripts/build.mjs` | 117 | Zero-dependency Node static dev server and syntax/asset verification script |
| `Dockerfile` & `docker-compose.yml` | 8 | `nginx:1.27-alpine` static container definition |
| **Total authored code** | **5,728** | **Pure Vanilla JS, CSS, HTML, tests & container config** |

## Runtime vs. Local Helper Files

- **Docker / Production Runtime (`Dockerfile`):** Copies **only `public/`** into `nginx:1.27-alpine`. There is **no `node_modules`, no bundler, and no npm** in the running container or browser bundle.
- **Local Dev & Test Helpers (`package.json`, `serve-public.mjs`, `scripts/build.mjs`, `metadata.json`):** `package.json` has **zero dependencies** (`dependencies` and `devDependencies` are empty) and exists solely to run Node's built-in test runner (`npm test`), static syntax/asset checks (`npm run build`), and local preview (`npm run dev` via `serve-public.mjs`). Unused starter template files (`vite.config.ts`, `tsconfig.json`, `bun.lock`, root React `src/`) have been removed. `metadata.json` is retained only for AI Studio preview metadata and is ignored by Docker.

## Running Unit Tests

Tests use Node's built-in test runner (`node --test`) and are not required to start the app:

```bash
node --test public/src/parse/parse.test.js public/src/chain/hash.test.js public/src/i18n.test.js public/src/ui/checkInView.test.js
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
8. **हाज़िरी (Check-in):** Tap **आज आया** directly, or open **बोलकर हाज़िरी** (`CheckInView`), tap the microphone button (`.mic-btn`), and confirm the captured date and time.

## Demo & Tamper Verification Flow

1. Tap **डेमो मोड** (Demo Mode) to seed one worker, one deal, and 24 days of attendance with realistic gaps.
2. Switch between **हिंदी** and **English** at any time in the header — the chosen language persists across reloads in `localStorage`.
3. Open **केस फ़ाइल** (Case File) to inspect deal terms, attendance calendar, total days, amount owed (`days × rate`), and the SHA-256 hash chain table.
4. Tap **PDF डाउनलोड करें** to generate the client-side PDF with vendored jsPDF.
5. Tap **जाँच करें** (Verify) to recompute every SHA-256 hash in the chain.
6. Open the discreet **डेव** toggle in the footer and tap **छेड़छाड़ करें (डेमो)** to tamper with one stored record directly in IndexedDB, then tap **जाँच करें** again to see the exact first broken entry flagged.

## Known Limits

- **Speech Recognition:** Requires Google Chrome (desktop or Android) and an active internet connection. Firefox and Safari do not support `webkitSpeechRecognition` for `hi-IN` reliably; the tap/type fallback and `CheckInView` mock audio confirmation step work everywhere.
- **Speech Synthesis (`hi-IN` / `en-IN`):** Voice quality depends on the Hindi/English TTS voices installed on the user's device/OS.
- **Local-Only Storage:** Records live in the browser's IndexedDB on that device. Clearing browser storage removes unsaved records — workers should periodically export the PDF case file.
- **Legal Disclaimer:** The SHA-256 hash chain proves only that the local record has not been altered since capture; it is not legal advice or a court certificate.
