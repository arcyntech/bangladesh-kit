# bangladesh_geo

Places of Bangladesh for Flutter and Dart: divisions, districts, upazilas, thanas, city corporations, metropolitan areas, municipalities, unions and postcodes, with English and Bangla names. The lookups accept old and Banglish spellings.

Pure Dart with no dependencies. It works offline and on every platform Flutter supports.

## Install

```bash
flutter pub add bangladesh_geo
```

```dart
import 'package:bangladesh_geo/bangladesh_geo.dart';
```

## Usage

```dart
findDistrict('Comilla')?.id;            // cumilla
findUpazila('Shavar')?.id;              // dhaka-savar
findUpazila('Kaliganj');                // null, four districts have one
findUpazila('Kaliganj', district: 'Gazipur')?.id; // gazipur-kaliganj
findCityCorporation('DNCC')?.name;      // Dhaka North
findMunicipality('সাভার পৌরসভা')?.id;    // dhaka-savar
findUnion('Ashulia, Savar')?.id;        // dhaka-savar-ashulia
findPostcode('Dhaka-১৩৪০')?.office;      // Savar

searchAreas('Uttara, Dhaka').map((match) => match.place.name); // Uttara East, Uttara West
```

For an address form, fill one dropdown from the one before it:

```dart
districts(division: 'dhaka');
upazilas(district: 'gazipur');
unions(upazila: 'gazipur-kaliganj');
```

Store the `id`. It stays the same whichever spelling the customer used. The `find` functions return null when nothing matches, and also when more than one place does. A district or upazila that is not known throws an `ArgumentError`.

Where the data comes from, and what is checked, is described in the [`bangladesh-geo` README](https://github.com/arcyntech/bangladesh-kit/tree/main/packages/bangladesh-geo#data). Wards and neighbourhoods are not included.

## Other packages

- [`bd_bdt`](https://pub.dev/packages/bd_bdt): Taka and Bangla digits
- [`bd_phone`](https://pub.dev/packages/bd_phone): mobile numbers
- [`bangladesh_kit`](https://pub.dev/packages/bangladesh_kit): all three libraries in one
- [`bangladesh_mcp`](https://pub.dev/packages/bangladesh_mcp): an MCP server for AI assistants

The same package is on npm, PyPI and Maven Central under the name `bangladesh-geo`. A test checks that they all give the same answers.

## License

MIT © 2026 [Arcyn Tech](https://arcyntech.com)
