/**
 * Pure Hindi / Hinglish / digit number parser.
 * Supports Arabic digits (0-9), Devanagari digits (०-९),
 * and Hindi/Hinglish number words ("saat sau", "सात सौ", "do hazaar",
 * "साढ़े सात सौ", "dedh hazaar", "dhai sau", etc.).
 */

const DEVANAGARI_DIGITS = {
  '०': '0', '१': '1', '२': '2', '३': '3', '४': '4',
  '५': '5', '६': '6', '७': '7', '८': '8', '९': '9',
};

export function normalizeDigits(str) {
  return String(str ?? '').replace(/[०-९]/g, (ch) => DEVANAGARI_DIGITS[ch] ?? ch);
}

const UNITS_AND_TENS = new Map([
  // 0
  ['shunya', 0], ['sunya', 0], ['zero', 0], ['शून्य', 0], ['सिफर', 0], ['जीरो', 0], ['ज़ीरो', 0],
  // 1-9
  ['ek', 1], ['aik', 1], ['one', 1], ['एक', 1],
  ['do', 2], ['two', 2], ['दो', 2],
  ['teen', 3], ['tin', 3], ['three', 3], ['तीन', 3],
  ['chaar', 4], ['char', 4], ['four', 4], ['चार', 4],
  ['paanch', 5], ['panch', 5], ['paach', 5], ['five', 5], ['पांच', 5], ['पाँच', 5],
  ['chhah', 6], ['chhe', 6], ['che', 6], ['cheh', 6], ['chah', 6], ['six', 6], ['छह', 6], ['छः', 6], ['छे', 6], ['छ', 6],
  ['saat', 7], ['sat', 7], ['seven', 7], ['सात', 7],
  ['aath', 8], ['ath', 8], ['eight', 8], ['आठ', 8],
  ['nau', 9], ['no', 9], ['nao', 9], ['nine', 9], ['नौ', 9],
  // 10-19
  ['das', 10], ['dus', 10], ['ten', 10], ['दस', 10],
  ['gyarah', 11], ['gyara', 11], ['eleven', 11], ['ग्यारह', 11],
  ['barah', 12], ['bara', 12], ['twelve', 12], ['बारह', 12],
  ['terah', 13], ['tera', 13], ['thirteen', 13], ['तेरह', 13],
  ['chaudah', 14], ['chauda', 14], ['chodah', 14], ['fourteen', 14], ['चौदह', 14],
  ['pandrah', 15], ['pandra', 15], ['fifteen', 15], ['पंद्रह', 15], ['पन्द्रह', 15],
  ['solah', 16], ['sola', 16], ['sixteen', 16], ['सोलह', 16],
  ['satrah', 17], ['satra', 17], ['seventeen', 17], ['सत्रह', 17],
  ['atharah', 18], ['athara', 18], ['attharah', 18], ['eighteen', 18], ['अठारह', 18], ['अट्ठारह', 18],
  ['unnis', 19], ['unees', 19], ['nineteen', 19], ['उन्नीस', 19],
  // 20-99 common Hindi & English words
  ['bees', 20], ['bis', 20], ['twenty', 20], ['बीस', 20],
  ['ikkis', 21], ['ikkees', 21], ['इक्कीस', 21],
  ['bais', 22], ['baees', 22], ['बाईस', 22],
  ['teis', 23], ['teees', 23], ['तेईस', 23],
  ['chaubis', 24], ['chaubees', 24], ['chobis', 24], ['चौबीस', 24],
  ['pachis', 25], ['pachchis', 25], ['pachees', 25], ['पच्चीस', 25], ['पचीस', 25],
  ['chhabbis', 26], ['chhabbees', 26], ['छब्बीस', 26],
  ['sattais', 27], ['सत्ताईस', 27],
  ['atthais', 28], ['athais', 28], ['अट्ठाईस', 28], ['अठाईस', 28],
  ['untis', 29], ['untees', 29], ['उनतीस', 29],
  ['tees', 30], ['tis', 30], ['thirty', 30], ['तीस', 30],
  ['iktis', 31], ['इकतीस', 31],
  ['battis', 32], ['बत्तीस', 32],
  ['taintis', 33], ['तैंतीस', 33],
  ['chauntis', 34], ['चौंतीस', 34],
  ['paintis', 35], ['paintees', 35], ['पैंतीस', 35],
  ['chhattis', 36], ['छत्तीस', 36],
  ['saintis', 37], ['सैंतीस', 37],
  ['adtis', 38], ['अड़तीस', 38],
  ['untalis', 39], ['उनतालीस', 39],
  ['chalis', 40], ['chaalis', 40], ['forty', 40], ['चालीस', 40],
  ['iktalis', 41], ['इकतालीस', 41],
  ['bayalis', 42], ['बयालीस', 42],
  ['taintalis', 43], ['तैंतालीस', 43],
  ['chauwalis', 44], ['चवालीस', 44],
  ['paintalis', 45], ['paitalis', 45], ['पैंतालीस', 45],
  ['chhiyalis', 46], ['छियालीस', 46],
  ['saintalis', 47], ['सैंतालीस', 47],
  ['adtalis', 48], ['अड़तालीस', 48],
  ['unchas', 49], ['उनचास', 49],
  ['pachaas', 50], ['pachas', 50], ['fifty', 50], ['पचास', 50],
  ['ikyavan', 51], ['इक्यावन', 51],
  ['bavan', 52], ['बावन', 52],
  ['tirpan', 53], ['तिरपन', 53],
  ['chauvan', 54], ['चौवन', 54],
  ['pachpan', 55], ['पचपन', 55],
  ['chhappan', 56], ['छप्पन', 56],
  ['sattavan', 57], ['सत्तावन', 57],
  ['atthavan', 58], ['अट्ठावन', 58],
  ['unsath', 59], ['उनसठ', 59],
  ['saath', 60], ['sath', 60], ['sixty', 60], ['साठ', 60],
  ['painsath', 65], ['पैंसठ', 65],
  ['sattar', 70], ['seventy', 70], ['सत्तर', 70],
  ['pachhattar', 75], ['pichhattar', 75], ['पचहत्तर', 75],
  ['assi', 80], ['assee', 80], ['eighty', 80], ['अस्सी', 80],
  ['pachasi', 85], ['पचासी', 85],
  ['nabbe', 90], ['nabbey', 90], ['ninety', 90], ['नब्बे', 90],
  ['panchanve', 95], ['पचानवे', 95], ['पंचानवे', 95],
  ['ninyanve', 99], ['निन्यानवे', 99],
]);

const MULTIPLIERS = new Map([
  ['sau', 100], ['so', 100], ['hundred', 100], ['सौ', 100],
  ['hazaar', 1000], ['hazar', 1000], ['hajaar', 1000], ['hajar', 1000],
  ['thousand', 1000], ['हज़ार', 1000], ['हजार', 1000],
  ['lakh', 100000], ['laakh', 100000], ['lac', 100000], ['लाख', 100000],
]);

const FRACTION_PREFIXES = new Map([
  // dedh = 1.5, dhai = 2.5
  ['dedh', 1.5], ['derh', 1.5], ['डेढ़', 1.5], ['डेढ़', 1.5],
  ['dhai', 2.5], ['dhaai', 2.5], ['ढाई', 2.5],
]);

const HALF_PREFIXES = new Set(['saade', 'sade', 'saadhe', 'sadhe', 'साढ़े', 'साढ़े', 'साडे']);
const QUARTER_PLUS = new Set(['sawa', 'sava', 'सवा']);
const QUARTER_MINUS = new Set(['paune', 'pone', 'पौने']);

const NOISE_WORDS = new Set([
  'rupaye', 'rupay', 'rupaiye', 'rupees', 'rs', 'inr', 'per', 'day', 'roz', 'rozaana',
  'रुपये', 'रुपए', 'रुपया', 'रु', 'दिन', 'रोज', 'रोज़', 'मजदूर', 'मज़दूर', 'लोग',
  'आदमी', 'बंदे', 'worker', 'workers', 'people', 'log', 'aadmi', 'bande', 'ka', 'ke', 'ki',
  'है', 'हैं', 'का', 'के', 'की', 'जी', 'sir', 'ji', 'roughly', 'lagbhag', 'लगभग',
]);

/**
 * Parse a spoken or typed Hindi/Hinglish/numeric amount or count into a finite number.
 * Returns null if no valid number can be extracted.
 */
export function parseNumber(input) {
  if (typeof input === 'number') {
    return Number.isFinite(input) ? input : null;
  }
  const raw = normalizeDigits(String(input ?? '')).trim();
  if (!raw) return null;

  // Strip thousands commas directly (so "1,250" -> "1250"), and turn currency/punctuation into spaces
  const cleaned = raw
    .replace(/,/g, '')
    .replace(/[₹।|!?;"'()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Fast path: pure numeric token (e.g., "700", "1250", "₹750 रुपये")
  const tokens = cleaned
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t && !NOISE_WORDS.has(t));

  if (tokens.length === 0) return null;

  // Single pure number like "700" or "750.5"
  if (tokens.length === 1 && /^\d+(\.\d+)?$/.test(tokens[0])) {
    const val = Number(tokens[0]);
    return Number.isFinite(val) ? val : null;
  }

  let total = 0;
  let current = 0;
  let matchedAny = false;
  let i = 0;

  while (i < tokens.length) {
    const tok = tokens[i];

    // Special fractional words: "dedh sau" (150), "dedh hazaar" (1500), "dhai sau" (250)
    if (FRACTION_PREFIXES.has(tok)) {
      const frac = FRACTION_PREFIXES.get(tok);
      const next = tokens[i + 1];
      if (next && MULTIPLIERS.has(next)) {
        const mult = MULTIPLIERS.get(next);
        const val = frac * mult;
        if (mult >= 1000) {
          total += val;
        } else {
          current += val;
        }
        matchedAny = true;
        i += 2;
        continue;
      }
      current += frac;
      matchedAny = true;
      i += 1;
      continue;
    }

    // "saade saat sau" -> 7.5 * 100 = 750; "saade teen hazaar" -> 3.5 * 1000 = 3500; "saade teen" -> 3.5
    if (HALF_PREFIXES.has(tok) || QUARTER_PLUS.has(tok) || QUARTER_MINUS.has(tok)) {
      const delta = HALF_PREFIXES.has(tok) ? 0.5 : QUARTER_PLUS.has(tok) ? 0.25 : -0.25;
      const next = tokens[i + 1];
      const next2 = tokens[i + 2];

      // "sawa sau" -> 125, "sawa hazaar" -> 1250, "paune sau" -> 75
      if (next && MULTIPLIERS.has(next)) {
        const mult = MULTIPLIERS.get(next);
        const val = (1 + delta) * mult;
        if (mult >= 1000) total += val;
        else current += val;
        matchedAny = true;
        i += 2;
        continue;
      }

      const nextVal = next
        ? (/^\d+(\.\d+)?$/.test(next) ? Number(next) : UNITS_AND_TENS.get(next))
        : undefined;

      if (nextVal !== undefined) {
        const base = nextVal + delta;
        if (next2 && MULTIPLIERS.has(next2)) {
          const mult = MULTIPLIERS.get(next2);
          const val = base * mult;
          if (mult >= 1000) total += val;
          else current += val;
          matchedAny = true;
          i += 3;
          continue;
        }
        current += base;
        matchedAny = true;
        i += 2;
        continue;
      }
      i += 1;
      continue;
    }

    // Numeric token possibly followed by multiplier ("7 sau", "2 hazaar", "700")
    if (/^\d+(\.\d+)?$/.test(tok)) {
      const num = Number(tok);
      current += num;
      matchedAny = true;
      i += 1;
      continue;
    }

    // Standard Hindi/English number words
    if (UNITS_AND_TENS.has(tok)) {
      current += UNITS_AND_TENS.get(tok);
      matchedAny = true;
      i += 1;
      continue;
    }

    // Multipliers: sau (100), hazaar (1000), lakh (100000)
    if (MULTIPLIERS.has(tok)) {
      const mult = MULTIPLIERS.get(tok);
      const factor = current === 0 ? 1 : current;
      if (mult >= 1000) {
        total += factor * mult;
        current = 0;
      } else {
        current = factor * mult;
      }
      matchedAny = true;
      i += 1;
      continue;
    }

    // Unknown token: skip gracefully (e.g. filler words in speech)
    i += 1;
  }

  if (!matchedAny) return null;
  const result = total + current;
  return Number.isFinite(result) ? Math.round(result * 100) / 100 : null;
}
