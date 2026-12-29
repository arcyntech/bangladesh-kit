import 'data/postcodes.dart';
import 'districts.dart';
import 'match.dart';
import 'places.dart';
import 'rows.dart';

final List<Postcode> _postcodes = List.unmodifiable(<Postcode>[
  for (final (d, f) in rows(postcodesData)) Postcode.internal(f[0], f[1], f[2], d),
]..sort((a, b) => a.code.compareTo(b.code)));

final _byCode = {for (final p in _postcodes) p.code: p};
final _keys = {
  for (final p in _postcodes) p: [key(p.office), key(p.bn)],
};
final _heard = _keys.map((p, keys) => MapEntry(p, keys.map(sound).toList()));

/// Every postcode, or those of one [district] (id or name).
///
/// Throws an [ArgumentError] for an unknown district.
List<Postcode> postcodes({String? district}) {
  final id = districtId(district);
  return [
    for (final p in _postcodes)
      if (id == null || p.districtId == id) p,
  ];
}

/// Looks up a code: `1207`, `১২০৭` or `Dhaka-1207`. Null when it is not in the list.
Postcode? findPostcode(String? value) {
  final codes = RegExp('[0-9]+').allMatches(_englishDigits(value ?? '')).toList();
  return codes.length == 1 ? _byCode[codes.single[0]] : null;
}

/// Searches by the name of the post office or by the first digits of the code. Best match first.
List<Postcode> searchPostcodes(String? query, {String? district, int limit = 20}) {
  final list = postcodes(district: district);
  final q = key(_englishDigits(query ?? ''));
  if (q.isEmpty) return [];
  if (RegExp(r'^[0-9]+$').hasMatch(q)) {
    return list.where((p) => p.code.startsWith(q)).take(limit).toList();
  }
  final s = sound(q);
  int rank(Postcode p) {
    final keys = _keys[p]!, heard = _heard[p]!;
    if (keys.contains(q)) return 0;
    if (heard.contains(s)) return 1;
    if (keys.any((k) => k.startsWith(q))) return 2;
    if (keys.any((k) => k.contains(q))) return 3;
    return s.length >= 4 && heard.any((k) => k.startsWith(s)) ? 4 : 5;
  }

  final ranks = {for (final p in list) p: rank(p)};
  // The list is sorted by code, so every rank stays in that order.
  return [
    for (var r = 0; r < 5; r++) ...list.where((p) => ranks[p] == r),
  ].take(limit).toList();
}

String _englishDigits(String text) =>
    text.replaceAllMapped(RegExp('[০-৯]'), (m) => String.fromCharCode(m[0]!.codeUnitAt(0) - 0x9b6));
