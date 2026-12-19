# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the packages use [Semantic Versioning](https://semver.org/).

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

[0.1.0]: https://github.com/arcyntech/bangladesh-kit/releases/tag/v0.1.0
