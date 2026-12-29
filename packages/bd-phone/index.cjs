'use strict';

/**
 * bd-phone — Bangladeshi mobile number normalization, validation and operator detection.
 * Zero dependencies. MIT © 2026 Arcyn Tech.
 */

const VALID_RE = /^01[3-9]\d{8}$/;

/** Digits with spaces, dashes, dots and brackets between them, and one + before the first digit. */
const WRITTEN_RE = /^[\t-\r \u00a0\u2000-\u2015\u2028-\u202f\u205f-\u2069\u2212\u3000\ufeff().\[\]-]*(?:\+[\t-\r \u00a0\u2000-\u2015\u2028-\u202f\u205f-\u2069\u2212\u3000\ufeff().\[\]-]*)?[0-9][0-9\t-\r \u00a0\u2000-\u2015\u2028-\u202f\u205f-\u2069\u2212\u3000\ufeff().\[\]-]*$/;

/**
 * Operator by prefix (original allocation). Since Mobile Number Portability (2018)
 * a number may have moved to another operator — this is the prefix owner, not a live lookup.
 */
const OPERATORS = Object.freeze({
  '013': 'Grameenphone',
  '014': 'Banglalink',
  '015': 'Teletalk',
  '016': 'Robi', // formerly Airtel, merged into Robi
  '017': 'Grameenphone',
  '018': 'Robi',
  '019': 'Banglalink',
});

function toAsciiDigits(s) {
  return s.replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x09e6));
}

/**
 * Normalize any common way of writing a BD mobile number to the 11-digit local form.
 * normalize("+880 1712-345678") → "01712345678". Returns null if it cannot be a BD mobile number.
 * Text with anything else in it, such as letters, gives null.
 * Note: the result is shape-normalized only; use isValid() to check the operator prefix.
 * @param {string|number} input
 * @returns {string|null}
 */
function normalize(input) {
  if (typeof input === 'number') input = Number.isSafeInteger(input) ? String(input) : '';
  if (typeof input !== 'string') return null;
  let digits = toAsciiDigits(input);
  if (!WRITTEN_RE.test(digits)) return null;
  digits = digits.replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2); // 00880… international dialing prefix
  if (digits.length === 13 && digits.startsWith('880')) digits = digits.slice(3);
  else if (digits.length === 12 && digits.startsWith('88')) digits = digits.slice(2); // "8801…"
  if (digits.length === 10 && digits.startsWith('1')) digits = `0${digits}`;
  return /^01\d{9}$/.test(digits) ? digits : null;
}

/** True if the number normalizes to a valid BD mobile number (^01[3-9]\d{8}$). */
function isValid(input) {
  const n = normalize(input);
  return n !== null && VALID_RE.test(n);
}

/** "+8801712345678" or null when invalid. */
function toE164(input) {
  const n = normalize(input);
  return n && VALID_RE.test(n) ? `+88${n}` : null;
}

/** Operator name by prefix, or null when invalid. */
function operator(input) {
  const n = normalize(input);
  if (!n || !VALID_RE.test(n)) return null;
  return OPERATORS[n.slice(0, 3)] || null;
}

/**
 * Pretty print. style "local" (default) → "01712-345678", "international" → "+880 1712-345678".
 * Returns null when invalid.
 */
function format(input, options = {}) {
  const n = normalize(input);
  if (!n || !VALID_RE.test(n)) return null;
  if (options.style === 'international') return `+880 ${n.slice(1, 5)}-${n.slice(5)}`;
  if (options.style !== undefined && options.style !== 'local') {
    throw new RangeError(`format: unknown style "${String(options.style)}"`);
  }
  return `${n.slice(0, 5)}-${n.slice(5)}`;
}

/**
 * Mask the middle digits: maskPhone("01712345678") → "017*****678". Returns null when invalid.
 * @param {string|number} input
 * @param {{visibleStart?: number, visibleEnd?: number, char?: string}} [options]
 */
function maskPhone(input, options = {}) {
  const n = normalize(input);
  if (!n || !VALID_RE.test(n)) return null;
  const start = options.visibleStart === undefined ? 3 : options.visibleStart;
  const end = options.visibleEnd === undefined ? 3 : options.visibleEnd;
  const ch = options.char === undefined ? '*' : String(options.char);
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end < 0 || start + end > 11) {
    throw new RangeError('maskPhone: visibleStart + visibleEnd must be integers totalling at most 11');
  }
  return n.slice(0, start) + ch.repeat(11 - start - end) + (end ? n.slice(-end) : '');
}

/**
 * Everything at once.
 * @returns {{input: unknown, normalized: string|null, valid: boolean, e164: string|null, operator: string|null, prefix: string|null}}
 */
function parse(input) {
  const normalized = normalize(input);
  const valid = normalized !== null && VALID_RE.test(normalized);
  return {
    input,
    normalized,
    valid,
    e164: valid ? `+88${normalized}` : null,
    operator: valid ? OPERATORS[normalized.slice(0, 3)] : null,
    prefix: valid ? normalized.slice(0, 3) : null,
  };
}

module.exports = {
  OPERATORS,
  normalize,
  isValid,
  toE164,
  operator,
  format,
  maskPhone,
  parse,
};
