/**
 * Pure 10-digit Indian phone number parser.
 * Accepts digits, Devanagari numerals, formatted phone numbers (+91 / 0 prefix),
 * and spoken Hindi/Hinglish digit sequences.
 */

import { normalizeDigits } from './number.js';

const SPOKEN_DIGIT = new Map([
  ['0', '0'], ['zero', '0'], ['oh', '0'], ['o', '0'], ['shunya', '0'], ['sunya', '0'],
  ['शून्य', '0'], ['जीरो', '0'], ['ज़ीरो', '0'], ['सिफर', '0'],
  ['1', '1'], ['one', '1'], ['ek', '1'], ['aik', '1'], ['एक', '1'],
  ['2', '2'], ['two', '2'], ['do', '2'], ['दो', '2'],
  ['3', '3'], ['three', '3'], ['teen', '3'], ['tin', '3'], ['तीन', '3'],
  ['4', '4'], ['four', '4'], ['chaar', '4'], ['char', '4'], ['चार', '4'],
  ['5', '5'], ['five', '5'], ['paanch', '5'], ['panch', '5'], ['paach', '5'], ['पांच', '5'], ['पाँच', '5'],
  ['6', '6'], ['six', '6'], ['chhah', '6'], ['chhe', '6'], ['che', '6'], ['cheh', '6'], ['छह', '6'], ['छः', '6'], ['छे', '6'], ['छ', '6'],
  ['7', '7'], ['seven', '7'], ['saat', '7'], ['sat', '7'], ['सात', '7'],
  ['8', '8'], ['eight', '8'], ['aath', '8'], ['ath', '8'], ['आठ', '8'],
  ['9', '9'], ['nine', '9'], ['nau', '9'], ['no', '9'], ['nao', '9'], ['नौ', '9'],
]);

const DOUBLE_WORDS = new Set(['double', 'डबल', 'dabal']);
const TRIPLE_WORDS = new Set(['triple', 'ट्रिपल', 'tripal']);

/**
 * Extract and validate a 10-digit Indian phone number.
 * Returns the 10-digit string (e.g. "9876543210") or null if invalid.
 */
export function parsePhone(input) {
  const raw = normalizeDigits(String(input ?? '')).trim();
  if (!raw) return null;

  // Tokenize to support mixed digits and spoken words ("98 सात 65 ... double 4")
  const tokens = raw
    .toLowerCase()
    .replace(/[+\-().।,]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  let digits = '';
  let repeatNext = 1;

  for (const tok of tokens) {
    if (DOUBLE_WORDS.has(tok)) {
      repeatNext = 2;
      continue;
    }
    if (TRIPLE_WORDS.has(tok)) {
      repeatNext = 3;
      continue;
    }

    if (/^\d+$/.test(tok)) {
      if (repeatNext > 1 && tok.length === 1) {
        digits += tok.repeat(repeatNext);
      } else {
        digits += tok;
      }
      repeatNext = 1;
      continue;
    }

    if (SPOKEN_DIGIT.has(tok)) {
      digits += SPOKEN_DIGIT.get(tok).repeat(repeatNext);
      repeatNext = 1;
      continue;
    }

    repeatNext = 1;
  }

  // Strip country code 91 or leading 0 if 11-12 digits
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }

  if (digits.length !== 10) return null;
  if (!/^[0-9]{10}$/.test(digits)) return null;
  return digits;
}
