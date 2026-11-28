/**
 * Attendance calendar computation and Hindi date formatting helpers.
 * Renders clean monthly grids marking worked days vs absent/gap days.
 */

export const HINDI_MONTHS = [
  'जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून',
  'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर',
];

export const ENGLISH_MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const HINDI_WEEKDAYS_SHORT = ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'];
export const ENGLISH_WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function getWeekdaysShort(lang = 'hi') {
  return lang === 'en' ? ENGLISH_WEEKDAYS_SHORT : HINDI_WEEKDAYS_SHORT;
}

export function formatHindiDate(isoDate, lang = 'hi') {
  if (!isoDate || typeof isoDate !== 'string') return '—';
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const [y, m, d] = parts;
  const months = lang === 'en' ? ENGLISH_MONTHS : HINDI_MONTHS;
  const monthName = months[m - 1] || '';
  return `${d} ${monthName} ${y}`;
}

export function formatRupees(amount) {
  const num = Number(amount || 0);
  return `₹${num.toLocaleString('en-IN')}`;
}

/**
 * Build monthly calendar data structures covering the deal range (startDate to latest check-in).
 * Marks each day as 'worked' | 'gap' | 'outside'.
 */
export function buildCalendarMonths(startDateIso, checkins, lang = 'hi') {
  const workedMap = new Map();
  for (const c of checkins) {
    if (c.data?.date) {
      workedMap.set(c.data.date, c.data.time || '');
    }
  }

  const allIsoDates = [...workedMap.keys()];
  if (startDateIso) allIsoDates.push(startDateIso);
  allIsoDates.sort();

  if (allIsoDates.length === 0) {
    const now = new Date();
    return [buildSingleMonth(now.getFullYear(), now.getMonth(), null, null, workedMap, lang)];
  }

  const minIso = allIsoDates[0];
  const maxIso = allIsoDates[allIsoDates.length - 1];
  const [startY, startM] = minIso.split('-').map(Number);
  const [endY, endM] = maxIso.split('-').map(Number);

  const months = [];
  let y = startY;
  let m = startM - 1;
  while (y < endY || (y === endY && m <= endM - 1)) {
    months.push(buildSingleMonth(y, m, minIso, maxIso, workedMap, lang));
    m += 1;
    if (m > 11) {
      m = 0;
      y += 1;
    }
  }
  return months;
}

function buildSingleMonth(year, monthIdx, minIso, maxIso, workedMap, lang = 'hi') {
  const firstDay = new Date(year, monthIdx, 1);
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
  const leadingBlanks = firstDay.getDay(); // 0 = Sunday

  const cells = [];
  for (let i = 0; i < leadingBlanks; i += 1) {
    cells.push({ empty: true });
  }

  let workedCount = 0;
  let gapCount = 0;

  for (let day = 1; day <= daysInMonth; day += 1) {
    const iso = `${year}-${String(monthIdx + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const isWorked = workedMap.has(iso);
    const inRange = minIso && maxIso && iso >= minIso && iso <= maxIso;
    let status = 'outside';
    if (isWorked) {
      status = 'worked';
      workedCount += 1;
    } else if (inRange) {
      status = 'gap';
      gapCount += 1;
    }
    cells.push({
      empty: false,
      day,
      iso,
      status,
      time: workedMap.get(iso) || null,
    });
  }

  const monthNames = lang === 'en' ? ENGLISH_MONTHS : HINDI_MONTHS;

  return {
    year,
    monthIdx,
    title: `${monthNames[monthIdx]} ${year}`,
    workedCount,
    gapCount,
    cells,
  };
}
