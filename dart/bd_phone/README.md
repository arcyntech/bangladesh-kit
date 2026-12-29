# bd_phone

Bangladeshi mobile numbers for Flutter and Dart: normalize whatever people type, check it, find the operator, format it and mask it.

Pure Dart with no dependencies. It works offline and on every platform Flutter supports.

## Install

```bash
flutter pub add bd_phone
```

```dart
import 'package:bd_phone/bd_phone.dart';
```

## Usage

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

## Other packages

- [`bd_bdt`](https://pub.dev/packages/bd_bdt): Taka and Bangla digits
- [`bangladesh_geo`](https://pub.dev/packages/bangladesh_geo): places and postcodes
- [`bangladesh_kit`](https://pub.dev/packages/bangladesh_kit): all three libraries in one
- [`bangladesh_mcp`](https://pub.dev/packages/bangladesh_mcp): an MCP server for AI assistants

The same package is on npm, PyPI and Maven Central under the name `bd-phone`. A test checks that they all give the same answers.

## License

MIT © 2026 [Arcyn Tech](https://arcyntech.com)
