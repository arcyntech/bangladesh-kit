# bangladesh_mcp

An MCP server that gives AI assistants tools for Bangladesh: Taka amounts and amounts in words, mobile numbers, places and postcodes, in English and Bangla.

Language models often get lakh and crore grouping wrong, make up Bangla number words and mix up old and new district names. With this server they ask tested functions instead. It works offline.

## Install

You need Dart 3.7 or newer, which also comes with Flutter 3.29 or newer.

```bash
dart pub global activate bangladesh_mcp
```

For Claude Code:

```bash
claude mcp add bangladesh -- dart pub global run bangladesh_mcp
```

For any other MCP client, run `dart pub global run bangladesh_mcp` as a stdio server.

## Tools

| Tool | Input | Output |
| --- | --- | --- |
| `taka_format` | `amount` (number or string like `"৳১২,৩৪৫"`), `decimals?`, `bangla?`, `symbol?` | `{ amount, formatted: "৳12,34,567.50", compact: "12.35 Lakh" }` |
| `taka_in_words` | `amount`, `lang?` (`"en"` \| `"bn"`), `only?` | `{ amount, lang, words }` |
| `phone_validate` | `phone` | `{ input, normalized, valid, operator, e164, pretty }` |
| `geo_lookup` | `query` (English, Bangla, old spelling or small typo) | `{ found, district (with division), division (with district names), matches }` |
| `geo_list_districts` | `division?` (id, English or Bangla) | `{ count, districts[], divisions[] or division }` |
| `geo_lookup_area` | `query` (upazila, thana, city corporation, metropolitan area, municipality or union; Banglish is fine), `district?` | `{ found, upazila, thana, cityCorporation, metro, municipality, union, matches }` |
| `geo_list_areas` | `district`, `upazila?` | `{ district, upazilas[], thanas[], cityCorporations[], municipalities[] }`, and `unions[]` of the upazila |
| `geo_postcode` | `query` (a code or a post office name), `district?` | `{ found, postcode, matches }` |

Results are returned as JSON text (and as `structuredContent`). Bad input returns an error result instead of crashing the server.

## Try asking

- "Write ৳4,50,000 in Bangla words for a cheque."
- "Format 98765432.1 Taka with Bangla digits."
- "Is +880 1912 345678 a valid number? Which operator?"
- "Which division is Comilla in, and what is its Bangla name?"
- "List all districts of Rajshahi division in Bangla."
- "Which district is Monohorgonj upazila in?"
- "List the unions of Savar in Bangla."
- "What is the postcode of Savar?"

## Use it in your own server

```dart
import 'package:bangladesh_mcp/bangladesh_mcp.dart';

callTool('taka_in_words', {'amount': 1234567.5, 'lang': 'bn'}); // A CallToolResult

BangladeshServer(channel); // Any StreamChannel<String>
```

## Other packages

- [`bd_bdt`](https://pub.dev/packages/bd_bdt): Taka and Bangla digits
- [`bd_phone`](https://pub.dev/packages/bd_phone): mobile numbers
- [`bangladesh_geo`](https://pub.dev/packages/bangladesh_geo): places and postcodes
- [`bangladesh_kit`](https://pub.dev/packages/bangladesh_kit): all three libraries in one

The same package is on npm, PyPI and Maven Central under the name `bangladesh-mcp`. A test checks that they all give the same answers.

## License

MIT © 2026 [Arcyn Tech](https://arcyntech.com)
