/**
 * Bilingual Hindi ('hi') & English ('en') localization for Gawah.
 * Default language is Hindi ('hi'); choice persists in localStorage.
 */

export const LANG_STORAGE_KEY = 'gawah_lang';

function resolveStorage(storage) {
  if (storage) return storage;
  return typeof globalThis !== 'undefined' && globalThis.localStorage
    ? globalThis.localStorage
    : null;
}

export function loadSavedLang(storage) {
  try {
    const store = resolveStorage(storage);
    const saved = store ? store.getItem(LANG_STORAGE_KEY) : null;
    return saved === 'en' ? 'en' : 'hi';
  } catch {
    return 'hi';
  }
}

export function saveLang(lang, storage) {
  const normalized = lang === 'en' ? 'en' : 'hi';
  try {
    const store = resolveStorage(storage);
    if (store) {
      store.setItem(LANG_STORAGE_KEY, normalized);
    }
  } catch {
    // ignore storage errors (e.g. private browsing quota)
  }
  return normalized;
}

export const STRINGS = {
  hi: {
    pageTitle: 'गवाह (Gawah) — काम और मज़दूरी का पक्का सबूत',
    brand: 'गवाह',
    brandAria: 'गवाह होम',
    navAria: 'मुख्य नेविगेशन',
    navHome: 'होम',
    navCase: 'केस फ़ाइल',
    demoMode: 'डेमो मोड',
    demoModeFull: 'डेमो मोड (24 दिन)',
    offlineModeLabel: 'ऑफ़लाइन मोड',
    offlineModeDetail: 'सहेजी गई हाज़िरी और केस फ़ाइल उपलब्ध हैं',
    langGroupAria: 'भाषा चुनें',
    defaultWorkerName: 'मज़दूर (स्वयं)',
    demoWorkerName: 'सुरेश कुमार (राजमिस्त्री)',

    homeAria: 'मुख्य कार्य',
    homeHeading: 'काम और मज़दूरी का पक्का सबूत',
    soundOn: 'आवाज़ चालू',
    soundOff: 'आवाज़ बंद',

    checkinTitle: 'आज आया',
    checkinDoneCaption: (time) => `आज ${time} बजे दर्ज हो चुका है`,
    checkinReadyCaption: (dateStr) => `आज (${dateStr}) की हाज़िरी लगाएँ`,
    checkinNeedDealCaption: 'पहले नया काम जोड़ें, फिर रोज़ हाज़िरी लगाएँ',

    newDealTitle: 'नया काम',
    newDealCaption: 'बोलकर या टैप करके ठेकेदार व मज़दूरी दर्ज करें',
    newDealStartBtn: 'नया काम शुरू करें',

    voiceCheckinHint: 'आवाज़ से हाज़िरी: "आज आया" बोलें',
    voiceCheckinBtn: 'बोलकर हाज़िरी',
    voiceCheckinListening: 'सुन रहे हैं...',

    // CheckInView
    checkInViewAria: 'बोलकर आज की हाज़िरी',
    checkInViewTitle: 'आवाज़ से हाज़िरी (Check-in)',
    checkInViewPrompt: 'माइक दबाएँ और "आज आया" बोलें',
    checkInViewMicBtn: 'बोलकर हाज़िरी लगाएँ (माइक)',
    checkInViewRequestingPerm: 'माइक्रोफ़ोन अनुमति जाँच रहे हैं...',
    checkInViewRecording: 'आवाज़ रिकॉर्ड हो रही है... "आज आया" बोलें',
    checkInViewProcessing: 'आवाज़ प्रोसेस हो रही है...',
    checkInViewPermDeniedTitle: 'माइक्रोफ़ोन की अनुमति बंद है',
    checkInViewPermDeniedBody: 'ब्राउज़र सेटिंग में माइक्रोफ़ोन की अनुमति दें या नीचे टैप बटन से आज की हाज़िरी लगाएँ।',
    checkInViewTapDivider: 'या सीधे टैप करके हाज़िरी लगाएँ',
    checkInViewTapFallbackBtn: 'टैप करके "आज आया" दर्ज करें',
    checkInViewMockTag: 'ऑफ़लाइन / मॉक ऑडियो प्रोसेसिंग',
    checkInViewConfirmQuestion: 'क्या आज की हाज़िरी दर्ज करें?',

    mobileSummaryAria: 'सक्रिय काम का सार',
    daysWorkedShort: (n) => `${n} दिन काम`,
    perDayShort: (rateStr) => `${rateStr}/दिन`,
    openCaseFileBtn: 'केस फ़ाइल और कैलेंडर देखें',

    // Dialogue
    dialogueAria: 'नया काम दर्ज करें',
    stepCounter: (cur, total, label) => `सवाल ${cur} / ${total} · ${label}`,
    closeBtn: 'बंद करें',
    micSpeakBtn: 'बोलकर जवाब दें (माइक)',
    micListeningBtn: 'सुन रहे हैं... अब बोलें',
    interimPrefix: (txt) => `सुन रहे हैं: "${txt}"`,
    fallbackDivider: 'या टैप / टाइप करके जवाब दें',
    nextBtn: 'आगे',
    heardPrefix: 'सुना गया:',
    confirmQuestion: 'क्या यह सही है?',
    confirmYesBtn: 'हाँ, सही है',
    confirmNoBtn: 'नहीं, दोबारा',
    confirmVoiceBtn: '"हाँ" या "नहीं" बोलकर बताएं',
    confirmVoiceListening: 'सुन रहे हैं: "हाँ" या "नहीं" बोलें...',
    confirmUnclear: (txt) => `"${txt}" समझ नहीं आया। कृपया "हाँ" या "नहीं" बोलें या नीचे बटन दबाएँ।`,
    saveError: (msg) => `रिकॉर्ड सेव नहीं हो पाया: ${msg}`,
    parseHeardSuffix: (txt) => `(सुना गया: "${txt}")`,

    // Feedbacks
    dealSavedTitle: 'नया काम सुरक्षित दर्ज हो गया',
    dealSavedBody: (name, rateStr, seq) => `${name} · ${rateStr}/दिन · रिकॉर्ड #${seq} हैश चेन में जुड़ा।`,
    dealSavedSpeech: 'नया काम सुरक्षित दर्ज हो गया। अब आप रोज़ आज आया से हाज़िरी लगा सकते हैं।',

    needDealTitle: 'पहले नया काम जोड़ें',
    needDealBody: 'हाज़िरी लगाने के लिए पहले "नया काम" दबाकर ठेकेदार और मज़दूरी तय करें, या "डेमो मोड" आज़माएँ।',
    needDealSpeech: 'पहले नया काम जोड़ें, फिर आज आया दबाएँ।',

    dupCheckinTitle: 'आज की हाज़िरी पहले से दर्ज है',
    dupCheckinBody: (dateStr, time) => `आज (${dateStr}) को ${time} बजे आपकी हाज़िरी लग चुकी है। दिन में एक ही बार दर्ज होती है।`,
    dupCheckinSpeech: (time) => `आज की हाज़िरी ${time} बजे पहले से दर्ज है।`,

    checkinSavedTitle: 'आज की हाज़िरी दर्ज हो गई',
    checkinSavedBody: (dateStr, time, seq) => `तारीख: ${dateStr} · समय: ${time} · रिकॉर्ड #${seq}`,
    checkinSavedSpeech: 'आज की हाज़िरी पक्की दर्ज हो गई।',
    checkinErrTitle: 'हाज़िरी दर्ज नहीं हो पाई',

    voiceUnsupportedTitle: 'टैप करके हाज़िरी लगाएँ',
    voiceUnsupportedBody: 'इस ब्राउज़र में बोलकर पहचानना उपलब्ध नहीं है। ऊपर हरा "आज आया" बटन दबाएँ।',
    voiceHeardTitle: (txt) => `सुना गया: "${txt}"`,
    voiceCheckinRetryBody: 'हाज़िरी लगाने के लिए "आज आया" बोलें या ऊपर हरा बटन दबाएँ।',
    voiceNoAudioTitle: 'आवाज़ नहीं मिली',

    noRecordsVerifyTitle: 'जाँचने के लिए कोई रिकॉर्ड नहीं',
    noRecordsVerifyBody: 'पहले "नया काम" जोड़ें या "डेमो मोड" चलाएँ।',

    demoReadyTitle: 'डेमो डेटा तैयार है',
    demoReadyBody: (worker, days, count) => `${worker} · 1 काम · ${days} दिन की हाज़िरी (बीच में छुट्टी/गैप के साथ) · ${count} हैश-चेन रिकॉर्ड।`,
    demoErrTitle: 'डेमो डेटा नहीं बन पाया',

    noPdfTitle: 'कोई केस फ़ाइल उपलब्ध नहीं',
    noPdfBody: 'PDF बनाने के लिए पहले काम जोड़ें या "डेमो मोड" दबाएँ।',
    pdfDoneTitle: 'PDF केस फ़ाइल डाउनलोड हो गई',
    pdfDoneBody: (file, days, amtStr, pages) => `${file} · ${days} दिन · कुल बकाया ${amtStr} · ${pages} पेज।`,
    pdfErrTitle: 'PDF नहीं बन पाई',

    tamperNoDataTitle: 'छेड़छाड़ के लिए कोई रिकॉर्ड नहीं',
    tamperNoDataBody: 'पहले "डेमो मोड" दबाएँ ताकि रिकॉर्ड तैयार हों।',
    tamperDoneTitle: (seq) => `डेव मोड: रिकॉर्ड #${seq} में जानबूझकर छेड़छाड़ की गई`,
    tamperDoneBody: 'IndexedDB में रिकॉर्ड का समय/डेटा बदल दिया गया है (बिना हैश बदले)। अब "जाँच करें" दबाकर देखें कि ऐप इसे कैसे पकड़ता है।',

    clearedTitle: 'सभी लोकल रिकॉर्ड साफ़ हो गए',
    clearedBody: 'आप नया काम शुरू कर सकते हैं या डेमो मोड चला सकते हैं।',

    noticeDismissAria: 'सूचना बंद करें',
    noticeDismissBtn: 'बंद करें',
    noticeAutoDismissLabel: (sec) => `${sec} सेकंड में अगला कदम`,
    noticeNextStepDeal: 'अगला कदम: अब "आज आया" दबाकर आज की हाज़िरी लगाएँ',
    noticeNextStepDealBtn: 'आज की हाज़िरी लगाएँ',
    noticeNextStepCheckin: 'अगला कदम: केस फ़ाइल में हाज़िरी और हैश चेन देखें',
    noticeNextStepCheckinBtn: 'केस फ़ाइल देखें',
    noticeNextStepDemo: 'अगला कदम: केस फ़ाइल में "जाँच करें" या "PDF डाउनलोड करें" आज़माएँ',
    noticeNextStepPdf: 'अगला कदम: PDF सुरक्षित रखें या होम पर लौटें',

    // Case File
    caseFileTitle: 'केस फ़ाइल (Case File)',
    caseEmptyTitle: 'अभी कोई काम दर्ज नहीं है',
    caseEmptyBody: '"नया काम" दबाकर बोलकर ठेकेदार व मज़दूरी दर्ज करें, या तुरंत पूरा रिकॉर्ड और PDF देखने के लिए "डेमो मोड" चलाएँ।',

    kpiDaysLabel: 'कुल हाज़िरी',
    kpiDaysValue: (n) => `${n} दिन`,
    kpiRateLabel: 'रोज़ की दर',
    kpiOwedLabel: 'कुल बकाया (दिन × दर)',

    downloadPdfBtn: 'PDF डाउनलोड करें',
    buildingPdfBtn: 'PDF बन रही है...',
    verifyBtn: 'जाँच करें (Verify)',

    verifyOkTitle: (n) => `सत्यापित: सभी ${n} रिकॉर्ड सुरक्षित हैं`,
    verifyOkBody: 'हर रिकॉर्ड का SHA-256 हैश पिछले रिकॉर्ड से ठीक जुड़ा है।',
    verifyBrokenTitle: (seq) => `चेतावनी: रिकॉर्ड #${seq} में छेड़छाड़ मिली`,
    verifyBrokenReasonLink: 'पिछले रिकॉर्ड का हैश मेल नहीं खाता (Chain link broken)',
    verifyBrokenReasonHash: 'रिकॉर्ड के डेटा में बदलाव मिला (Hash mismatch)',

    termContractorName: 'ठेकेदार का नाम',
    termContractorPhone: 'ठेकेदार का फ़ोन',
    termSite: 'काम की जगह',
    termDailyRate: 'रोज़ की मज़दूरी',
    termWorkers: 'मज़दूरों की संख्या',
    termStartDate: 'शुरू की तारीख',
    workersUnit: (n) => `${n} मज़दूर`,
    ratePerDayDisplay: (amtStr) => `${amtStr} / दिन`,

    calendarHeading: 'काम के दिनों का कैलेंडर',
    legendWorked: (n) => `काम किया (${n})`,
    legendGap: 'छुट्टी / गैप',
    monthStats: (w, g) => `${w} हाज़िर · ${g} गैप`,
    dayWorkedTooltip: (iso, time) => `${iso} — हाज़िर (${time})`,
    dayGapTooltip: (iso) => `${iso} — छुट्टी / गैप`,

    hashTableHeading: (n) => `SHA-256 हैश चेन तालिका (${n} रिकॉर्ड)`,
    colSeq: '#',
    colType: 'प्रकार',
    colDateTime: 'तारीख / समय',
    colPrevHash: 'पिछला हैश',
    colHash: 'रिकॉर्ड हैश (SHA-256)',
    colStatus: 'स्थिति',
    typeDeal: 'काम की शर्त',
    typeCheckin: 'हाज़िरी',
    dealStartSuffix: '(शुरुआत)',
    statusPending: 'जाँच बाकी',
    statusOk: 'सही',
    statusBroken: 'टूटा / बदला',

    devOpenBtn: 'डेव',
    devCloseBtn: 'डेव बंद करें',
    devDrawerLabel: 'डेमो परीक्षण टूल:',
    devDrawerText: 'IndexedDB में एक रिकॉर्ड को बिना हैश बदले संशोधित करें ताकि "जाँच करें" छेड़छाड़ पकड़ सके।',
    devTamperBtn: 'छेड़छाड़ करें (डेमो)',
    devClearBtn: 'सभी डेटा साफ़ करें',

    // Speech errors
    speechUnsupported: 'इस ब्राउज़र में बोलकर लिखना उपलब्ध नहीं है। कृपया Chrome उपयोग करें या नीचे टाइप/टैप करें।',
    speechNotAllowed: 'माइक्रोफ़ोन की अनुमति नहीं मिली। नीचे लिखकर या टैप करके जवाब दें।',
    speechNetwork: 'बोलकर पहचानने के लिए Chrome और इंटरनेट ज़रूरी है। नीचे लिखकर जवाब दें।',
    speechNoSpeech: 'कोई आवाज़ सुनाई नहीं दी। दोबारा बोलें या नीचे लिखें।',
    speechGenericError: 'आवाज़ समझने में दिक्कत हुई। दोबारा बोलें या नीचे टाइप करें।',
    speechStartFailed: 'माइक्रोफ़ोन शुरू नहीं हो पाया। कृपया नीचे टाइप करें।',

    // PDF labels
    pdfHeaderTitle: 'गवाह — काम और मज़दूरी का केस फ़ाइल',
    pdfHeaderSub: (worker, dateStr) => `मज़दूर: ${worker}  ·  तैयार तारीख: ${dateStr}`,
    pdfVerifiedBadge: (n) => `रिकॉर्ड पक्का (${n}/${n})`,
    pdfBrokenBadge: (seq) => `छेड़छाड़ मिली (रिकॉर्ड #${seq})`,
    pdfDealTermsTitle: 'काम की शर्तें (Deal Terms)',
    pdfAmountBoxTitle: 'कुल हिसाब (Amount Owed)',
    pdfTotalAttendance: (n) => `कुल हाज़िरी: ${n} दिन`,
    pdfRateFormula: (rateStr, n) => `दर: ${rateStr} × ${n} दिन`,
    pdfWorkersLine: (n) => `कुल मज़दूर: ${n} (प्रति व्यक्ति दर लागू)`,
    pdfChainOkLine: 'SHA-256 हैश चेन जाँच: सुरक्षित',
    pdfChainBrokenLine: (seq) => `चेतावनी: रिकॉर्ड #${seq} में बदलाव`,
    pdfCalendarTitle: 'काम के दिनों का कैलेंडर (Attendance Calendar)',
    pdfLegendWorked: 'काम किया (हाज़िर)',
    pdfLegendGap: 'छुट्टी / गैप',
    pdfMonthStats: (w, g) => `${w} दिन काम · ${g} गैप`,
  },

  en: {
    pageTitle: 'Gawah (गवाह) — Proof of Work & Wage Ledger',
    brand: 'Gawah',
    brandAria: 'Gawah Home',
    navAria: 'Main navigation',
    navHome: 'Home',
    navCase: 'Case File',
    demoMode: 'Demo Mode',
    demoModeFull: 'Demo Mode (24 days)',
    offlineModeLabel: 'Offline Mode',
    offlineModeDetail: 'Cached attendance records available',
    langGroupAria: 'Select language',
    defaultWorkerName: 'Worker (Self)',
    demoWorkerName: 'Suresh Kumar (Mason)',

    homeAria: 'Primary actions',
    homeHeading: 'Tamper-evident proof of work and wages',
    soundOn: 'Voice On',
    soundOff: 'Voice Off',

    checkinTitle: 'Arrived Today',
    checkinDoneCaption: (time) => `Checked in today at ${time}`,
    checkinReadyCaption: (dateStr) => `Log today’s attendance (${dateStr})`,
    checkinNeedDealCaption: 'Add a deal first, then check in daily',

    newDealTitle: 'New Deal',
    newDealCaption: 'Speak or tap to record contractor & daily rate',
    newDealStartBtn: 'Start New Deal',

    voiceCheckinHint: 'Voice check-in: say "Aaj aaya" or "Arrived today"',
    voiceCheckinBtn: 'Voice Check-in',
    voiceCheckinListening: 'Listening...',

    // CheckInView
    checkInViewAria: 'Voice daily check-in',
    checkInViewTitle: 'Voice Check-in',
    checkInViewPrompt: 'Tap the mic and say "Arrived today" or "Aaj aaya"',
    checkInViewMicBtn: 'Start Voice Check-in (Mic)',
    checkInViewRequestingPerm: 'Requesting microphone permission...',
    checkInViewRecording: 'Recording audio... say "Arrived today"',
    checkInViewProcessing: 'Processing audio...',
    checkInViewPermDeniedTitle: 'Microphone permission denied',
    checkInViewPermDeniedBody: 'Allow microphone access in Chrome settings, or use the tap check-in button below.',
    checkInViewTapDivider: 'or check in directly by tap',
    checkInViewTapFallbackBtn: 'Tap to Log "Arrived Today"',
    checkInViewMockTag: 'simulated audio processing',
    checkInViewConfirmQuestion: 'Confirm today’s attendance entry?',

    mobileSummaryAria: 'Active deal summary',
    daysWorkedShort: (n) => `${n} days worked`,
    perDayShort: (rateStr) => `${rateStr}/day`,
    openCaseFileBtn: 'View Case File & Calendar',

    // Dialogue
    dialogueAria: 'Record a new deal',
    stepCounter: (cur, total, label) => `Question ${cur} / ${total} · ${label}`,
    closeBtn: 'Close',
    micSpeakBtn: 'Speak Answer (Mic)',
    micListeningBtn: 'Listening... speak now',
    interimPrefix: (txt) => `Hearing: "${txt}"`,
    fallbackDivider: 'or tap / type your answer',
    nextBtn: 'Next',
    heardPrefix: 'Heard:',
    confirmQuestion: 'Is this correct?',
    confirmYesBtn: 'Yes, correct',
    confirmNoBtn: 'No, repeat',
    confirmVoiceBtn: 'Say "Yes" or "No"',
    confirmVoiceListening: 'Listening: say "Yes" or "No"...',
    confirmUnclear: (txt) => `Could not understand "${txt}". Say "Yes" / "No" or tap a button below.`,
    saveError: (msg) => `Could not save record: ${msg}`,
    parseHeardSuffix: (txt) => `(Heard: "${txt}")`,

    // Feedbacks
    dealSavedTitle: 'New deal recorded securely',
    dealSavedBody: (name, rateStr, seq) => `${name} · ${rateStr}/day · Added to hash chain as entry #${seq}.`,
    dealSavedSpeech: 'New deal saved securely. You can now log daily attendance.',

    needDealTitle: 'Add a deal first',
    needDealBody: 'Tap "New Deal" to record contractor terms before checking in, or try "Demo Mode".',
    needDealSpeech: 'Please add a new deal first, then tap Arrived Today.',

    dupCheckinTitle: 'Already checked in today',
    dupCheckinBody: (dateStr, time) => `Attendance for ${dateStr} was already logged at ${time}. Only one entry per day is allowed.`,
    dupCheckinSpeech: (time) => `You already checked in today at ${time}.`,

    checkinSavedTitle: 'Today’s check-in recorded',
    checkinSavedBody: (dateStr, time, seq) => `Date: ${dateStr} · Time: ${time} · Entry #${seq}`,
    checkinSavedSpeech: 'Today’s check-in has been recorded.',
    checkinErrTitle: 'Could not record check-in',

    voiceUnsupportedTitle: 'Tap to check in',
    voiceUnsupportedBody: 'Speech recognition is not supported in this browser. Tap the green "Arrived Today" button above.',
    voiceHeardTitle: (txt) => `Heard: "${txt}"`,
    voiceCheckinRetryBody: 'Say "Arrived today" or "Aaj aaya", or tap the green button above.',
    voiceNoAudioTitle: 'No speech detected',

    noRecordsVerifyTitle: 'No records to verify',
    noRecordsVerifyBody: 'Add a "New Deal" or launch "Demo Mode" first.',

    demoReadyTitle: 'Demo data seeded',
    demoReadyBody: (worker, days, count) => `${worker} · 1 deal · ${days} days worked (with realistic gaps) · ${count} chained entries.`,
    demoErrTitle: 'Could not create demo data',

    noPdfTitle: 'No case file available',
    noPdfBody: 'Record a deal or tap "Demo Mode" first to generate the PDF.',
    pdfDoneTitle: 'Case File PDF downloaded',
    pdfDoneBody: (file, days, amtStr, pages) => `${file} · ${days} days · Owed ${amtStr} · ${pages} pages.`,
    pdfErrTitle: 'Could not generate PDF',

    tamperNoDataTitle: 'No records to tamper',
    tamperNoDataBody: 'Run "Demo Mode" first so records exist in IndexedDB.',
    tamperDoneTitle: (seq) => `Dev Mode: Entry #${seq} tampered in IndexedDB`,
    tamperDoneBody: 'Modified stored data without updating its SHA-256 hash. Click "Verify" now to detect the broken entry.',

    clearedTitle: 'All local records cleared',
    clearedBody: 'You can start a new deal or launch Demo Mode.',

    noticeDismissAria: 'Dismiss notice',
    noticeDismissBtn: 'Dismiss',
    noticeAutoDismissLabel: (sec) => `Next step in ${sec}s`,
    noticeNextStepDeal: 'Next step: tap "Arrived Today" to log today’s attendance',
    noticeNextStepDealBtn: 'Go to Check-in',
    noticeNextStepCheckin: 'Next step: review attendance & hash chain in Case File',
    noticeNextStepCheckinBtn: 'Open Case File',
    noticeNextStepDemo: 'Next step: try "Verify Chain" or "Download PDF" in Case File',
    noticeNextStepPdf: 'Next step: keep your PDF safe or return to Home',

    // Case File
    caseFileTitle: 'Case File',
    caseEmptyTitle: 'No deal recorded yet',
    caseEmptyBody: 'Tap "New Deal" to record contractor terms by voice or tap, or launch "Demo Mode" to preview a 24-day record and PDF.',

    kpiDaysLabel: 'Days Worked',
    kpiDaysValue: (n) => `${n} days`,
    kpiRateLabel: 'Daily Rate',
    kpiOwedLabel: 'Amount Owed (Days × Rate)',

    downloadPdfBtn: 'Download PDF',
    buildingPdfBtn: 'Building PDF...',
    verifyBtn: 'Verify Chain',

    verifyOkTitle: (n) => `Verified: all ${n} entries are intact`,
    verifyOkBody: 'Every SHA-256 entry hash matches its payload and links cleanly to the previous entry.',
    verifyBrokenTitle: (seq) => `Tampering detected: Entry #${seq} failed verification`,
    verifyBrokenReasonLink: 'Previous hash does not match prior entry (Chain link broken)',
    verifyBrokenReasonHash: 'Stored record data was altered after capture (Hash mismatch)',

    termContractorName: 'Contractor Name',
    termContractorPhone: 'Contractor Phone',
    termSite: 'Work Site',
    termDailyRate: 'Daily Rate',
    termWorkers: 'Number of Workers',
    termStartDate: 'Start Date',
    workersUnit: (n) => `${n} ${Number(n) === 1 ? 'worker' : 'workers'}`,
    ratePerDayDisplay: (amtStr) => `${amtStr} / day`,

    calendarHeading: 'Attendance Calendar',
    legendWorked: (n) => `Worked (${n})`,
    legendGap: 'Off / Gap',
    monthStats: (w, g) => `${w} worked · ${g} gaps`,
    dayWorkedTooltip: (iso, time) => `${iso} — Worked (${time})`,
    dayGapTooltip: (iso) => `${iso} — Off / Gap`,

    hashTableHeading: (n) => `SHA-256 Hash Chain Table (${n} entries)`,
    colSeq: '#',
    colType: 'Type',
    colDateTime: 'Date / Time',
    colPrevHash: 'Prev Hash',
    colHash: 'Entry Hash (SHA-256)',
    colStatus: 'Status',
    typeDeal: 'Deal Terms',
    typeCheckin: 'Check-in',
    dealStartSuffix: '(Start)',
    statusPending: 'Unchecked',
    statusOk: 'Verified',
    statusBroken: 'Broken',

    devOpenBtn: 'Dev',
    devCloseBtn: 'Close Dev',
    devDrawerLabel: 'Demo test tool:',
    devDrawerText: 'Tamper one entry directly in IndexedDB without updating hashes so "Verify Chain" catches the break.',
    devTamperBtn: 'Tamper 1 Entry (Demo)',
    devClearBtn: 'Clear All Data',

    // Speech errors
    speechUnsupported: 'Speech recognition is unavailable in this browser. Use Chrome or type/tap below.',
    speechNotAllowed: 'Microphone permission denied. Type or tap your answer below.',
    speechNetwork: 'Chrome and an internet connection are required for speech recognition. Type below instead.',
    speechNoSpeech: 'No speech detected. Speak again or type below.',
    speechGenericError: 'Could not recognize speech. Speak again or type below.',
    speechStartFailed: 'Could not start microphone. Please type below.',

    // PDF labels
    pdfHeaderTitle: 'Gawah — Proof-of-Work & Wage Case File',
    pdfHeaderSub: (worker, dateStr) => `Worker: ${worker}  ·  Generated: ${dateStr}`,
    pdfVerifiedBadge: (n) => `CHAIN VERIFIED (${n}/${n})`,
    pdfBrokenBadge: (seq) => `TAMPER DETECTED (ENTRY #${seq})`,
    pdfDealTermsTitle: 'Deal Terms',
    pdfAmountBoxTitle: 'Amount Owed',
    pdfTotalAttendance: (n) => `Total days worked: ${n} days`,
    pdfRateFormula: (rateStr, n) => `Calculation: ${rateStr} × ${n} days`,
    pdfWorkersLine: (n) => `Crew size: ${n} workers (per-worker rate)`,
    pdfChainOkLine: 'SHA-256 Hash Chain: Intact & Verified',
    pdfChainBrokenLine: (seq) => `ALERT: Entry #${seq} hash mismatch`,
    pdfCalendarTitle: 'Attendance Calendar',
    pdfLegendWorked: 'Worked',
    pdfLegendGap: 'Off / Gap',
    pdfMonthStats: (w, g) => `${w} worked · ${g} gaps`,
  },
};

export function t(lang) {
  return STRINGS[lang === 'en' ? 'en' : 'hi'];
}
