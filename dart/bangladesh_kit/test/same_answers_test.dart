@TestOn('vm')
library;

import 'dart:convert';
import 'dart:io';

import 'package:bangladesh_kit/bangladesh_kit.dart';
import 'package:test/test.dart';

const _script = '../../scripts/mobile_cases.mjs';

String _place(Place p, [List<String?> more = const []]) =>
    [p.id, p.name, p.bn, ...more.map((v) => v ?? '-'), p.aliases.join(',')].join('|');

String _score(double score) => score == 0.5 ? '0.5' : '${score.toInt()}';

String _matches(List<PlaceMatch<Place>> list) =>
    list.map((m) => '${m.place.id}=${_score(m.score)}').join(' ');

String _ids(Iterable<Place> list) => list.map((p) => p.id).join(' ');

final Map<String, Object? Function(List<String>)> _functions = {
  'districtsOf': (a) => _ids(districts(division: a[0])),
  'divisionOf': (a) => divisionOf(a[0])?.id,
  'inDistrict': (a) => [
        upazilas(district: a[0]),
        thanas(district: a[0]),
        cityCorporations(district: a[0]),
        metros(district: a[0]),
        municipalities(district: a[0]),
        postcodes(district: a[0]),
        unions(district: a[0]),
      ].map((list) => list.length).join(' '),
  'unionsOf': (a) => unions(upazila: a[0]).length,
  'metroThanas': (a) => _ids(metroThanas(a[0])),
  'findDivision': (a) => findDivision(a[0])?.id,
  'findDistrict': (a) => findDistrict(a[0])?.id,
  'searchDistricts': (a) => _matches(searchDistricts(a[0])),
  'findUpazila': (a) => findUpazila(a[0])?.id,
  'findThana': (a) => findThana(a[0])?.id,
  'findThanaIn': (a) => findThana(a[0], district: a[1])?.id,
  'searchAreas': (a) => _matches(searchAreas(a[0])),
  'findCityCorporation': (a) => findCityCorporation(a[0])?.id,
  'findMetro': (a) => findMetro(a[0])?.id,
  'findMunicipality': (a) => findMunicipality(a[0])?.id,
  'searchCities': (a) => _matches(searchCities(a[0])),
  'findPostcode': (a) => findPostcode(a[0])?.code,
  'searchPostcodes': (a) => searchPostcodes(a[0]).map((p) => p.code).join(' '),
  'findUnion': (a) => findUnion(a[0])?.id,
  'findUnionIn': (a) => findUnion(a[0], district: a[1])?.id,
  'searchUnions': (a) => _ids(searchUnions(a[0])),
  'normalizePhone': (a) => normalizePhone(a[0]),
  'phoneToE164': (a) => phoneToE164(a[0]),
  'phoneOperator': (a) => phoneOperator(a[0]),
  'formatPhone': (a) => formatPhone(a[0]),
  'formatPhoneInternational': (a) => formatPhone(a[0], international: true),
  'maskPhone': (a) => maskPhone(a[0]),
  'maskPhoneEnd': (a) => maskPhone(a[0], visibleStart: 0, visibleEnd: 4, char: '•'),
  'formatTaka': (a) => formatTaka(num.parse(a[0])),
  'formatTakaOptions': (a) =>
      formatTaka(num.parse(a[0]), bangla: true, decimals: 1, symbol: 'Tk', space: true),
  'formatTakaPlain': (a) => formatTaka(num.parse(a[0]), symbol: '', decimals: 0),
  'formatNumber': (a) => formatNumber(num.parse(a[0]), decimals: 3),
  'numberToWords': (a) => numberToWords(int.parse(a[0])),
  'numberToWordsBn': (a) => numberToWords(int.parse(a[0]), lang: TakaLang.bn),
  'takaInWords': (a) => takaInWords(num.parse(a[0])),
  'takaInWordsBn': (a) => takaInWords(num.parse(a[0]), lang: TakaLang.bn, only: true),
  'compactTaka': (a) => compactTaka(num.parse(a[0])),
  'compactTakaBn': (a) => compactTaka(num.parse(a[0]), lang: TakaLang.bn, maxDecimals: 0),
  'parseTaka': (a) => parseTaka(a[0]),
};

final Map<String, List<String>> _lists = {
  'division': [for (final d in divisions()) _place(d)],
  'district': [
    for (final d in districts()) _place(d, [d.divisionId])
  ],
  'upazila': [
    for (final u in upazilas()) _place(u, [u.districtId])
  ],
  'thana': [
    for (final t in thanas()) _place(t, [t.districtId, t.upazilaId, t.metro])
  ],
  'cityCorporation': [
    for (final c in cityCorporations()) _place(c, [c.districtId, c.short])
  ],
  'metro': [
    for (final m in metros()) _place(m, [m.districtId, m.short])
  ],
  'municipality': [
    for (final m in municipalities()) _place(m, [m.districtId])
  ],
  'union': [
    for (final u in unions()) _place(u, [u.districtId, u.upazilaId])
  ],
  'postcode': [
    for (final p in postcodes()) [p.code, p.office, p.bn, p.districtId].join('|')
  ],
};

String _unescape(String text) => text.replaceAllMapped(
    RegExp(r'\\(.)'), (m) => const {'t': '\t', 'n': '\n', 'r': '\r'}[m[1]] ?? m[1]!);

void main() {
  // The script is only in the repository, not in the published package.
  final skip = File(_script).existsSync() ? null : 'needs the full repository and Node.js';

  test('the same answers and data as the JavaScript packages', () {
    final run = Process.runSync('node', [_script], stdoutEncoding: utf8);
    expect(run.exitCode, 0, reason: '${run.stderr}');
    final lists = <String, List<String>>{};
    final wrong = <String>[];
    var checked = 0;
    for (final line in const LineSplitter().convert(run.stdout as String)) {
      final [name, ...args, expected] = line.split('\t').map(_unescape).toList();
      if (_lists.containsKey(name)) {
        (lists[name] ??= []).add(expected);
        continue;
      }
      checked++;
      final actual = '${_functions[name]!(args) ?? '-'}';
      if (actual != expected) wrong.add('$name$args: $actual, not $expected');
    }
    expect(wrong, isEmpty);
    expect(checked, greaterThan(20000));
    for (final name in _lists.keys) {
      expect(_lists[name], lists[name], reason: name);
    }
  }, skip: skip, timeout: const Timeout(Duration(minutes: 3)));
}
