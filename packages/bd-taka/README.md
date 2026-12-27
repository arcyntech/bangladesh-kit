# bd-taka

**Bangladeshi Taka (BDT) for JavaScript** — ৳ formatting with lakh/crore grouping, Bangla digits, parsing, amount in words in English and বাংলা, and compact `12.5 Lakh`.

[![npm](https://img.shields.io/npm/v/bd-taka?color=006a4e)](https://www.npmjs.com/package/bd-taka)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/arcyntech/bangladesh-kit/blob/main/LICENSE)
[![Zero dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](./package.json)

Part of [bangladesh-kit](https://github.com/arcyntech/bangladesh-kit), which installs Taka, phone numbers and places together. Zero dependencies, ESM + CommonJS, TypeScript types included, Node 20+.

```bash
npm install bd-taka
```

```js
import { formatTaka, parseTaka, takaInWords, compact, toBanglaDigits } from 'bd-taka';
// or: const { formatTaka } = require('bd-taka');

formatTaka(1234567.5);                         // "৳12,34,567.50"
formatTaka(1234567.5, { bangla: true });        // "৳১২,৩৪,৫৬৭.৫০"
formatTaka(-950, { symbol: 'Tk', space: true }); // "-Tk 950.00"

parseTaka('৳১২,৩৪৫');                            // 12345
parseTaka('BDT 2,500.75');                      // 2500.75

takaInWords(1234567.5);
// "Twelve Lakh Thirty-Four Thousand Five Hundred Sixty-Seven Taka and Fifty Paisa"
takaInWords(1234567.5, { lang: 'bn' });
// "বারো লক্ষ চৌত্রিশ হাজার পাঁচশত সাতষট্টি টাকা পঞ্চাশ পয়সা"
takaInWords(500, { only: true });               // "Five Hundred Taka Only"

compact(1250000);                               // "12.5 Lakh"
compact(1250000, { lang: 'bn' });               // "১২.৫ লক্ষ"
```

## API

| Function | Returns | Notes |
| --- | --- | --- |
| `formatTaka(amount, options?)` | `string` | `৳12,34,567.50`. Options: `symbol` (`true` → ৳, `false` → none, or a string like `"Tk"`), `decimals` (default `2`), `bangla` (Bangla digits), `space` (space after the symbol). Negative → `-৳…`. |
| `formatNumber(amount, options?)` | `string` | Lakh/crore grouping without a symbol: `12,34,567`. Options: `decimals` (default `0`), `bangla`. |
| `parseTaka(input)` | `number` | Accepts English or Bangla digits, `৳`, `Tk`, `Tk.`, `BDT`, `টাকা`, commas, spaces, trailing `/-`, a leading `-` or accounting `( )`. Returns `NaN` if it cannot parse. |
| `takaInWords(amount, options?)` | `string` | Taka and paisa in words. `amount` may be a number or a string `parseTaka` understands. Options: `lang` (`"en"` default, or `"bn"`), `only` (append "Only" / "মাত্র"). |
| `numberToWords(n, options?)` | `string` | Integer only (fractions are truncated). `numberToWords(1e7)` → `"One Crore"`. Options: `lang`. |
| `compact(amount, options?)` | `string` | `Thousand` / `Lakh` / `Crore` (and `হাজার` / `লক্ষ` / `কোটি`). Options: `lang`, `maxDecimals` (default `2`). |
| `toBanglaDigits(input)` | `string` | `"2026"` → `"২০২৬"`. Other characters are kept. |
| `toEnglishDigits(input)` | `string` | `"২০২৬"` → `"2026"`. |
| `TAKA_SIGN` | `"৳"` | U+09F3. |

## Behaviour details

- **Grouping**: the last three digits, then groups of two — `1,00,00,000` is one crore.
- **Rounding** is half away from zero and avoids binary float surprises: `formatTaka(1.005)` → `৳1.01`.
- **Paisa** are rounded to two places before spelling; `1.995` becomes `"Two Taka"`.
- **Big numbers** recurse on crore, as in common usage: `1e9` → `"One Hundred Crore"`, `1e14` → `"One Crore Crore"`. Words work up to `Number.MAX_SAFE_INTEGER`; beyond that a `RangeError` is thrown.
- **Zero and negatives**: `takaInWords(0)` → `"Zero Taka"`, `takaInWords(-5)` → `"Minus Five Taka"` (`"ঋণাত্মক পাঁচ টাকা"`), `takaInWords(0.5)` → `"Fifty Paisa"`.
- **Bangla words 0–99** are irregular and come from a complete hand-checked table (ঊনত্রিশ, সাঁইত্রিশ, বিয়াল্লিশ, ঊনআশি, অষ্টাশি, নিরানব্বই …). Hundreds use the `শত` form (`পাঁচশত`). Output is Unicode NFC.
- Invalid numeric input (`NaN`, `Infinity`, non-numbers) throws a `TypeError`.

## Python

The same package is on [PyPI](https://pypi.org/project/bd-taka/) and gives the same answers: `pip install bd-taka`.

## License

MIT © 2026 [Arcyn Tech](https://arcyntech.com)
