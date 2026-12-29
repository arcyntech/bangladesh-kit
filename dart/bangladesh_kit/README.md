# bangladesh_kit

Taka amounts, mobile numbers and places of Bangladesh for Flutter and Dart. It reads whatever people type, in English, Bangla or Banglish, and gives you one value to store.

- **Taka:** lakh and crore grouping, Bangla digits, parsing, and amounts in words in English and Bangla.
- **Mobile numbers:** normalize, check, format and mask them, and see the operator.
- **Places:** divisions, districts, upazilas, thanas, city corporations, metropolitan areas, municipalities, unions and postcodes, with English and Bangla names.

Pure Dart, with no dependencies outside this project. It works offline and on every platform Flutter supports.

## Install

```bash
flutter pub add bangladesh_kit
```

```dart
import 'package:bangladesh_kit/bangladesh_kit.dart';
```

To import one part, use `taka.dart`, `phone.dart` or `geo.dart`. Each part is also a package of its own:

- [`bd_bdt`](https://pub.dev/packages/bd_bdt): Taka and Bangla digits
- [`bd_phone`](https://pub.dev/packages/bd_phone): mobile numbers
- [`bangladesh_geo`](https://pub.dev/packages/bangladesh_geo): places and postcodes
- [`bangladesh_mcp`](https://pub.dev/packages/bangladesh_mcp): an MCP server for AI assistants

## Taka

```dart
formatTaka(1234567.5);                  // ৳12,34,567.50
formatTaka(1234567.5, bangla: true);    // ৳১২,৩৪,৫৬৭.৫০
formatTaka(950, symbol: 'Tk', space: true, decimals: 0); // Tk 950
compactTaka(1250000);                   // 12.5 Lakh
takaInWords(500.5);                     // Five Hundred Taka and Fifty Paisa
takaInWords(500, lang: TakaLang.bn, only: true); // পাঁচশত টাকা মাত্র
parseTaka('৳১২,৩৪৫');                   // 12345
parseTaka('call me');                   // null
```

## Mobile numbers

```dart
isValidPhone('+880 1712-345678');       // true
normalizePhone('০১৭১২৩৪৫৬৭৮');          // 01712345678
phoneToE164('01712-345678');            // +8801712345678
phoneOperator('01812345678');           // Robi
formatPhone('8801712345678');           // 01712-345678
maskPhone('01712345678');               // 017*****678
```

In a form:

```dart
TextFormField(
  keyboardType: TextInputType.phone,
  validator: (value) => isValidPhone(value) ? null : 'Enter a valid mobile number',
  onSaved: (value) => phone = normalizePhone(value)!,
)
```

`phoneOperator` tells you who the prefix was first given to. People can keep their number when they switch operator, so don't route SMS or payments by it.

## Places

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

## Other languages

The same kit is on [npm](https://www.npmjs.com/package/bangladesh-kit) for JavaScript and React Native and on [PyPI](https://pypi.org/project/bangladesh-kit/) for Python, and on Maven Central for [Kotlin](https://github.com/arcyntech/bangladesh-kit/tree/main/kotlin). A test checks that this package gives the same answers as the JavaScript one.

## License

MIT © 2026 [Arcyn Tech](https://arcyntech.com)
