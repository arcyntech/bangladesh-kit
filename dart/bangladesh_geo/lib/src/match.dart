import 'dart:math';

/// Unicode NFC for Bangla: one way to write য়, ড়, ঢ়, ো and ৌ.
String nfc(String text) => text
    .replaceAll('\u09dc', '\u09a1\u09bc')
    .replaceAll('\u09dd', '\u09a2\u09bc')
    .replaceAll('\u09df', '\u09af\u09bc')
    .replaceAll('\u09cd\u09bc', '\u09bc\u09cd')
    .replaceAll('\u09c7\u09be', '\u09cb')
    .replaceAll('\u09c7\u09d7', '\u09cc');

final _kindEn =
    RegExp(r'\b(up[ao]?[zj][ie]ll?a|thana|ps|police station|model|district|zila|zilla)\b');
final _kindBn = RegExp('(উপজেলা|থানা|মডেল|জেলা)');
final _punctuation = RegExp(r"[\s'’`.\-_,()/]");

/// Lower case, without spaces, punctuation and words like "upazila" or "থানা".
String key(String text) => nfc(text)
    .toLowerCase()
    .replaceAll(_kindEn, '')
    .replaceAll(_kindBn, '')
    .replaceAll(_punctuation, '');

// Letters that people swap when they write Bangla names in English letters (Shavar, Savar), and
// Bangla letters that sound the same.
final _sounds = [
  (RegExp('ph'), 'f'),
  (RegExp('([bcdgjkst])h+'), null),
  (RegExp('v|w(?=[aeiou])'), 'b'),
  (RegExp('z'), 'j'),
  (RegExp('q|ck'), 'k'),
  (RegExp('x'), 'ks'),
  (RegExp('oo|ou'), 'u'),
  (RegExp('ee|ie|y'), 'i'),
  (RegExp('o'), 'a'),
  (RegExp('e'), 'i'),
  (RegExp(r'h$'), ''),
  (RegExp('ঁ|্|\u200c|\u200d'), ''),
  (RegExp('ী'), 'ি'),
  (RegExp('ূ'), 'ু'),
  (RegExp('ণ'), 'ন'),
  (RegExp('[শষ]'), 'স'),
  (RegExp('ড\u09bc|ঢ\u09bc'), 'র'),
  (RegExp('ং'), 'ঙ'),
  (RegExp('ঙগ'), 'ঙ'),
  (RegExp(r'([^0-9])\1+'), null),
];

/// What a key sounds like, so that spellings of one name come out the same.
String sound(String key) => _sounds.fold(key, (text, rule) {
      final (from, to) = rule;
      return to == null ? text.replaceAllMapped(from, (m) => m[1]!) : text.replaceAll(from, to);
    });

/// The number of letters to add, remove or change to get from [a] to [b].
int distance(String a, String b) {
  final row = List.generate(b.length + 1, (i) => i);
  for (var i = 1; i <= a.length; i++) {
    var diagonal = row[0];
    row[0] = i;
    for (var j = 1; j <= b.length; j++) {
      final above = row[j];
      final change = diagonal + (a.codeUnitAt(i - 1) == b.codeUnitAt(j - 1) ? 0 : 1);
      row[j] = min(min(above, row[j - 1]) + 1, change);
      diagonal = above;
    }
  }
  return row[b.length];
}
