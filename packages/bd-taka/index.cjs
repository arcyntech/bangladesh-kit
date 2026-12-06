'use strict';

/**
 * bd-taka — Bangladeshi Taka (BDT) formatting, parsing and number-to-words.
 * Zero dependencies. MIT © 2026 Arcyn Tech.
 */

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
const TAKA_SIGN = '৳';

const CRORE = 10000000;
const LAKH = 100000;
const THOUSAND = 1000;

// ---------------------------------------------------------------------------
// Digits
// ---------------------------------------------------------------------------

/** Convert every ASCII digit 0-9 in the input to a Bangla digit ০-৯. */
function toBanglaDigits(input) {
  return String(input).replace(/[0-9]/g, (d) => BN_DIGITS[d.charCodeAt(0) - 48]);
}

/** Convert every Bangla digit ০-৯ in the input to an ASCII digit 0-9. */
function toEnglishDigits(input) {
  return String(input).replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x09e6));
}

// ---------------------------------------------------------------------------
// Rounding / grouping helpers
// ---------------------------------------------------------------------------

function assertFiniteNumber(n, fn) {
  if (typeof n !== 'number' || !Number.isFinite(n)) {
    throw new TypeError(`${fn}: expected a finite number, got ${String(n)}`);
  }
}

/** Round half away from zero to `decimals` places without binary-float surprises (1.005 → 1.01). */
function roundTo(n, decimals) {
  if (decimals === 0) return Math.sign(n) * Math.round(Math.abs(n));
  const abs = Math.abs(n);
  const s = String(abs);
  let r;
  if (/e/i.test(s)) {
    const f = 10 ** decimals;
    r = Math.round(abs * f) / f;
  } else {
    r = Number(Math.round(Number(`${s}e${decimals}`)) + `e-${decimals}`);
  }
  return n < 0 ? -r : r;
}

/** Group an integer digit string South-Asian style: 1234567 → 12,34,567. */
function groupIndian(intStr) {
  if (intStr.length <= 3) return intStr;
  const last3 = intStr.slice(-3);
  let rest = intStr.slice(0, -3);
  const parts = [];
  while (rest.length > 2) {
    parts.unshift(rest.slice(-2));
    rest = rest.slice(0, -2);
  }
  if (rest) parts.unshift(rest);
  return `${parts.join(',')},${last3}`;
}

/** Fixed-point string for |n| (handles numbers ≥ 1e21 that toFixed renders in exponent form). */
function toFixedPlain(abs, decimals) {
  if (abs < 1e21) return abs.toFixed(decimals);
  const int = BigInt(Math.round(abs)).toString();
  return decimals > 0 ? `${int}.${'0'.repeat(decimals)}` : int;
}

// ---------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------

/**
 * Format a number with lakh/crore grouping (no currency symbol).
 * @param {number} amount
 * @param {{decimals?: number, bangla?: boolean}} [options]
 */
function formatNumber(amount, options = {}) {
  assertFiniteNumber(amount, 'formatNumber');
  const decimals = options.decimals === undefined ? 0 : options.decimals;
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 20) {
    throw new RangeError('formatNumber: decimals must be an integer between 0 and 20');
  }
  const rounded = roundTo(amount, decimals);
  const negative = rounded < 0 && rounded !== 0;
  const [intPart, frac] = toFixedPlain(Math.abs(rounded), decimals).split('.');
  let out = groupIndian(intPart) + (frac ? `.${frac}` : '');
  if (negative) out = `-${out}`;
  return options.bangla ? toBanglaDigits(out) : out;
}

/**
 * Format an amount as Taka: formatTaka(1234567.5) → "৳12,34,567.50".
 * @param {number} amount
 * @param {{symbol?: boolean|string, decimals?: number, bangla?: boolean, space?: boolean}} [options]
 */
function formatTaka(amount, options = {}) {
  assertFiniteNumber(amount, 'formatTaka');
  const decimals = options.decimals === undefined ? 2 : options.decimals;
  const body = formatNumber(amount, { decimals, bangla: options.bangla });
  let symbol;
  if (options.symbol === false) symbol = '';
  else if (typeof options.symbol === 'string') symbol = options.symbol;
  else symbol = TAKA_SIGN;
  if (!symbol) return body;
  const sep = options.space ? ' ' : '';
  return body.startsWith('-') ? `-${symbol}${sep}${body.slice(1)}` : `${symbol}${sep}${body}`;
}

// ---------------------------------------------------------------------------
// Parsing
// ---------------------------------------------------------------------------

/**
 * Parse a Taka string (Bangla or English digits, ৳/Tk/BDT/টাকা, commas) to a number.
 * Returns NaN when the input cannot be parsed.
 * parseTaka("৳১২,৩৪৫") → 12345
 */
function parseTaka(input) {
  if (typeof input === 'number') return Number.isFinite(input) ? input : NaN;
  if (typeof input !== 'string') return NaN;
  let s = toEnglishDigits(input.normalize('NFC')).trim();
  let negative = false;
  if (/^\(.*\)$/.test(s)) {
    negative = true;
    s = s.slice(1, -1);
  }
  s = s
    .replace(/৳|টাকা|bdt|tk\.?|taka/gi, '')
    .replace(/\/-\s*$/, '') // "1,000/-"
    .replace(/[,\s _]/g, '');
  if (s.startsWith('-')) {
    negative = !negative;
    s = s.slice(1);
  } else if (s.startsWith('+')) {
    s = s.slice(1);
  }
  if (!/^(\d+\.?\d*|\.\d+)$/.test(s)) return NaN;
  const n = Number(s);
  return negative ? -n : n;
}

// ---------------------------------------------------------------------------
// Words — English
// ---------------------------------------------------------------------------

const EN_ONES = [
  'Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
  'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
  'Seventeen', 'Eighteen', 'Nineteen',
];
const EN_TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function en99(n) {
  if (n < 20) return EN_ONES[n];
  const t = Math.floor(n / 10);
  const o = n % 10;
  return o ? `${EN_TENS[t]}-${EN_ONES[o]}` : EN_TENS[t];
}

// ---------------------------------------------------------------------------
// Words — Bangla. Numbers 0–99 are irregular in Bangla and must be listed.
// ---------------------------------------------------------------------------

const BN_0_99 = [
  'শূন্য', 'এক', 'দুই', 'তিন', 'চার', 'পাঁচ', 'ছয়', 'সাত', 'আট', 'নয়', // 0-9
  'দশ', 'এগারো', 'বারো', 'তেরো', 'চৌদ্দ', 'পনেরো', 'ষোলো', 'সতেরো', 'আঠারো', 'উনিশ', // 10-19
  'বিশ', 'একুশ', 'বাইশ', 'তেইশ', 'চব্বিশ', 'পঁচিশ', 'ছাব্বিশ', 'সাতাশ', 'আঠাশ', 'ঊনত্রিশ', // 20-29
  'ত্রিশ', 'একত্রিশ', 'বত্রিশ', 'তেত্রিশ', 'চৌত্রিশ', 'পঁয়ত্রিশ', 'ছত্রিশ', 'সাঁইত্রিশ', 'আটত্রিশ', 'ঊনচল্লিশ', // 30-39
  'চল্লিশ', 'একচল্লিশ', 'বিয়াল্লিশ', 'তেতাল্লিশ', 'চুয়াল্লিশ', 'পঁয়তাল্লিশ', 'ছেচল্লিশ', 'সাতচল্লিশ', 'আটচল্লিশ', 'ঊনপঞ্চাশ', // 40-49
  'পঞ্চাশ', 'একান্ন', 'বাহান্ন', 'তিপ্পান্ন', 'চুয়ান্ন', 'পঞ্চান্ন', 'ছাপ্পান্ন', 'সাতান্ন', 'আটান্ন', 'ঊনষাট', // 50-59
  'ষাট', 'একষট্টি', 'বাষট্টি', 'তেষট্টি', 'চৌষট্টি', 'পঁয়ষট্টি', 'ছেষট্টি', 'সাতষট্টি', 'আটষট্টি', 'ঊনসত্তর', // 60-69
  'সত্তর', 'একাত্তর', 'বাহাত্তর', 'তিয়াত্তর', 'চুয়াত্তর', 'পঁচাত্তর', 'ছিয়াত্তর', 'সাতাত্তর', 'আটাত্তর', 'ঊনআশি', // 70-79
  'আশি', 'একাশি', 'বিরাশি', 'তিরাশি', 'চুরাশি', 'পঁচাশি', 'ছিয়াশি', 'সাতাশি', 'অষ্টাশি', 'ঊননব্বই', // 80-89
  'নব্বই', 'একানব্বই', 'বিরানব্বই', 'তিরানব্বই', 'চুরানব্বই', 'পঁচানব্বই', 'ছিয়ানব্বই', 'সাতানব্বই', 'আটানব্বই', 'নিরানব্বই', // 90-99
].map((w) => w.normalize('NFC'));

const LANGS = {
  en: {
    small: en99,
    hundred: (h) => `${EN_ONES[h]} Hundred`,
    thousand: 'Thousand',
    lakh: 'Lakh',
    crore: 'Crore',
    minus: 'Minus',
    taka: 'Taka',
    paisa: 'Paisa',
    and: 'and',
    only: 'Only',
  },
  bn: {
    small: (n) => BN_0_99[n],
    hundred: (h) => `${BN_0_99[h]}শত`,
    thousand: 'হাজার',
    lakh: 'লক্ষ',
    crore: 'কোটি',
    minus: 'ঋণাত্মক',
    taka: 'টাকা',
    paisa: 'পয়সা'.normalize('NFC'),
    and: '',
    only: 'মাত্র',
  },
};

function getLang(lang) {
  const key = lang === undefined ? 'en' : lang;
  const L = LANGS[key];
  if (!L) throw new RangeError(`Unsupported lang "${String(lang)}" (use "en" or "bn")`);
  return L;
}

/** Words for 1 ≤ n < 1 crore. */
function belowCrore(n, L) {
  const parts = [];
  const lakh = Math.floor(n / LAKH);
  n %= LAKH;
  const thousand = Math.floor(n / THOUSAND);
  n %= THOUSAND;
  const hundred = Math.floor(n / 100);
  const rest = n % 100;
  if (lakh) parts.push(`${L.small(lakh)} ${L.lakh}`);
  if (thousand) parts.push(`${L.small(thousand)} ${L.thousand}`);
  if (hundred) parts.push(L.hundred(hundred));
  if (rest) parts.push(L.small(rest));
  return parts.join(' ');
}

/** Words for a non-negative safe integer; crores recurse (100 crore crore etc). */
function intWords(n, L) {
  if (n === 0) return L.small(0);
  const parts = [];
  if (n >= CRORE) {
    parts.push(`${intWords(Math.floor(n / CRORE), L)} ${L.crore}`);
    n %= CRORE;
  }
  if (n) parts.push(belowCrore(n, L));
  return parts.join(' ');
}

/**
 * Spell an integer in words using the South-Asian system.
 * numberToWords(1234567) → "Twelve Lakh Thirty-Four Thousand Five Hundred Sixty-Seven"
 * @param {number} n
 * @param {{lang?: 'en'|'bn'}} [options]
 */
function numberToWords(n, options = {}) {
  const L = getLang(options.lang);
  if (typeof n === 'bigint') n = Number(n);
  assertFiniteNumber(n, 'numberToWords');
  const int = Math.trunc(n);
  if (!Number.isSafeInteger(int)) throw new RangeError('numberToWords: number is too large');
  const words = intWords(Math.abs(int), L);
  return int < 0 ? `${L.minus} ${words}` : words;
}

/**
 * Spell a Taka amount in words, paisa rounded to 2 places.
 * takaInWords(1234567.5) → "Twelve Lakh Thirty-Four Thousand Five Hundred Sixty-Seven Taka and Fifty Paisa"
 * takaInWords(1234567.5, {lang:'bn'}) → "বারো লক্ষ চৌত্রিশ হাজার পাঁচশত সাতষট্টি টাকা পঞ্চাশ পয়সা"
 * @param {number|string} amount number or a string parseTaka() understands
 * @param {{lang?: 'en'|'bn', only?: boolean}} [options]
 */
function takaInWords(amount, options = {}) {
  const L = getLang(options.lang);
  const n = typeof amount === 'string' ? parseTaka(amount) : amount;
  assertFiniteNumber(n, 'takaInWords');
  const rounded = roundTo(n, 2);
  const abs = Math.abs(rounded);
  let taka = Math.trunc(abs);
  let paisa = Math.round((abs - taka) * 100);
  if (paisa >= 100) {
    taka += 1;
    paisa -= 100;
  }
  if (!Number.isSafeInteger(taka)) throw new RangeError('takaInWords: amount is too large');

  let out;
  if (taka === 0 && paisa === 0) out = `${L.small(0)} ${L.taka}`;
  else if (taka === 0) out = `${L.small(paisa)} ${L.paisa}`;
  else {
    out = `${intWords(taka, L)} ${L.taka}`;
    if (paisa) out += `${L.and ? ` ${L.and}` : ''} ${L.small(paisa)} ${L.paisa}`;
  }
  if (rounded < 0) out = `${L.minus} ${out}`;
  if (options.only) out += ` ${L.only}`;
  return out;
}

// ---------------------------------------------------------------------------
// Compact
// ---------------------------------------------------------------------------

/**
 * Short human form: compact(1250000) → "12.5 Lakh", {lang:'bn'} → "১২.৫ লক্ষ".
 * @param {number} amount
 * @param {{lang?: 'en'|'bn', maxDecimals?: number}} [options]
 */
function compact(amount, options = {}) {
  assertFiniteNumber(amount, 'compact');
  const L = getLang(options.lang);
  const maxDecimals = options.maxDecimals === undefined ? 2 : options.maxDecimals;
  const abs = Math.abs(amount);
  let value = abs;
  let unit = '';
  if (abs >= CRORE) {
    value = abs / CRORE;
    unit = L.crore;
  } else if (abs >= LAKH) {
    value = abs / LAKH;
    unit = L.lakh;
  } else if (abs >= THOUSAND) {
    value = abs / THOUSAND;
    unit = L.thousand;
  }
  const rounded = roundTo(value, maxDecimals);
  // Values of 1,000 crore and above are grouped too: 1e12 → "1,00,000 Crore".
  const [intPart, rawFrac = ''] = toFixedPlain(rounded, maxDecimals).split('.');
  const frac = rawFrac.replace(/0+$/, '');
  const num = groupIndian(intPart) + (frac ? `.${frac}` : '');
  let out = unit ? `${num} ${unit}` : num;
  if (amount < 0 && rounded !== 0) out = `-${out}`;
  return options.lang === 'bn' ? toBanglaDigits(out) : out;
}

module.exports = {
  TAKA_SIGN,
  toBanglaDigits,
  toEnglishDigits,
  formatNumber,
  formatTaka,
  parseTaka,
  numberToWords,
  takaInWords,
  compact,
};
