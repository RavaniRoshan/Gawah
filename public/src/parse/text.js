/**
 * Pure trimmed transcript parser for names and work sites.
 */

export function parseText(input) {
  const cleaned = String(input ?? '')
    .replace(/\s+/g, ' ')
    .replace(/^[।.,!?\s]+|[।.,!?\s]+$/g, '')
    .trim();
  return cleaned.length > 0 ? cleaned : null;
}
