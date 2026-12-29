import 'dart:math';

import 'data/districts.dart';
import 'data/divisions.dart';
import 'match.dart' show distance, nfc;
import 'places.dart';
import 'rows.dart';

final List<Division> _divisions = List.unmodifiable([
  for (final (_, f) in rows(divisionsData)) Division.internal(f[0], f[1], f[2], aliases(f[3])),
]);

final List<District> _districts = List.unmodifiable([
  for (final (division, f) in rows(districtsData))
    District.internal(f[0], f[1], f[2], aliases(f[3]), division),
]);

final _kindEn = RegExp(r'\b(district|zila|zilla|division)\b');
final _kindBn = RegExp('(জেলা|বিভাগ)');
final _punctuation = RegExp(r"[\s'’`.\-_,()]");

String _key(String text) => nfc(text)
    .toLowerCase()
    .replaceAll(_kindEn, '')
    .replaceAll(_kindBn, '')
    .replaceAll(_punctuation, '');

Map<T, List<String>> _keysOf<T extends Place>(List<T> places) => {
      for (final p in places) p: [p.id, p.name, p.bn, ...p.aliases].map(_key).toList(),
    };

final _divisionKeys = _keysOf(_divisions);
final _districtKeys = _keysOf(_districts);

/// The exact name, then a unique start of a name, then the closest typo.
T? _find<T extends Place>(String? query, Map<T, List<String>> keys) {
  final q = _key(query ?? '');
  if (q.isEmpty) return null;
  for (final MapEntry(key: place, value: own) in keys.entries) {
    if (own.contains(q)) return place;
  }
  if (q.length >= 3) {
    final prefixed = [
      for (final MapEntry(key: place, value: own) in keys.entries)
        if (own.any((k) => k.startsWith(q))) place,
    ];
    if (prefixed.length == 1) return prefixed.single;
  }
  if (q.length >= 4) {
    final distances =
        keys.map((place, own) => MapEntry(place, own.map((k) => distance(q, k)).reduce(min)));
    final best = distances.values.reduce(min);
    final closest = distances.keys.where((place) => distances[place] == best);
    if (best <= (q.length >= 8 ? 2 : 1) && closest.length == 1) return closest.single;
  }
  return null;
}

/// The 8 divisions.
List<Division> divisions() => _divisions;

/// The 64 districts, or those of one [division] (id or name).
///
/// Throws an [ArgumentError] for an unknown division.
List<District> districts({String? division}) {
  if (division == null) return _districts;
  final found = findDivision(division);
  if (found == null) throw ArgumentError.value(division, 'division', 'is not known');
  return [
    for (final d in _districts)
      if (d.divisionId == found.id) d,
  ];
}

/// Finds a division by its id or by an English or Bangla name, also with a small typo.
Division? findDivision(String? query) => _find(query, _divisionKeys);

/// Finds a district by its id or by an English or Bangla name, also with an old spelling
/// (`Chittagong`) or a small typo.
District? findDistrict(String? query) => _find(query, _districtKeys);

/// The division of a [district] (id or name), or null when the district is not known.
Division? divisionOf(String? district) {
  final id = findDistrict(district)?.divisionId;
  return id == null ? null : _divisions.firstWhere((d) => d.id == id);
}

/// Searches divisions and districts by a part of any name. Best match first, divisions before
/// districts.
List<PlaceMatch<Place>> searchDistricts(String? query, {int limit = 20}) {
  final q = _key(query ?? '');
  if (q.isEmpty) return [];
  double score(List<String> keys) => keys.contains(q)
      ? 3
      : keys.any((k) => k.startsWith(q))
          ? 2
          : keys.any((k) => k.contains(q))
              ? 1
              : 0;
  final results = [
    for (final MapEntry(key: place, value: keys)
        in <Place, List<String>>{..._divisionKeys, ..._districtKeys}.entries)
      if (score(keys) > 0) PlaceMatch<Place>.internal(place, score(keys)),
  ];
  results.sort((a, b) {
    if (a.score != b.score) return b.score.compareTo(a.score);
    if ((a.place is Division) != (b.place is Division)) return a.place is Division ? -1 : 1;
    return a.place.name.toLowerCase().compareTo(b.place.name.toLowerCase());
  });
  if (results.isEmpty) {
    final near = findDistrict(query);
    if (near != null) results.add(PlaceMatch.internal(near, 0.5));
  }
  return results.take(limit).toList();
}

/// The id of a district given by the user of a function, or null for none.
String? districtId(String? district) {
  if (district == null) return null;
  final found = findDistrict(district);
  if (found == null) throw ArgumentError.value(district, 'district', 'is not known');
  return found.id;
}
