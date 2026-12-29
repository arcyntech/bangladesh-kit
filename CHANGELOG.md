# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the packages use [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Flutter and Dart
- The Flutter package is now five packages on pub.dev, the same as in the other languages: `bd_bdt` (Taka), `bd_phone`, `bangladesh_geo`, `bangladesh_mcp` and `bangladesh_kit`. Taka has another name here because `bd_taka` belongs to another project. `bangladesh_kit` brings in the three libraries, so nothing changes for you if you already use it.
- New: `bangladesh_mcp` for Dart, an MCP server with the same eight tools as the npm and PyPI packages.

The packages for the other languages have not changed.

## [0.8.0] — 2026-12-29

### Kotlin and Android
- The Kotlin library is now five packages on Maven Central, the same as on npm and PyPI: `bd-taka`, `bd-phone`, `bangladesh-geo`, `bangladesh-mcp` and `bangladesh-kit`, all under `com.arcyntech`. `bangladesh-kit` brings in the first three, so nothing changes for you if you already use it.
- New: `bangladesh-mcp` for the JVM, an MCP server with the same eight tools as the npm and PyPI packages. Run it with `jbang com.arcyntech:bangladesh-mcp:<version>`.

The packages for the other languages have not changed.

## [0.7.1] — 2026-12-29

### Mobile numbers, in every language
- Fixed: a number with letters or other characters around or inside it was accepted. `isValid('abc01712345678x')` gave `true`, and `normalize` dropped the letters without saying so. Now only digits, spaces, dashes, dots, brackets and one `+` at the start are allowed, and anything else gives `false` or `null`. If you pass text such as `Phone: 01712345678`, take the number out of it first.

## [0.7.0] — 2026-12-29

### bangladesh-geo and bangladesh-kit (JavaScript and Python)
- 13 city corporations, 8 metropolitan areas and 332 municipalities, in `bangladesh-geo/cities` and `bangladesh_geo.cities`. Short names such as `DNCC` and `DMP` work too.
- 4,567 unions, in `bangladesh-geo/unions` and `bangladesh_geo.unions`.
- `findUpazila` and `findThana` no longer guess when the start of a name could mean several places. `Tongi` used to give Tongibari in Munshiganj; now it gives `null`, because Gazipur has Tongi East and Tongi West.
- `searchAreas` understands a district after a comma: `Uttara, Dhaka` gives both Uttara thanas.
- `bangladesh-geo/areas` and the other entry points now also work in React Native before 0.79.

### bangladesh-mcp
- `geo_lookup_area` also finds city corporations, metropolitan areas, municipalities and unions. `geo_list_areas` lists the city corporations and municipalities of a district, and the unions of an upazila.

### Flutter and Kotlin
- New: `bangladesh_kit` for Flutter and Dart, and `com.arcyntech:bangladesh-kit` for Kotlin and Android. Both have Taka, mobile numbers and every place, and give the same answers as the JavaScript packages.

## [0.6.1] — 2026-12-27

### All packages
- Fuller READMEs on npm and PyPI. `bangladesh-kit` on npm now covers every part of the package, the Python READMEs list every function with its options, and each README links to the same package in the other language.
- The code has not changed.

## [0.6.0] — 2026-12-27

### bangladesh-geo (JavaScript and Python)
- 503 upazilas and 638 thanas, in `bangladesh-geo/areas` and `bangladesh_geo.areas`. The lookup accepts English, Bangla and Banglish spellings (`Shavar`, `Monohorgonj`). When several districts have a place of the same name, add the district.
- 1,348 postcodes, in `bangladesh-geo/postcodes` and `bangladesh_geo.postcodes`. Look up a code or search by post office.
- Divisions and districts work as before. The README lists the sources.

### bangladesh-kit
- The same modules as `bangladesh-kit/areas` and `bangladesh-kit/postcodes`, and `areas` and `postcodes` in Python.

### bangladesh-mcp
- Three new tools: `geo_lookup_area`, `geo_list_areas` and `geo_postcode`.

## [0.5.0] — 2026-12-27

### bd-phone for Python
- `bd_phone.django.validate_phone`: a validator for Django models and forms and for Django REST Framework. The package still has zero dependencies; it uses the Django in your project. The README shows how to store every number in one form.

### npm packages
- No changes. The version moves together with the Python packages.

## [0.4.0] — 2026-12-26

### Python
- The Python version is now five packages with the same names as on npm: `bd-taka`, `bd-phone`, `bangladesh-geo`, `bangladesh-mcp` and `bangladesh-kit`. Install only what you need.
- The MCP server now starts with `uvx bangladesh-mcp`. The older `uvx --from "bangladesh-kit[mcp]" bangladesh-mcp` still works.
- `bangladesh-kit` installs the three libraries. Code that uses `from bangladesh_kit import taka, phone, geo` works as before. The module `bangladesh_kit.mcp_server` moved to `bangladesh_mcp`.

### npm packages
- No changes. The version moves together with the Python packages.

## [0.3.0] — 2026-12-26

### bangladesh-kit for Python
- `taka`: lakh/crore formatting, parsing, amounts in words in English and Bangla, and the compact form. Same answers as `bd-taka`, and `Decimal` amounts stay exact.
- `bangladesh-mcp`: the MCP server, with the same five tools as the npm package. Install it with the `mcp` extra (Python 3.11+). The rest of the package still has zero dependencies.

### npm packages
- No changes. The version moves together with the Python package.

## [0.2.0] — 2026-12-26

### bangladesh-kit for Python
- First Python release: `phone` and `geo`, with the same answers as `bd-phone` and `bangladesh-geo`. Python 3.10+, typed, zero dependencies.

### bangladesh-geo
- Informal Banglish spellings people type now work as aliases: `Chatgaon` for Chattogram, `Shylet` and `Silet` for Sylhet, and `Joshor` for Jashore. These are not official names.

### All packages
- The npm packages and the Python package now share one version number and are released together.

## [0.1.0] — 2026-12-06

First public release.

### bd-taka 0.1.0
- `formatTaka` / `formatNumber` with South-Asian lakh/crore grouping, custom symbol, decimals and Bangla digits.
- `parseTaka` for ৳ / Tk / BDT / টাকা strings with English or Bangla digits.
- `takaInWords` and `numberToWords` in English and Bangla, with crore recursion, paisa rounding and an optional "Only" / "মাত্র" suffix.
- `compact` (12.5 Lakh / ১২.৫ লক্ষ).
- `toBanglaDigits` / `toEnglishDigits`.

### bd-phone 0.1.0
- `normalize`, `isValid`, `toE164`, `operator`, `format`, `maskPhone`, `parse` for Bangladeshi mobile numbers.

### bangladesh-geo 0.1.0
- All 8 divisions and 64 districts with English and Bangla names, aliases for older spellings.
- `divisions`, `districts`, `findDivision`, `findDistrict`, `divisionOf`, `search`.

### bangladesh-mcp 0.1.0
- MCP stdio server with tools `taka_format`, `taka_in_words`, `phone_validate`, `geo_lookup`, `geo_list_districts`.

[0.8.0]: https://github.com/arcyntech/bangladesh-kit/releases/tag/v0.8.0
[0.7.1]: https://github.com/arcyntech/bangladesh-kit/releases/tag/v0.7.1
[0.7.0]: https://github.com/arcyntech/bangladesh-kit/releases/tag/v0.7.0
[0.6.1]: https://github.com/arcyntech/bangladesh-kit/releases/tag/v0.6.1
[0.6.0]: https://github.com/arcyntech/bangladesh-kit/releases/tag/v0.6.0
[0.5.0]: https://github.com/arcyntech/bangladesh-kit/releases/tag/v0.5.0
[0.4.0]: https://github.com/arcyntech/bangladesh-kit/releases/tag/v0.4.0
[0.3.0]: https://github.com/arcyntech/bangladesh-kit/releases/tag/v0.3.0
[0.2.0]: https://github.com/arcyntech/bangladesh-kit/releases/tag/v0.2.0
[0.1.0]: https://github.com/arcyntech/bangladesh-kit/releases/tag/v0.1.0
