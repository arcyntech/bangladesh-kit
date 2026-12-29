import 'data/thanas.dart';
import 'data/upazilas.dart';
import 'districts.dart';
import 'lookup.dart';
import 'places.dart';
import 'rows.dart';

final List<Upazila> _upazilas = List.unmodifiable([
  for (final (d, f) in rows(upazilasData))
    Upazila.internal(areaId(d, f[0]), f[0], f[1], aliases(f[2]), d),
]);

final List<Thana> _thanas = List.unmodifiable([
  for (final (d, f) in rows(thanasData))
    Thana.internal(areaId(d, f[0]), f[0], f[1], aliases(f[4]), d, f[2].isEmpty ? null : f[2],
        f[3].isEmpty ? null : f[3]),
]);

final _upazilaIndex = Index(_upazilas);
final _thanaIndex = Index(_thanas);
final _upazilaIds = {for (final u in _upazilas) u.id};

bool _samePlace(Upazila upazila, Thana thana) =>
    upazila.id == thana.id || upazila.id == thana.upazilaId;

/// The 503 upazilas, or those of one [district] (id or name).
///
/// Throws an [ArgumentError] for an unknown district, as every function here does.
List<Upazila> upazilas({String? district}) =>
    _upazilas.where(inDistrict(districtId(district))).toList();

/// All thanas, or those of one [district].
List<Thana> thanas({String? district}) => _thanas.where(inDistrict(districtId(district))).toList();

/// Finds an upazila by an English, Bangla or Banglish name (`Savar`, `সাভার`, `Shavar`).
///
/// Null when more than one district has it. Add the district (`Kaliganj, Gazipur`) or pass
/// [district].
Upazila? findUpazila(String? query, {String? district}) {
  final keep = inDistrict(districtId(district));
  // "Tongi" is not Tongibari: Gazipur has the thanas Tongi East and Tongi West.
  return _upazilaIndex.find(query, keep,
      rival: (upazila, q) =>
          _thanas.any((t) => keep(t) && !_samePlace(upazila, t) && _thanaIndex.startsWith(t, q)));
}

/// Finds a thana. The rules are those of [findUpazila].
Thana? findThana(String? query, {String? district}) {
  final keep = inDistrict(districtId(district));
  return _thanaIndex.find(query, keep,
      rival: (thana, q) =>
          _upazilas.any((u) => keep(u) && !_samePlace(u, thana) && _upazilaIndex.startsWith(u, q)));
}

/// Searches upazilas and thanas by a part of a name. Best match first, upazilas before thanas.
///
/// A thana that is the same place as an upazila is not listed twice.
List<PlaceMatch<DistrictPlace>> searchAreas(String? query, {String? district, int limit = 20}) {
  final id = districtId(district);
  final keep = inDistrict(id);
  bool ownName(Thana thana) => !_upazilaIds.contains(thana.id);

  final results = merge([
    _upazilaIndex.search(query, keep),
    _thanaIndex.search(query, (t) => ownName(t) && keep(t)),
  ]);
  if (results.isEmpty) {
    final upazila = findUpazila(query, district: district);
    final thana = findThana(query, district: district);
    if (upazila != null) results.add(PlaceMatch.internal(upazila, 0.5));
    if (thana != null && ownName(thana)) results.add(PlaceMatch.internal(thana, 0.5));
  }
  // "Uttara, Dhaka": no area has this name, but two thanas of Dhaka start with it.
  if (results.isEmpty && id == null) {
    if (splitPlace(query ?? '') case (final name, final place)) {
      final found = findDistrict(place);
      if (found != null) return searchAreas(name, district: found.id, limit: limit);
    }
  }
  return results.take(limit).toList();
}
