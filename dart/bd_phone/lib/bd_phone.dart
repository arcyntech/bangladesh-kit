/// Bangladeshi mobile numbers: check, normalize, format and mask them.
library;

final _valid = RegExp(r'^01[3-9][0-9]{8}$');

// Digits with spaces, dashes, dots and brackets between them, and one + before the first digit.
const _separators =
    r'\t-\r \u00a0\u2000-\u2015\u2028-\u202f\u205f-\u2069\u2212\u3000\ufeff().\[\]-';
final _written = RegExp('^[$_separators]*(?:\\+[$_separators]*)?[0-9][0-9$_separators]*\$');

const _operators = {
  '013': 'Grameenphone',
  '014': 'Banglalink',
  '015': 'Teletalk',
  '016': 'Robi', // Formerly Airtel, merged into Robi.
  '017': 'Grameenphone',
  '018': 'Robi',
  '019': 'Banglalink',
};

/// The 11 digits of a number written in any common way: `+880 1712-345678` and `০১৭১২৩৪৫৬৭৮`
/// both give `01712345678`. Null when it cannot be a mobile number,
/// or has letters or other characters in it.
///
/// This looks only at the shape. [isValidPhone] also checks the operator prefix.
String? normalizePhone(String? input) {
  if (input == null) return null;
  var digits = _englishDigits(input);
  if (!_written.hasMatch(digits)) return null;
  digits = digits.replaceAll(RegExp('[^0-9]'), '');
  if (digits.startsWith('00')) digits = digits.substring(2);
  if (digits.length == 13 && digits.startsWith('880')) {
    digits = digits.substring(3);
  } else if (digits.length == 12 && digits.startsWith('88')) {
    digits = digits.substring(2);
  }
  if (digits.length == 10 && digits.startsWith('1')) digits = '0$digits';
  return RegExp(r'^01[0-9]{9}$').hasMatch(digits) ? digits : null;
}

String? _validOrNull(String? input) {
  final number = normalizePhone(input);
  return number != null && _valid.hasMatch(number) ? number : null;
}

/// Whether [input] is a Bangladeshi mobile number.
bool isValidPhone(String? input) => _validOrNull(input) != null;

/// `+8801712345678`, or null when the number is not valid.
String? phoneToE164(String? input) {
  final number = _validOrNull(input);
  return number == null ? null : '+88$number';
}

/// The operator that owns the prefix, such as `Grameenphone`, or null when the number is not valid.
///
/// A number can move to another operator and keep its prefix, so this is not a live lookup.
String? phoneOperator(String? input) => _operators[_validOrNull(input)?.substring(0, 3)];

/// `01712-345678`, or `+880 1712-345678` when [international] is true. Null when not valid.
String? formatPhone(String? input, {bool international = false}) {
  final number = _validOrNull(input);
  if (number == null) return null;
  final start = number.substring(0, 5), end = number.substring(5);
  return international ? '+880 ${start.substring(1)}-$end' : '$start-$end';
}

/// Hides the middle digits: `017*****678`. Null when the number is not valid.
String? maskPhone(String? input, {int visibleStart = 3, int visibleEnd = 3, String char = '*'}) {
  if (visibleStart < 0 || visibleEnd < 0 || visibleStart + visibleEnd > 11) {
    throw ArgumentError('visibleStart and visibleEnd must be 0 or more and at most 11 together');
  }
  final number = _validOrNull(input);
  if (number == null) return null;
  final hidden = 11 - visibleStart - visibleEnd;
  return number.substring(0, visibleStart) + char * hidden + number.substring(11 - visibleEnd);
}

String _englishDigits(String text) =>
    text.replaceAllMapped(RegExp('[০-৯]'), (m) => String.fromCharCode(m[0]!.codeUnitAt(0) - 0x9b6));
