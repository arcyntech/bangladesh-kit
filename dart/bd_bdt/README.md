# bd_bdt

Bangladeshi Taka (BDT) for Flutter and Dart: lakh and crore grouping, Bangla digits, parsing what people type, and amounts in words in English and Bangla.

Pure Dart with no dependencies. It works offline and on every platform Flutter supports.

## Install

```bash
flutter pub add bd_bdt
```

```dart
import 'package:bd_bdt/bd_bdt.dart';
```

## Usage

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

## Other packages

- [`bd_phone`](https://pub.dev/packages/bd_phone): mobile numbers
- [`bangladesh_geo`](https://pub.dev/packages/bangladesh_geo): places and postcodes
- [`bangladesh_kit`](https://pub.dev/packages/bangladesh_kit): all three libraries in one
- [`bangladesh_mcp`](https://pub.dev/packages/bangladesh_mcp): an MCP server for AI assistants

The same package is on npm, PyPI and Maven Central under the name `bd-taka`. A test checks that they all give the same answers.

## License

MIT © 2026 [Arcyn Tech](https://arcyntech.com)
