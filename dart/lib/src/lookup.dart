import 'dart:math';

import 'districts.dart';
import 'match.dart';
import 'places.dart';

/// The keys of the names of every district, without its id.
final Map<String, List<String>> districtKeys = {
  for (final d in districts()) d.id: [d.name, d.bn, ...d.aliases].map(key).toList(),
};

/// The order of two places by name.
int byName(Place a, Place b) => a.name.toLowerCase().compareTo(b.name.toLowerCase());

/// Every key of every place, worked out once.
class Index<T extends DistrictPlace> {
  /// Set [withDistrict] to false when a name together with its district is not a key.
  Index(this.places, {bool withDistrict = true}) {
    for (final place in places) {
      final short = switch (place) {
        CityCorporation(:final short) || Metro(:final short) => [short],
        _ => const <String>[],
      };
      final own = {
        ...[place.name, place.bn, ...short, ...place.aliases].map(key)
      }.toList();
      _keys[place] = own;
      _heard[place] = own.map(sound).toList();
      // "Kaliganj, Gazipur" and "Gazipur Kaliganj" both say which Kaliganj is meant.
      final near = withDistrict ? districtKeys[place.districtId]! : const <String>[];
      final all = [
        key(place.id),
        ...own,
        for (final k in own)
          for (final d in near) ...[k + d, d + k],
      ];
      for (final k in all) {
        (_names[k] ??= {}).add(place);
        (_sounds[sound(k)] ??= {}).add(place);
      }
    }
  }

  /// The places in their own order.
  final List<T> places;
  final _names = <String, Set<T>>{};
  final _sounds = <String, Set<T>>{};
  final _keys = <T, List<String>>{};
  final _heard = <T, List<String>>{};

  /// Whether a name of [place] starts with [q].
  bool startsWith(T place, String q) => _keys[place]!.any((k) => k.startsWith(q));

  /// The exact name, then a spelling that sounds the same, then a unique start of a name, then the
  /// closest typo. [keep] limits the places. [rival] says that the start could mean something else.
  T? find(String? query, bool Function(T) keep, {bool Function(T, String)? rival}) {
    final q = key(query ?? '');
    if (q.isEmpty) return null;
    for (final known in [_names[q], _sounds[sound(q)]]) {
      final found = [...?known?.where(keep)];
      if (found.isNotEmpty) return found.length == 1 ? found.single : null;
    }

    final kept = places.where(keep).toList();
    if (q.length >= 3) {
      final prefixed = kept.where((p) => startsWith(p, q)).toList();
      if (prefixed.isNotEmpty) {
        final only = prefixed.length == 1 && !(rival?.call(prefixed.single, q) ?? false);
        return only ? prefixed.single : null;
      }
    }
    if (q.length >= 5) {
      final most = q.length >= 8 ? 2 : 1;
      var best = most;
      final closest = <T>{};
      for (final place in kept) {
        for (final k in _keys[place]!) {
          if ((k.length - q.length).abs() > most) continue;
          final d = distance(q, k);
          if (d < best) closest.clear();
          if (d <= best) {
            best = min(best, d);
            closest.add(place);
          }
        }
      }
      if (closest.length == 1) return closest.single;
    }
    return null;
  }

  /// Every place that matches, best first and then by name.
  List<PlaceMatch<T>> search(String? query, bool Function(T) keep) {
    final q = key(query ?? '');
    if (q.isEmpty) return [];
    final s = sound(q);
    double score(T place) {
      final keys = _keys[place]!;
      if (_names[q]?.contains(place) ?? false) return 3;
      if (keys.any((k) => k.startsWith(q))) return 2;
      if (keys.any((k) => k.contains(q))) return 1;
      return s.length >= 4 && _heard[place]!.any((k) => k.startsWith(s)) ? 0.5 : 0;
    }

    return [
      for (final place in places)
        if (keep(place))
          if (score(place) case final found when found > 0) PlaceMatch.internal(place, found),
    ]..sort((a, b) {
        if (a.score != b.score) return b.score.compareTo(a.score);
        final names = byName(a.place, b.place);
        return names != 0 ? names : a.place.id.compareTo(b.place.id);
      });
  }
}

/// Puts results of several kinds together: best first, and the kinds in the order given.
List<PlaceMatch<DistrictPlace>> merge(List<List<PlaceMatch<DistrictPlace>>> kinds) => [
      for (final score in const [3.0, 2.0, 1.0, 0.5])
        for (final kind in kinds) ...kind.where((m) => m.score == score),
    ];

/// The filter for places in one district.
bool Function(DistrictPlace) inDistrict(String? id) =>
    (place) => id == null || place.districtId == id;

/// Splits "Uttara, Dhaka" into the name and what follows the first comma.
(String, String)? splitPlace(String query) {
  final comma = query.indexOf(',');
  return comma < 0 ? null : (query.substring(0, comma), query.substring(comma + 1));
}
