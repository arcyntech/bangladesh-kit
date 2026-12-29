import 'areas.dart';
import 'data/city_corporations.dart';
import 'data/metros.dart';
import 'data/municipalities.dart';
import 'districts.dart';
import 'lookup.dart';
import 'match.dart';
import 'places.dart';
import 'rows.dart';

final List<CityCorporation> _corporations = List.unmodifiable([
  for (final (_, f) in rows(cityCorporationsData))
    CityCorporation.internal(f[0], f[1], f[2], aliases(f[5]), f[3], f[4]),
]);

final List<Metro> _metros = List.unmodifiable([
  for (final (_, f) in rows(metrosData))
    Metro.internal(f[0], f[1], f[2], aliases(f[5]), f[3], f[4]),
]);

final List<Municipality> _municipalities = List.unmodifiable([
  for (final (d, f) in rows(municipalitiesData))
    Municipality.internal('$d-${slug(f[0])}', f[0], f[1], aliases(f[2]), d),
]);

final _corporationIndex = Index(_corporations);
final _metroIndex = Index(_metros);
final _municipalityIndex = Index(_municipalities);

// Words that say what kind of place it is. The name is what is left.
final _kindEn = RegExp(
    r'\b(city corporation|municipality|municipal|p[aou]{1,2}r[aou]?s+h?[ao](v|bh)[ao]'
    r'|metropolitan police|metropolitan area|metropolitan|metro|city)\b',
    caseSensitive: false);
final _kindBn = RegExp('(সিটি কর্পোরেশন|সিটি করপোরেশন|সিটি|পৌরসভা|মেট্রোপলিটন পুলিশ'
    '|মেট্রোপলিটন এলাকা|মেট্রোপলিটন|মহানগর)');

String _bare(String? query) => nfc(query ?? '').replaceAll(_kindEn, '').replaceAll(_kindBn, '');

/// The 13 city corporations, or those of one [district] (id or name).
///
/// Throws an [ArgumentError] for an unknown district, as every function here does.
List<CityCorporation> cityCorporations({String? district}) =>
    _corporations.where(inDistrict(districtId(district))).toList();

/// The 8 metropolitan areas, or that of one [district].
List<Metro> metros({String? district}) => _metros.where(inDistrict(districtId(district))).toList();

/// All municipalities (pourashavas), or those of one [district].
List<Municipality> municipalities({String? district}) =>
    _municipalities.where(inDistrict(districtId(district))).toList();

/// Finds a city corporation by its name or short name (`DNCC`).
///
/// Dhaka has two, so `Dhaka` gives null.
CityCorporation? findCityCorporation(String? query, {String? district}) =>
    _corporationIndex.find(_bare(query), inDistrict(districtId(district)));

/// Finds a metropolitan area by its name or the short name of its police (`DMP`).
Metro? findMetro(String? query, {String? district}) =>
    _metroIndex.find(_bare(query), inDistrict(districtId(district)));

/// Finds a municipality. Null when more than one district has one of that name.
Municipality? findMunicipality(String? query, {String? district}) =>
    _municipalityIndex.find(_bare(query), inDistrict(districtId(district)));

/// The thanas of a metropolitan area. Throws an [ArgumentError] for an unknown one.
List<Thana> metroThanas(String metro) {
  final found = findMetro(metro);
  if (found == null) throw ArgumentError.value(metro, 'metro', 'is not known');
  return thanas().where((t) => t.metro == found.short).toList();
}

/// Searches city corporations, metropolitan areas and municipalities. Best match first.
List<PlaceMatch<DistrictPlace>> searchCities(String? query, {String? district, int limit = 20}) {
  final id = districtId(district);
  final keep = inDistrict(id);
  final name = _bare(query);
  final results = merge([
    _corporationIndex.search(name, keep),
    _metroIndex.search(name, keep),
    _municipalityIndex.search(name, keep),
  ]);
  if (results.isEmpty) {
    for (final place in [
      findCityCorporation(query, district: district),
      findMetro(query, district: district),
      findMunicipality(query, district: district),
    ]) {
      if (place != null) results.add(PlaceMatch.internal(place, 0.5));
    }
  }
  if (results.isEmpty && id == null) {
    if (splitPlace(query ?? '') case (final name, final place)) {
      final found = findDistrict(place);
      if (found != null) return searchCities(name, district: found.id, limit: limit);
    }
  }
  return results.take(limit).toList();
}
