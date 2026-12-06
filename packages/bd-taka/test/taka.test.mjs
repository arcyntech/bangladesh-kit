import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import taka, {
  TAKA_SIGN,
  toBanglaDigits,
  toEnglishDigits,
  formatNumber,
  formatTaka,
  parseTaka,
  numberToWords,
  takaInWords,
  compact,
} from '../index.mjs';

const require = createRequire(import.meta.url);
const nfc = (s) => s.normalize('NFC');

describe('digits', () => {
  test('toBanglaDigits', () => {
    assert.equal(toBanglaDigits('0123456789'), '০১২৩৪৫৬৭৮৯');
    assert.equal(toBanglaDigits(1234.5), '১২৩৪.৫');
    assert.equal(toBanglaDigits('Tk 12,345'), 'Tk ১২,৩৪৫');
  });
  test('toEnglishDigits', () => {
    assert.equal(toEnglishDigits('০১২৩৪৫৬৭৮৯'), '0123456789');
    assert.equal(toEnglishDigits('৳১২,৩৪৫'), '৳12,345');
  });
  test('round trip for many numbers', () => {
    for (let i = 0; i < 5000; i += 7) {
      const s = String(i * 13.25);
      assert.equal(toEnglishDigits(toBanglaDigits(s)), s);
    }
  });
});

describe('formatNumber / formatTaka', () => {
  test('spec example', () => {
    assert.equal(formatTaka(1234567.5), '৳12,34,567.50');
  });
  test('lakh/crore grouping', () => {
    assert.equal(formatNumber(0), '0');
    assert.equal(formatNumber(999), '999');
    assert.equal(formatNumber(1000), '1,000');
    assert.equal(formatNumber(99999), '99,999');
    assert.equal(formatNumber(100000), '1,00,000');
    assert.equal(formatNumber(10000000), '1,00,00,000');
    assert.equal(formatNumber(1000000000), '1,00,00,00,000');
    assert.equal(formatNumber(123456789012), '1,23,45,67,89,012');
  });
  test('zero and negatives', () => {
    assert.equal(formatTaka(0), '৳0.00');
    assert.equal(formatTaka(-0), '৳0.00');
    assert.equal(formatTaka(-1234.5), '-৳1,234.50');
    assert.equal(formatTaka(-0.001), '৳0.00');
  });
  test('rounding is half away from zero without float surprises', () => {
    assert.equal(formatTaka(1.005), '৳1.01');
    assert.equal(formatTaka(1.004), '৳1.00');
    assert.equal(formatTaka(0.995), '৳1.00');
    assert.equal(formatTaka(-1.005), '-৳1.01');
    assert.equal(formatTaka(99999.999), '৳1,00,000.00');
  });
  test('options', () => {
    assert.equal(formatTaka(1234567.5, { bangla: true }), '৳১২,৩৪,৫৬৭.৫০');
    assert.equal(formatTaka(1234567.5, { decimals: 0 }), '৳12,34,568');
    assert.equal(formatTaka(1234.5, { symbol: false }), '1,234.50');
    assert.equal(formatTaka(1234.5, { symbol: 'Tk', space: true }), 'Tk 1,234.50');
    assert.equal(formatTaka(1234.5, { symbol: 'BDT ' }), 'BDT 1,234.50');
    assert.equal(formatTaka(1.5, { decimals: 3 }), '৳1.500');
  });
  test('huge numbers do not use exponent notation', () => {
    assert.equal(formatNumber(1e21), '1,00,00,00,00,00,00,00,00,00,000');
  });
  test('invalid input throws', () => {
    assert.throws(() => formatTaka(NaN), TypeError);
    assert.throws(() => formatTaka(Infinity), TypeError);
    assert.throws(() => formatTaka('12'), TypeError);
    assert.throws(() => formatTaka(1, { decimals: -1 }), RangeError);
  });
});

describe('parseTaka', () => {
  test('spec example', () => {
    assert.equal(parseTaka('৳১২,৩৪৫'), 12345);
  });
  test('variants', () => {
    assert.equal(parseTaka('৳12,34,567.50'), 1234567.5);
    assert.equal(parseTaka('Tk. 1,000'), 1000);
    assert.equal(parseTaka('BDT 2,500.75'), 2500.75);
    assert.equal(parseTaka('১,০০০ টাকা'), 1000);
    assert.equal(parseTaka('5,000/-'), 5000);
    assert.equal(parseTaka('-৳1,234.50'), -1234.5);
    assert.equal(parseTaka('(1,234)'), -1234);
    assert.equal(parseTaka('.5'), 0.5);
    assert.equal(parseTaka(42), 42);
    assert.equal(parseTaka('0'), 0);
  });
  test('invalid → NaN', () => {
    assert.ok(Number.isNaN(parseTaka('')));
    assert.ok(Number.isNaN(parseTaka('abc')));
    assert.ok(Number.isNaN(parseTaka('1.2.3')));
    assert.ok(Number.isNaN(parseTaka(null)));
    assert.ok(Number.isNaN(parseTaka(undefined)));
    assert.ok(Number.isNaN(parseTaka(Infinity)));
  });
  test('format → parse round trip (English and Bangla)', () => {
    for (const n of [0, 1, 12.34, 999.99, 100000, 1234567.5, -98765.43, 10000000]) {
      assert.equal(parseTaka(formatTaka(n)), n);
      assert.equal(parseTaka(formatTaka(n, { bangla: true })), n);
    }
  });
});

describe('takaInWords (en)', () => {
  test('spec example', () => {
    assert.equal(
      takaInWords(1234567.5),
      'Twelve Lakh Thirty-Four Thousand Five Hundred Sixty-Seven Taka and Fifty Paisa',
    );
  });
  test('zero, small, paisa only', () => {
    assert.equal(takaInWords(0), 'Zero Taka');
    assert.equal(takaInWords(1), 'One Taka');
    assert.equal(takaInWords(0.5), 'Fifty Paisa');
    assert.equal(takaInWords(0.01), 'One Paisa');
    assert.equal(takaInWords(0.001), 'Zero Taka');
  });
  test('crore and recursion', () => {
    assert.equal(takaInWords(10000000), 'One Crore Taka');
    assert.equal(takaInWords(1000000000), 'One Hundred Crore Taka');
    assert.equal(takaInWords(12345678901), 'One Thousand Two Hundred Thirty-Four Crore Fifty-Six Lakh Seventy-Eight Thousand Nine Hundred One Taka');
    assert.equal(numberToWords(1e14), 'One Crore Crore');
    assert.equal(numberToWords(1e7 + 1), 'One Crore One');
  });
  test('paisa rounding', () => {
    assert.equal(takaInWords(1.005), 'One Taka and One Paisa');
    assert.equal(takaInWords(1.994), 'One Taka and Ninety-Nine Paisa');
    assert.equal(takaInWords(1.995), 'Two Taka');
    assert.equal(takaInWords(0.999), 'One Taka');
    assert.equal(takaInWords(10.1), 'Ten Taka and Ten Paisa');
  });
  test('negatives', () => {
    assert.equal(takaInWords(-5), 'Minus Five Taka');
    assert.equal(takaInWords(-0.25), 'Minus Twenty-Five Paisa');
    assert.equal(numberToWords(-1100), 'Minus One Thousand One Hundred');
  });
  test('only + string input', () => {
    assert.equal(takaInWords(500, { only: true }), 'Five Hundred Taka Only');
    assert.equal(takaInWords('৳১,০০০'), 'One Thousand Taka');
  });
  test('teens and tens', () => {
    assert.equal(numberToWords(11), 'Eleven');
    assert.equal(numberToWords(19), 'Nineteen');
    assert.equal(numberToWords(40), 'Forty');
    assert.equal(numberToWords(99), 'Ninety-Nine');
    assert.equal(numberToWords(101), 'One Hundred One');
    assert.equal(numberToWords(100000), 'One Lakh');
  });
  test('errors', () => {
    assert.throws(() => takaInWords(NaN), TypeError);
    assert.throws(() => takaInWords('abc'), TypeError);
    assert.throws(() => takaInWords(1e300), RangeError);
    assert.throws(() => takaInWords(1, { lang: 'fr' }), RangeError);
  });
});

describe('takaInWords (bn)', () => {
  const bn = { lang: 'bn' };
  test('spec example', () => {
    assert.equal(
      takaInWords(1234567.5, bn),
      nfc('বারো লক্ষ চৌত্রিশ হাজার পাঁচশত সাতষট্টি টাকা পঞ্চাশ পয়সা'),
    );
  });
  test('output is NFC normalized', () => {
    for (let i = 0; i < 100; i++) {
      const w = numberToWords(i, bn);
      assert.equal(w, w.normalize('NFC'));
    }
  });
  test('full 0–99 table spot checks (irregular forms)', () => {
    const expected = {
      0: 'শূন্য', 1: 'এক', 2: 'দুই', 6: 'ছয়', 9: 'নয়', 10: 'দশ', 11: 'এগারো', 14: 'চৌদ্দ', 16: 'ষোলো',
      19: 'উনিশ', 20: 'বিশ', 21: 'একুশ', 25: 'পঁচিশ', 29: 'ঊনত্রিশ', 37: 'সাঁইত্রিশ', 42: 'বিয়াল্লিশ',
      46: 'ছেচল্লিশ', 53: 'তিপ্পান্ন', 59: 'ঊনষাট', 62: 'বাষট্টি', 67: 'সাতষট্টি', 71: 'একাত্তর',
      73: 'তিয়াত্তর', 79: 'ঊনআশি', 82: 'বিরাশি', 88: 'অষ্টাশি', 89: 'ঊননব্বই', 92: 'বিরানব্বই',
      99: 'নিরানব্বই',
    };
    for (const [n, w] of Object.entries(expected)) assert.equal(numberToWords(Number(n), bn), nfc(w), `n=${n}`);
  });
  test('table has 100 distinct entries', () => {
    const words = new Set();
    for (let i = 0; i < 100; i++) words.add(numberToWords(i, bn));
    assert.equal(words.size, 100);
  });
  test('hundreds, crore, recursion', () => {
    assert.equal(numberToWords(100, bn), 'একশত');
    assert.equal(numberToWords(999, bn), nfc('নয়শত নিরানব্বই'));
    assert.equal(takaInWords(10000000, bn), 'এক কোটি টাকা');
    assert.equal(takaInWords(1000000000, bn), 'একশত কোটি টাকা');
    assert.equal(numberToWords(1e14, bn), 'এক কোটি কোটি');
  });
  test('zero, paisa, negative, only', () => {
    assert.equal(takaInWords(0, bn), 'শূন্য টাকা');
    assert.equal(takaInWords(0.5, bn), nfc('পঞ্চাশ পয়সা'));
    assert.equal(takaInWords(-2, bn), 'ঋণাত্মক দুই টাকা');
    assert.equal(takaInWords(500, { lang: 'bn', only: true }), 'পাঁচশত টাকা মাত্র');
  });
});

describe('compact', () => {
  test('spec examples', () => {
    assert.equal(compact(1250000), '12.5 Lakh');
    assert.equal(compact(1250000, { lang: 'bn' }), '১২.৫ লক্ষ');
  });
  test('units', () => {
    assert.equal(compact(0), '0');
    assert.equal(compact(999), '999');
    assert.equal(compact(1500), '1.5 Thousand');
    assert.equal(compact(100000), '1 Lakh');
    assert.equal(compact(10000000), '1 Crore');
    assert.equal(compact(12345678), '1.23 Crore');
    assert.equal(compact(1e9), '100 Crore');
    assert.equal(compact(1e12), '1,00,000 Crore');
    assert.equal(compact(25000000, { lang: 'bn' }), '২.৫ কোটি');
  });
  test('negatives and maxDecimals', () => {
    assert.equal(compact(-12345678), '-1.23 Crore');
    assert.equal(compact(1234567, { maxDecimals: 0 }), '12 Lakh');
    assert.equal(compact(1234567, { maxDecimals: 3 }), '12.346 Lakh');
  });
});

describe('packaging', () => {
  test('CommonJS and ESM expose the same API', () => {
    const cjs = require('../index.cjs');
    assert.equal(cjs.formatTaka, formatTaka);
    assert.equal(taka.takaInWords, takaInWords);
    assert.equal(TAKA_SIGN, '৳');
    assert.deepEqual(Object.keys(cjs).sort(), Object.keys(taka).sort());
  });
  test('CJS type declarations mirror index.d.ts', () => {
    const a = readFileSync(new URL('../index.d.ts', import.meta.url), 'utf8');
    const b = readFileSync(new URL('../index.d.cts', import.meta.url), 'utf8');
    assert.equal(a, b);
  });
});
