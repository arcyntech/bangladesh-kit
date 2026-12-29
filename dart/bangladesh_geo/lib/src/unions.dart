import 'areas.dart';
import 'data/unions.dart';
import 'districts.dart';
import 'lookup.dart';
import 'match.dart';
import 'places.dart';
import 'rows.dart';

final List<Union> _unions = () {
  final districtOf = {for (final u in upazilas()) u.id: u.districtId};
  return List<Union>.unmodifiable([
    for (final (upazila, f) in rows(unionsData))
      Union.internal(
          '$upazila-${slug(f[0])}', f[0], f[1], aliases(f[2]), districtOf[upazila]!, upazila),
  ]);
}();

final _index = Index(_unions, withDistrict: false);

final _kind =
    RegExp('\\b(union parishad|union)\\b|(ইউনিয\u09bcন পরিষদ|ইউনিয\u09bcন)', caseSensitive: false);

String _bare(String? query) => nfc(query ?? '').replaceAll(_kind, '');

typedef _Filter = bool Function(Union);

_Filter _within(String? upazila, String? district) {
  final inDistrictId = districtId(district);
  final found = upazila == null ? null : findUpazila(upazila, district: district);
  if (upazila != null && found == null) {
    throw ArgumentError.value(upazila, 'upazila', 'is not known, or needs its district');
  }
  return (union) =>
      (inDistrictId == null || union.districtId == inDistrictId) &&
      (found == null || union.upazilaId == found.id);
}

/// What "Savar", "Savar, Dhaka" or "Dhaka" after a comma can mean, the likeliest first.
List<_Filter> _placesOf(String text) {
  final k = key(text);
  final exact = districtKeys.keys.where((id) => districtKeys[id]!.contains(k)).firstOrNull;
  final upazila = findUpazila(text);
  final district = findDistrict(text);
  return [
    if (exact != null) (union) => union.districtId == exact,
    if (upazila != null) (union) => union.upazilaId == upazila.id,
    if (district != null) (union) => union.districtId == district.id,
  ];
}

/// All unions, or those of one [upazila] or [district] (id or name).
///
/// Throws an [ArgumentError] for an unknown one, and for the name of an upazila that several
/// districts have. Pass the district too then, or the id of the upazila.
List<Union> unions({String? upazila, String? district}) =>
    _unions.where(_within(upazila, district)).toList();

/// Finds a union by an English, Bangla or Banglish name.
///
/// Many names repeat, and those give null. Add the upazila or the district (`Ashulia, Savar`) or
/// pass [upazila] or [district].
Union? findUnion(String? query, {String? upazila, String? district}) {
  final keep = _within(upazila, district);
  final split = splitPlace(query ?? '');
  if (split == null) return _index.find(_bare(query), keep);
  for (final inPlace in _placesOf(split.$2)) {
    final found = _index.find(_bare(split.$1), (union) => keep(union) && inPlace(union));
    if (found != null) return found;
  }
  return null;
}

/// Searches unions by a part of a name, best match first. `Rampur, Cumilla` looks in one district.
List<Union> searchUnions(String? query, {String? upazila, String? district, int limit = 20}) {
  final keep = _within(upazila, district);
  final split = splitPlace(query ?? '');
  final filters = split == null ? <_Filter>[(_) => true] : _placesOf(split.$2);
  for (final inPlace in filters) {
    final results = _index.search(
        _bare(split == null ? query : split.$1), (union) => keep(union) && inPlace(union));
    if (results.isNotEmpty) return [for (final m in results.take(limit)) m.place];
  }
  final found = findUnion(query, upazila: upazila, district: district);
  return [if (found != null) found].take(limit).toList();
}
