/// A place with an English and a Bangla name.
sealed class Place {
  const Place._(this.id, this.name, this.bn, this.aliases);

  /// A stable id in English letters, such as `dhaka-savar`. Store this one, names can change.
  final String id;

  /// The English name.
  final String name;

  /// The Bangla name.
  final String bn;

  /// Other spellings that the lookups know.
  final List<String> aliases;

  @override
  String toString() => '$runtimeType($id)';
}

/// One of the 8 divisions.
final class Division extends Place {
  /// Only this package makes divisions.
  const Division.internal(super.id, super.name, super.bn, super.aliases) : super._();
}

/// One of the 64 districts.
final class District extends Place {
  /// Only this package makes districts.
  const District.internal(super.id, super.name, super.bn, super.aliases, this.divisionId)
      : super._();

  /// The id of its division.
  final String divisionId;
}

/// A place inside a district.
sealed class DistrictPlace extends Place {
  const DistrictPlace._(super.id, super.name, super.bn, super.aliases, this.districtId) : super._();

  /// The id of its district.
  final String districtId;
}

/// One of the 503 upazilas.
final class Upazila extends DistrictPlace {
  /// Only this package makes upazilas.
  const Upazila.internal(super.id, super.name, super.bn, super.aliases, super.districtId)
      : super._();
}

/// The area of a police station.
final class Thana extends DistrictPlace {
  /// Only this package makes thanas.
  const Thana.internal(
      super.id, super.name, super.bn, super.aliases, super.districtId, this.upazilaId, this.metro)
      : super._();

  /// The id of the upazila it is in, or null in a city.
  final String? upazilaId;

  /// The short name of the metropolitan police it belongs to, such as `DMP`, or null.
  final String? metro;
}

/// One of the 13 city corporations. [name] leaves out "City Corporation".
final class CityCorporation extends DistrictPlace {
  /// Only this package makes city corporations.
  const CityCorporation.internal(
      super.id, super.name, super.bn, super.aliases, super.districtId, this.short)
      : super._();

  /// A short name, such as `DNCC`.
  final String short;
}

/// One of the 8 cities with their own police.
final class Metro extends DistrictPlace {
  /// Only this package makes metropolitan areas.
  const Metro.internal(super.id, super.name, super.bn, super.aliases, super.districtId, this.short)
      : super._();

  /// The short name of its police, such as `DMP`. The same as [Thana.metro].
  final String short;
}

/// A municipality (pourashava).
final class Municipality extends DistrictPlace {
  /// Only this package makes municipalities.
  const Municipality.internal(super.id, super.name, super.bn, super.aliases, super.districtId)
      : super._();
}

/// A union, the smallest unit outside the cities.
final class Union extends DistrictPlace {
  /// Only this package makes unions.
  const Union.internal(
      super.id, super.name, super.bn, super.aliases, super.districtId, this.upazilaId)
      : super._();

  /// The id of its upazila.
  final String upazilaId;
}

/// A post office and its code.
final class Postcode {
  /// Only this package makes postcodes.
  const Postcode.internal(this.code, this.office, this.bn, this.districtId);

  /// Four digits, such as `1207`.
  final String code;

  /// The English name of the post office.
  final String office;

  /// The Bangla name of the post office.
  final String bn;

  /// The id of its district.
  final String districtId;

  @override
  String toString() => 'Postcode($code)';
}

/// A search result.
final class PlaceMatch<T extends Place> {
  /// Only this package makes search results.
  const PlaceMatch.internal(this.place, this.score);

  /// The place that was found.
  final T place;

  /// 3 for the exact name, 2 for its start, 1 for a part of it, 0.5 for a near miss.
  final double score;

  @override
  String toString() => 'PlaceMatch($place, $score)';
}
