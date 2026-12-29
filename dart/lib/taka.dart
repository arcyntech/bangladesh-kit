/// Bangladeshi Taka: lakh and crore grouping, parsing and amounts in words.
library;

import 'src/decimal.dart';
import 'src/digits.dart';

export 'src/digits.dart';

/// The language of the words.
enum TakaLang {
  /// English, such as "Five Hundred Taka".
  en,

  /// Bangla, such as "পাঁচশত টাকা".
  bn,
}

const _enOnes = [
  'Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', //
  'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen',
  'Nineteen',
];
const _enTens = [
  '', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety', //
];

// Bangla has its own word for every number up to 99.
const _bnWords = [
  'শূন্য',
  'এক',
  'দুই',
  'তিন',
  'চার',
  'পাঁচ',
  'ছয়',
  'সাত',
  'আট',
  'নয়',
  'দশ',
  'এগারো',
  'বারো',
  'তেরো',
  'চৌদ্দ',
  'পনেরো',
  'ষোলো',
  'সতেরো',
  'আঠারো',
  'উনিশ',
  'বিশ',
  'একুশ',
  'বাইশ',
  'তেইশ',
  'চব্বিশ',
  'পঁচিশ',
  'ছাব্বিশ',
  'সাতাশ',
  'আঠাশ',
  'ঊনত্রিশ',
  'ত্রিশ',
  'একত্রিশ',
  'বত্রিশ',
  'তেত্রিশ',
  'চৌত্রিশ',
  'পঁয়ত্রিশ',
  'ছত্রিশ',
  'সাঁইত্রিশ',
  'আটত্রিশ',
  'ঊনচল্লিশ',
  'চল্লিশ',
  'একচল্লিশ',
  'বিয়াল্লিশ',
  'তেতাল্লিশ',
  'চুয়াল্লিশ',
  'পঁয়তাল্লিশ',
  'ছেচল্লিশ',
  'সাতচল্লিশ',
  'আটচল্লিশ',
  'ঊনপঞ্চাশ',
  'পঞ্চাশ',
  'একান্ন',
  'বাহান্ন',
  'তিপ্পান্ন',
  'চুয়ান্ন',
  'পঞ্চান্ন',
  'ছাপ্পান্ন',
  'সাতান্ন',
  'আটান্ন',
  'ঊনষাট',
  'ষাট',
  'একষট্টি',
  'বাষট্টি',
  'তেষট্টি',
  'চৌষট্টি',
  'পঁয়ষট্টি',
  'ছেষট্টি',
  'সাতষট্টি',
  'আটষট্টি',
  'ঊনসত্তর',
  'সত্তর',
  'একাত্তর',
  'বাহাত্তর',
  'তিয়াত্তর',
  'চুয়াত্তর',
  'পঁচাত্তর',
  'ছিয়াত্তর',
  'সাতাত্তর',
  'আটাত্তর',
  'ঊনআশি',
  'আশি',
  'একাশি',
  'বিরাশি',
  'তিরাশি',
  'চুরাশি',
  'পঁচাশি',
  'ছিয়াশি',
  'সাতাশি',
  'অষ্টাশি',
  'ঊননব্বই',
  'নব্বই',
  'একানব্বই',
  'বিরানব্বই',
  'তিরানব্বই',
  'চুরানব্বই',
  'পঁচানব্বই',
  'ছিয়ানব্বই',
  'সাতানব্বই',
  'আটানব্বই',
  'নিরানব্বই',
];

class _Words {
  const _Words(this.thousand, this.lakh, this.crore, this.minus, this.taka, this.paisa, this.only);
  final String thousand, lakh, crore, minus, taka, paisa, only;
}

const _en = _Words('Thousand', 'Lakh', 'Crore', 'Minus', 'Taka', 'Paisa', 'Only');
const _bn = _Words('হাজার', 'লক্ষ', 'কোটি', 'ঋণাত্মক', 'টাকা', 'পয়সা', 'মাত্র');

_Words _wordsOf(TakaLang lang) => lang == TakaLang.bn ? _bn : _en;

String _small(int n, TakaLang lang) {
  if (lang == TakaLang.bn) return _bnWords[n];
  if (n < 20) return _enOnes[n];
  final tens = _enTens[n ~/ 10];
  return n % 10 == 0 ? tens : '$tens-${_enOnes[n % 10]}';
}

String _belowCrore(int n, TakaLang lang) {
  final words = _wordsOf(lang);
  final lakh = n ~/ 100000, thousand = n ~/ 1000 % 100, hundred = n ~/ 100 % 10, rest = n % 100;
  return [
    if (lakh > 0) '${_small(lakh, lang)} ${words.lakh}',
    if (thousand > 0) '${_small(thousand, lang)} ${words.thousand}',
    if (hundred > 0) lang == TakaLang.bn ? '${_bnWords[hundred]}শত' : '${_enOnes[hundred]} Hundred',
    if (rest > 0) _small(rest, lang),
  ].join(' ');
}

final _crore = BigInt.from(10000000);

String _integerWords(BigInt n, TakaLang lang) {
  if (n == BigInt.zero) return _small(0, lang);
  final crores = n ~/ _crore, rest = (n % _crore).toInt();
  return [
    if (crores > BigInt.zero) '${_integerWords(crores, lang)} ${_wordsOf(lang).crore}',
    if (rest > 0) _belowCrore(rest, lang),
  ].join(' ');
}

/// 1234567 becomes 12,34,567.
String _group(String digits) {
  if (digits.length <= 3) return digits;
  final head = digits.substring(0, digits.length - 3);
  final pairs = head.replaceAllMapped(RegExp(r'\B(?=([0-9]{2})+$)'), (_) => ',');
  return '$pairs,${digits.substring(digits.length - 3)}';
}

String _grouped(Decimal rounded) {
  final parts = rounded.digits.split('.');
  return [_group(parts[0]), ...parts.skip(1)].join('.');
}

/// Groups a number by lakh and crore: 1234567 becomes `12,34,567`.
///
/// Halves are rounded away from zero. Throws an [ArgumentError] for NaN and infinity.
String formatNumber(num amount, {int decimals = 0, bool bangla = false}) {
  RangeError.checkValueInInterval(decimals, 0, 20, 'decimals');
  final rounded = Decimal.from(amount).round(decimals);
  final text = '${rounded.isNegative ? '-' : ''}${_grouped(rounded)}';
  return bangla ? toBanglaDigits(text) : text;
}

/// Formats an amount: 1234567.5 becomes `৳12,34,567.50`.
///
/// Pass an empty [symbol] to leave the sign out, or another one such as `Tk` or `BDT`.
String formatTaka(num amount,
    {int decimals = 2, bool bangla = false, String symbol = '৳', bool space = false}) {
  final text = formatNumber(amount, decimals: decimals, bangla: bangla);
  if (symbol.isEmpty) return text;
  final sign = space ? '$symbol ' : symbol;
  return text.startsWith('-') ? '-$sign${text.substring(1)}' : '$sign$text';
}

/// Reads an amount that a person typed: `৳১২,৩৪৫`, `Tk 500`, `1,000/-` or `(250)` for -250.
///
/// Null when it is not an amount.
num? parseTaka(String? input) {
  if (input == null) return null;
  var text = toEnglishDigits(input).trim();
  var negative = false;
  if (RegExp(r'^\(.*\)$').hasMatch(text)) {
    negative = true;
    text = text.substring(1, text.length - 1);
  }
  text = text
      .replaceAll(RegExp(r'৳|টাকা|bdt|tk\.?|taka', caseSensitive: false), '')
      .replaceAll(RegExp(r'/-\s*$'), '')
      .replaceAll(RegExp(r'[,\s_]'), '');
  if (text.startsWith('-')) {
    negative = !negative;
    text = text.substring(1);
  } else if (text.startsWith('+')) {
    text = text.substring(1);
  }
  if (!RegExp(r'^([0-9]+\.?[0-9]*|\.[0-9]+)$').hasMatch(text)) return null;
  if (text.endsWith('.')) text = text.substring(0, text.length - 1);
  final amount = num.parse(text);
  return negative && amount != 0 ? -amount : amount;
}

/// Spells a whole number: 1234567 becomes
/// `Twelve Lakh Thirty-Four Thousand Five Hundred Sixty-Seven`.
String numberToWords(int number, {TakaLang lang = TakaLang.en}) {
  final words = _integerWords(BigInt.from(number).abs(), lang);
  return number < 0 ? '${_wordsOf(lang).minus} $words' : words;
}

/// Spells an amount, rounded to the paisa: 500.5 becomes `Five Hundred Taka and Fifty Paisa`.
///
/// With [only] it ends in `Only` or `মাত্র`, as on a cheque.
String takaInWords(num amount, {TakaLang lang = TakaLang.en, bool only = false}) {
  final words = _wordsOf(lang);
  final rounded = Decimal.from(amount).round(2);
  final parts = rounded.digits.split('.');
  final taka = BigInt.parse(parts[0]), paisa = int.parse(parts[1]);
  final and = lang == TakaLang.en ? 'and ' : '';
  return [
    if (rounded.isNegative) words.minus,
    if (taka > BigInt.zero || paisa == 0) '${_integerWords(taka, lang)} ${words.taka}',
    if (paisa > 0) '${taka > BigInt.zero ? and : ''}${_small(paisa, lang)} ${words.paisa}',
    if (only) words.only,
  ].join(' ');
}

/// A short form: 1250000 becomes `12.5 Lakh`, or `১২.৫ লক্ষ` in Bangla.
String compactTaka(num amount, {TakaLang lang = TakaLang.en, int maxDecimals = 2}) {
  RangeError.checkValueInInterval(maxDecimals, 0, 20, 'maxDecimals');
  final words = _wordsOf(lang);
  final value = Decimal.from(amount);
  final size = amount.abs();
  final (unit, zeros) = size >= 10000000
      ? (' ${words.crore}', 7)
      : size >= 100000
          ? (' ${words.lakh}', 5)
          : size >= 1000
              ? (' ${words.thousand}', 3)
              : ('', 0);
  final rounded = value.shift(zeros).round(maxDecimals);
  var text = _grouped(rounded);
  if (text.contains('.')) text = text.replaceFirst(RegExp(r'\.?0+$'), '');
  text = '${rounded.isNegative ? '-' : ''}$text$unit';
  return lang == TakaLang.bn ? toBanglaDigits(text) : text;
}
