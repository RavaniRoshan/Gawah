/**
 * Pure Hindi / Hinglish / English yes/no parser.
 * Returns 'yes', 'no', or null.
 */

const YES_WORDS = new Set([
  'haan', 'han', 'ha', 'haa', 'sahi', 'theek', 'thik', 'ji', 'yes', 'yeah', 'yep', 'ok', 'okay', 'correct', 'right',
  'हाँ', 'हां', 'हा', 'सही', 'ठीक', 'जी', 'यस', 'ओके', 'बिलकुल', 'बिल्कुल', 'पक्का', 'pakka', 'bilkul',
]);

const NO_WORDS = new Set([
  'nahi', 'nahin', 'na', 'naa', 'galat', 'ghalat', 'no', 'nope', 'wrong', 'false', 'mat', 'badlo', 'dobara',
  'नहीं', 'नही', 'ना', 'न', 'गलत', 'ग़लत', 'नो', 'दोबारा', 'बदलो',
]);

/**
 * Parse confirmation transcript into 'yes', 'no', or null.
 * Negative words take precedence when phrasing like "नहीं सही नहीं है" occurs.
 */
export function parseYesNo(input) {
  const raw = String(input ?? '').trim().toLowerCase();
  if (!raw) return null;

  const tokens = raw
    .replace(/[।.,!?;:"'()]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  if (tokens.length === 0) return null;

  let hasYes = false;
  let hasNo = false;

  for (const tok of tokens) {
    if (NO_WORDS.has(tok)) hasNo = true;
    else if (YES_WORDS.has(tok)) hasYes = true;
  }

  if (hasNo) return 'no';
  if (hasYes) return 'yes';
  return null;
}
