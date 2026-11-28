/**
 * Pure Hindi / Hinglish / ISO / numeric date parser.
 * Supports: aaj/आज, kal/कल, parso/परसों, beeta kal/बीता कल,
 * weekdays in Hindi and Roman (somwar..raviwar), and explicit numeric dates.
 * Returns an ISO local date string "YYYY-MM-DD" or null.
 */

import { normalizeDigits } from './number.js';

const WEEKDAYS = new Map([
  // Sunday = 0
  ['raviwar', 0], ['ravivar', 0], ['itwaar', 0], ['itwar', 0], ['sunday', 0],
  ['रविवार', 0], ['इतवार', 0], ['एतवार', 0],
  // Monday = 1
  ['somwar', 1], ['somvar', 1], ['monday', 1], ['सोमवार', 1],
  // Tuesday = 2
  ['mangalwar', 2], ['mangalvar', 2], ['mangal', 2], ['tuesday', 2], ['मंगलवार', 2], ['मंगल', 2],
  // Wednesday = 3
  ['budhwar', 3], ['budhvar', 3], ['budh', 3], ['wednesday', 3], ['बुधवार', 3], ['बुध', 3],
  // Thursday = 4
  ['guruwar', 4], ['guruvar', 4], ['veerwar', 4], ['virwar', 4], ['brihaspatiwar', 4],
  ['thursday', 4], ['गुरुवार', 4], ['गुरूवार', 4], ['वीरवार', 4], ['बृहस्पतिवार', 4],
  // Friday = 5
  ['shukrawar', 5], ['shukravar', 5], ['shukarwar', 5], ['friday', 5], ['शुक्रवार', 5],
  // Saturday = 6
  ['shaniwar', 6], ['shanivar', 6], ['saturday', 6], ['शनिवार', 6],
]);

const MONTHS = new Map([
  ['jan', 1], ['january', 1], ['जनवरी', 1],
  ['feb', 2], ['february', 2], ['फरवरी', 2], ['फ़रवरी', 2],
  ['mar', 3], ['march', 3], ['मार्च', 3],
  ['apr', 4], ['april', 4], ['अप्रैल', 4],
  ['may', 5], ['मई', 5],
  ['jun', 6], ['june', 6], ['जून', 6],
  ['jul', 7], ['july', 7], ['जुलाई', 7],
  ['aug', 8], ['august', 8], ['अगस्त', 8],
  ['sep', 9], ['sept', 9], ['september', 9], ['सितंबर', 9], ['सितम्बर', 9],
  ['oct', 10], ['october', 10], ['अक्टूबर', 10], ['अक्तूबर', 10],
  ['nov', 11], ['november', 11], ['नवंबर', 11], ['नवम्बर', 11],
  ['dec', 12], ['december', 12], ['दिसंबर', 12], ['दिसम्बर', 12],
]);

export function formatIsoDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDays(base, delta) {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  d.setDate(d.getDate() + delta);
  return d;
}

function isValidYMD(y, m, d) {
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

/**
 * Parse a Hindi/Hinglish/numeric date relative to `now` (defaults to current date).
 * For ambiguous "kal" (कल), defaults to tomorrow (+1 day) since start dates
 * in a new deal are forward-looking unless "beeta/pichla/yesterday" is stated.
 * For weekdays, resolves to the upcoming occurrence (or today if same weekday).
 */
export function parseDate(input, now = new Date()) {
  const raw = normalizeDigits(String(input ?? '')).trim();
  if (!raw) return null;

  const base = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const lower = raw.toLowerCase().replace(/[।,!?]/g, ' ').replace(/\s+/g, ' ').trim();

  // ISO format: YYYY-MM-DD
  const isoMatch = lower.match(/\b(\d{4})[-/](\d{1,2})[-/](\d{1,2})\b/);
  if (isoMatch) {
    const [, yStr, mStr, dStr] = isoMatch;
    const y = Number(yStr);
    const m = Number(mStr);
    const d = Number(dStr);
    if (isValidYMD(y, m, d)) {
      return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
    return null;
  }

  // Indian numeric format: DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = lower.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})\b/);
  if (dmyMatch) {
    const [, dStr, mStr, yStr] = dmyMatch;
    let y = Number(yStr);
    if (y < 100) y += 2000;
    const m = Number(mStr);
    const d = Number(dStr);
    if (isValidYMD(y, m, d)) {
      return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
    return null;
  }

  // Day + Month name ("15 मार्च", "15 march", "15 march 2026")
  const tokens = lower.split(/\s+/);
  for (let i = 0; i < tokens.length; i += 1) {
    const monthNum = MONTHS.get(tokens[i]);
    if (monthNum) {
      const prevNum = i > 0 && /^\d{1,2}$/.test(tokens[i - 1]) ? Number(tokens[i - 1]) : null;
      const nextNum = i + 1 < tokens.length && /^\d{1,2}$/.test(tokens[i + 1]) ? Number(tokens[i + 1]) : null;
      const day = prevNum ?? nextNum;
      if (day) {
        const yearTok = tokens.find((t) => /^\d{4}$/.test(t));
        const year = yearTok ? Number(yearTok) : base.getFullYear();
        if (isValidYMD(year, monthNum, day)) {
          return formatIsoDate(new Date(year, monthNum - 1, day));
        }
      }
    }
  }

  // Relative phrases (use whitespace boundaries so Devanagari words like "बीता" match reliably)
  const isPast = /(^|\s)(beeta|bita|pichla|pichle|yesterday|बीता|पिछला|पिछले|गया)(\s|$)/.test(lower);

  if (lower.includes('day after tomorrow')) {
    return formatIsoDate(addDays(base, 2));
  }
  if (lower.includes('day before yesterday')) {
    return formatIsoDate(addDays(base, -2));
  }

  // Parso (day after tomorrow / day before yesterday)
  if (/(^|\s)(parso|parson|parsoon|परसों|परसो)(\s|$)/.test(lower)) {
    return formatIsoDate(addDays(base, isPast ? -2 : 2));
  }

  // Kal (tomorrow, or yesterday if past modifier present)
  if (/(^|\s)(kal|कल|tomorrow|yesterday)(\s|$)/.test(lower)) {
    if (lower.includes('yesterday') || isPast) {
      return formatIsoDate(addDays(base, -1));
    }
    return formatIsoDate(addDays(base, 1));
  }

  // Aaj (today)
  if (/(^|\s)(aaj|aj|आज|today)(\s|$)/.test(lower)) {
    return formatIsoDate(base);
  }

  // Weekdays in Hindi & Roman
  for (const tok of tokens) {
    if (WEEKDAYS.has(tok)) {
      const targetDow = WEEKDAYS.get(tok);
      const currentDow = base.getDay();
      if (isPast) {
        let diff = currentDow - targetDow;
        if (diff <= 0) diff += 7;
        return formatIsoDate(addDays(base, -diff));
      }
      let diff = (targetDow - currentDow + 7) % 7;
      return formatIsoDate(addDays(base, diff));
    }
  }

  return null;
}
