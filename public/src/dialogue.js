/**
 * Guided 6-step Hindi Deal Dialogue state machine.
 * Questions: contractor name, contractor phone, site, daily rate, number of workers, start date.
 * After each answer: shows heard text, parses via /src/parse, reads back, asks "सही है?",
 * and accepts haan/nahi/सही/गलत by voice OR big Yes/No buttons.
 */

import { parseDate, parseNumber, parsePhone, parseText, parseYesNo } from './parse/index.js';
import { formatHindiDate, formatRupees } from './ui/calendar.js';

export function getDealSteps(lang = 'hi') {
  const isEn = lang === 'en';
  return [
    {
      key: 'contractorName',
      label: isEn ? 'Contractor Name' : 'ठेकेदार का नाम',
      question: isEn ? 'What is the contractor’s name?' : 'ठेकेदार का नाम क्या है?',
      hint: isEn ? 'Example: Ramesh Yadav Contractor' : 'जैसे: रमेश यादव ठेकेदार',
      inputType: 'text',
      placeholder: isEn ? 'Type or speak contractor name' : 'ठेकेदार का नाम लिखें या बोलें',
      chips: [],
      parse: (raw) => parseText(raw),
      formatDisplay: (val) => val,
      readBack: (val) =>
        isEn ? `Contractor name ${val}. Is this correct?` : `ठेकेदार का नाम ${val}। सही है?`,
      errorMsg: isEn
        ? 'Please speak or enter the contractor’s name clearly.'
        : 'कृपया ठेकेदार का नाम स्पष्ट बोलें या लिखें।',
    },
    {
      key: 'contractorPhone',
      label: isEn ? 'Contractor Phone' : 'ठेकेदार का फ़ोन',
      question: isEn
        ? 'What is the contractor’s 10-digit phone number?'
        : 'ठेकेदार का 10 अंकों का फ़ोन नंबर क्या है?',
      hint: isEn ? 'Example: 9876543210 or spoken digits' : 'जैसे: 9876543210 या "नौ आठ सात..."',
      inputType: 'tel',
      placeholder: isEn ? '10-digit mobile number' : '10 अंकों का मोबाइल नंबर',
      chips: [],
      parse: (raw) => parsePhone(raw),
      formatDisplay: (val) => `${val.slice(0, 5)} ${val.slice(5)}`,
      readBack: (val) =>
        isEn
          ? `Phone number ${val.split('').join(' ')}. Is this correct?`
          : `फ़ोन नंबर ${val.split('').join(' ')}। सही है?`,
      errorMsg: isEn
        ? 'Could not parse a 10-digit phone number. Please speak or type 10 digits.'
        : 'पूरे 10 अंकों का फ़ोन नंबर समझ नहीं आया। दोबारा बोलें या लिखें।',
    },
    {
      key: 'site',
      label: isEn ? 'Work Site' : 'काम की जगह',
      question: isEn ? 'Where is the work site located?' : 'काम किस जगह या साइट पर है?',
      hint: isEn ? 'Example: Noida Sector 62 Metro Site' : 'जैसे: नोएडा सेक्टर 62 मेट्रो साइट',
      inputType: 'text',
      placeholder: isEn ? 'Site name or location' : 'साइट का नाम या पता',
      chips: [],
      parse: (raw) => parseText(raw),
      formatDisplay: (val) => val,
      readBack: (val) =>
        isEn ? `Work site ${val}. Is this correct?` : `काम की जगह ${val}। सही है?`,
      errorMsg: isEn
        ? 'Please speak or enter the work site clearly.'
        : 'कृपया काम की जगह का नाम स्पष्ट बोलें या लिखें।',
    },
    {
      key: 'dailyRate',
      label: isEn ? 'Daily Rate' : 'रोज़ की मज़दूरी',
      question: isEn
        ? 'What is the agreed daily wage in rupees?'
        : 'रोज़ की मज़दूरी कितने रुपये तय हुई है?',
      hint: isEn
        ? 'Example: "seven hundred", "saat sau", "750", "two thousand"'
        : 'जैसे: "सात सौ", "saat sau", "750", "दो हज़ार"',
      inputType: 'text',
      placeholder: isEn ? 'e.g., 700 or seven hundred' : 'जैसे: सात सौ या 700',
      chips: ['₹500', '₹600', '₹700', '₹800', '₹1000'],
      parse: (raw) => {
        const n = parseNumber(raw);
        return n !== null && n > 0 && n <= 100000 ? Math.round(n) : null;
      },
      formatDisplay: (val) => (isEn ? `${formatRupees(val)} / day` : `${formatRupees(val)} / दिन`),
      readBack: (val) =>
        isEn
          ? `Daily rate ${val} rupees. Is this correct?`
          : `रोज़ की मज़दूरी ${val} रुपये। सही है?`,
      errorMsg: isEn
        ? 'Could not understand the daily wage amount. Speak or type rupees (e.g. 700).'
        : 'मज़दूरी की रकम समझ नहीं आई। कृपया रुपये बोलें या लिखें (जैसे: सात सौ)।',
    },
    {
      key: 'workerCount',
      label: isEn ? 'Number of Workers' : 'मज़दूरों की संख्या',
      question: isEn ? 'How many workers in total?' : 'कुल कितने मज़दूर काम करेंगे?',
      hint: isEn ? 'Example: "one", "three", "paanch", "4"' : 'जैसे: "एक", "तीन", "paanch", "4"',
      inputType: 'text',
      placeholder: isEn ? 'e.g., 3 or three' : 'जैसे: तीन या 3',
      chips: ['1', '2', '3', '5', '10'],
      parse: (raw) => {
        const n = parseNumber(raw);
        return n !== null && n >= 1 && n <= 500 ? Math.round(n) : null;
      },
      formatDisplay: (val) =>
        isEn ? `${val} ${val === 1 ? 'worker' : 'workers'}` : `${val} मज़दूर`,
      readBack: (val) =>
        isEn ? `${val} workers. Is this correct?` : `कुल ${val} मज़दूर। सही है?`,
      errorMsg: isEn
        ? 'Could not understand the worker count. Speak or enter 1 or more.'
        : 'मज़दूरों की संख्या समझ नहीं आई। कृपया 1 या अधिक संख्या बोलें या लिखें।',
    },
    {
      key: 'startDate',
      label: isEn ? 'Start Date' : 'शुरू की तारीख',
      question: isEn ? 'When does the work start?' : 'काम किस तारीख से शुरू है?',
      hint: isEn
        ? 'Example: "today", "tomorrow", "Monday", "aaj", or 15/11/2026'
        : 'जैसे: "आज", "कल", "परसों", "सोमवार", या 15/11/2026',
      inputType: 'text',
      placeholder: isEn ? 'Today, tomorrow, Monday, or DD/MM/YYYY' : 'आज, कल, सोमवार, या DD/MM/YYYY',
      chips: isEn ? ['Today', 'Tomorrow', 'Day after tomorrow', 'Monday'] : ['आज', 'कल', 'परसों', 'सोमवार'],
      parse: (raw) => parseDate(raw, new Date()),
      formatDisplay: (val) => `${formatHindiDate(val, lang)} (${val})`,
      readBack: (val) =>
        isEn
          ? `Start date ${formatHindiDate(val, 'en')}. Is this correct?`
          : `शुरू की तारीख ${formatHindiDate(val, 'hi')}। सही है?`,
      errorMsg: isEn
        ? 'Could not understand the date. Say "today", "tomorrow", a weekday, or DD/MM/YYYY.'
        : 'तारीख समझ नहीं आई। "आज", "कल", दिन का नाम या तारीख (DD/MM/YYYY) बोलें या लिखें।',
    },
  ];
}

export const DEAL_STEPS = getDealSteps('hi');

export function createInitialDialogueState() {
  return {
    active: false,
    stepIndex: 0,
    phase: 'ask', // 'ask' | 'listening' | 'confirm' | 'confirm_listening' | 'saving'
    slots: {},
    heardText: '',
    parsedValue: null,
    error: null,
    interimText: '',
  };
}

export function interpretConfirmationTranscript(transcript) {
  return parseYesNo(transcript);
}
