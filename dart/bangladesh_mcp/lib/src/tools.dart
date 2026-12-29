import 'dart:convert';

import 'package:bangladesh_geo/bangladesh_geo.dart';
import 'package:bd_bdt/bd_bdt.dart';
import 'package:bd_phone/bd_phone.dart';
import 'package:dart_mcp/server.dart';

import 'tools_data.dart';

typedef _Json = Map<String, Object?>;

/// The eight tools, the same as in the npm and PyPI packages.
final List<Tool> tools = List.unmodifiable([
  for (final tool in jsonDecode(toolsData) as List<Object?>) Tool.fromMap(tool! as _Json),
]);

/// The arguments of a call. A wrong type throws, and the client gets the message.
class _Arguments {
  _Arguments(this._values);

  final _Json _values;

  T? _typed<T>(String name, String type) => switch (_values[name]) {
    null => null,
    final T value => value,
    _ => throw ArgumentError('$name must be $type'),
  };

  String? text(String name) => _typed<String>(name, 'a string');

  String required(String name) => text(name) ?? (throw ArgumentError('$name is required'));

  bool flag(String name) => _typed<bool>(name, 'true or false') ?? false;

  int? integer(String name) {
    final value = _typed<num>(name, 'a whole number');
    if (value != null && value != value.truncate()) {
      throw ArgumentError('$name must be a whole number');
    }
    return value?.toInt();
  }

  /// A number, or an amount as text such as "৳১২,৩৪৫" or "Tk 1,000".
  num amount() {
    final value = _values['amount'];
    final amount = switch (value) {
      final num number => number,
      final String text => parseTaka(text),
      _ => null,
    };
    if (amount == null || !amount.isFinite) {
      throw ArgumentError('Not a valid amount: ${jsonEncode(value)}');
    }
    // 5.0 is written as 5, the way JavaScript does it.
    final whole = amount.abs() < 1e15 && amount == amount.truncate();
    return whole ? amount.toInt() : amount;
  }

  TakaLang lang() => switch (text('lang')) {
    null || 'en' => TakaLang.en,
    'bn' => TakaLang.bn,
    final other => throw ArgumentError('Unsupported lang "$other" (use "en" or "bn")'),
  };

  /// True or nothing for ৳, false for no sign, or another sign.
  String symbol() => switch (_values['symbol']) {
    null || true => '৳',
    false => '',
    final String symbol => symbol,
    _ => throw ArgumentError('symbol must be true, false or a string'),
  };
}

_Json _short(Place place) => {'id': place.id, 'name': place.name, 'bn': place.bn};

/// Every field of a place.
_Json? _full(Place? place) =>
    place == null
        ? null
        : {
          ..._short(place),
          ...switch (place) {
            Division() => const <String, Object?>{},
            District() => {'divisionId': place.divisionId},
            Thana() => {
              'districtId': place.districtId,
              'upazilaId': place.upazilaId,
              'metro': place.metro,
            },
            CityCorporation(:final short) || Metro(:final short) => {
              'short': short,
              'districtId': (place as DistrictPlace).districtId,
            },
            Union() => {'upazilaId': place.upazilaId, 'districtId': place.districtId},
            Upazila() || Municipality() => {'districtId': (place as DistrictPlace).districtId},
          },
          'aliases': place.aliases,
        };

_Json _postcode(Postcode p) => {
  'code': p.code,
  'office': p.office,
  'bn': p.bn,
  'districtId': p.districtId,
};

String _typeOf(Place place) => switch (place) {
  Division() => 'division',
  District() => 'district',
  Upazila() => 'upazila',
  Thana() => 'thana',
  CityCorporation() => 'cityCorporation',
  Metro() => 'metro',
  Municipality() => 'municipality',
  Union() => 'union',
};

String? _orNull(String? text) => text == null || text.isEmpty ? null : text;

_Json _takaFormat(_Arguments args) {
  final amount = args.amount();
  final bangla = args.flag('bangla');
  return {
    'amount': amount,
    'formatted': formatTaka(
      amount,
      decimals: args.integer('decimals') ?? 2,
      bangla: bangla,
      symbol: args.symbol(),
    ),
    'compact': compactTaka(amount, lang: bangla ? TakaLang.bn : TakaLang.en),
  };
}

_Json _takaInWords(_Arguments args) {
  final amount = args.amount();
  final lang = args.lang();
  return {
    'amount': amount,
    'lang': lang.name,
    'words': takaInWords(amount, lang: lang, only: args.flag('only')),
  };
}

_Json _phoneValidate(_Arguments args) {
  final phone = args.required('phone');
  return {
    'input': phone,
    'normalized': normalizePhone(phone),
    'valid': isValidPhone(phone),
    'operator': phoneOperator(phone),
    'e164': phoneToE164(phone),
    'pretty': formatPhone(phone),
  };
}

_Json _geoLookup(_Arguments args) {
  final query = args.required('query');
  final district = findDistrict(query);
  final division = findDivision(query);
  return {
    'query': query,
    'found': district != null || division != null,
    'district':
        district == null ? null : {...?_full(district), 'division': _full(divisionOf(district.id))},
    'division':
        division == null
            ? null
            : {
              ...?_full(division),
              'districts': [for (final d in districts(division: division.id)) d.name],
            },
    'matches': [
      for (final m in searchDistricts(query, limit: 10))
        {'type': _typeOf(m.place), ..._short(m.place)},
    ],
  };
}

_Json _listDistricts(_Arguments args) {
  final division = _orNull(args.text('division'));
  final list = districts(division: division);
  return {
    'count': list.length,
    'districts': [
      for (final d in list) {..._short(d), 'divisionId': d.divisionId},
    ],
    if (division == null)
      'divisions': divisions().map(_short).toList()
    else
      'division': _full(findDivision(division)),
  };
}

_Json _lookupArea(_Arguments args) {
  final query = args.required('query');
  final district = args.text('district');
  final one = <String, Place?>{
    'upazila': findUpazila(query, district: district),
    'thana': findThana(query, district: district),
    'cityCorporation': findCityCorporation(query, district: district),
    'metro': findMetro(query, district: district),
    'municipality': findMunicipality(query, district: district),
    'union': findUnion(query, district: district),
  };
  final hits = <DistrictPlace>[
    for (final m in searchAreas(query, district: district, limit: 10)) m.place,
    for (final m in searchCities(query, district: district, limit: 10)) m.place,
    ...searchUnions(query, district: district, limit: 10),
  ];
  return {
    'query': query,
    'found': one.values.any((place) => place != null),
    ...one.map((type, place) => MapEntry(type, _full(place))),
    'matches': [
      for (final place in hits)
        {
          'type': _typeOf(place),
          ..._short(place),
          'districtId': place.districtId,
          if (place is Union) 'upazilaId': place.upazilaId,
        },
    ],
  };
}

_Json _listAreas(_Arguments args) {
  final query = args.required('district');
  final district = findDistrict(query) ?? (throw ArgumentError('Unknown district: "$query"'));
  final id = district.id;
  final upazila = _orNull(args.text('upazila'));
  return {
    'district': {..._short(district), 'divisionId': district.divisionId},
    'upazilas': upazilas(district: id).map(_short).toList(),
    'thanas': [
      for (final t in thanas(district: id)) {..._short(t), 'metro': t.metro},
    ],
    'cityCorporations': [
      for (final c in cityCorporations(district: id)) {..._short(c), 'short': c.short},
    ],
    'municipalities': municipalities(district: id).map(_short).toList(),
    if (upazila != null) 'unions': unions(upazila: upazila, district: id).map(_short).toList(),
  };
}

_Json _geoPostcode(_Arguments args) {
  final query = args.required('query');
  final found = findPostcode(query);
  final matches =
      found == null ? searchPostcodes(query, district: args.text('district')) : const <Postcode>[];
  return {
    'query': query,
    'found': found != null || matches.isNotEmpty,
    'postcode': found == null ? null : _postcode(found),
    'matches': matches.map(_postcode).toList(),
  };
}

const _handlers = {
  'taka_format': _takaFormat,
  'taka_in_words': _takaInWords,
  'phone_validate': _phoneValidate,
  'geo_lookup': _geoLookup,
  'geo_list_districts': _listDistricts,
  'geo_lookup_area': _lookupArea,
  'geo_list_areas': _listAreas,
  'geo_postcode': _geoPostcode,
};

CallToolResult _failed(String message) =>
    CallToolResult(content: [TextContent(text: message)], isError: true);

/// Runs a tool. A wrong argument or an unknown tool gives a result with [CallToolResult.isError].
CallToolResult callTool(String name, [Map<String, Object?>? arguments]) {
  final handler = _handlers[name];
  if (handler == null) return _failed('Unknown tool: $name');
  try {
    final result = handler(_Arguments(arguments ?? const {}));
    final text = const JsonEncoder.withIndent('  ').convert(result);
    return CallToolResult(content: [TextContent(text: text)], structuredContent: result);
    // The libraries throw it too, for an unknown district or a wrong number of decimals.
    // ignore: avoid_catching_errors
  } on ArgumentError catch (e) {
    return _failed('Error: ${e.message}');
  }
}
