# bd-phone

**Bangladeshi mobile numbers for JavaScript** — normalize whatever users type, validate, detect the operator, and format for display or E.164.

[![npm](https://img.shields.io/npm/v/bd-phone?color=006a4e)](https://www.npmjs.com/package/bd-phone)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/arcyntech/bangladesh-kit/blob/main/LICENSE)
[![Zero dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](./package.json)

Part of [bangladesh-kit](https://github.com/arcyntech/bangladesh-kit), which installs Taka, phone numbers and places together. Zero dependencies, ESM + CommonJS, TypeScript types included, Node 20+.

```bash
npm install bd-phone
```

```js
import { normalize, isValid, toE164, operator, format, maskPhone, parse } from 'bd-phone';

normalize('+880 1712-345678');   // "01712345678"
normalize('০১৭১২৩৪৫৬৭৮');        // "01712345678"  (Bangla digits)
isValid('01712345678');          // true
isValid('01212345678');          // false (no operator uses 012)
toE164('01712-345678');          // "+8801712345678"
operator('01812345678');         // "Robi"
format('8801712345678');         // "01712-345678"
format('01712345678', { style: 'international' }); // "+880 1712-345678"
maskPhone('01712345678');        // "017*****678"

parse('+880 1912-345678');
// { input: '+880 1912-345678', normalized: '01912345678', valid: true,
//   e164: '+8801912345678', operator: 'Banglalink', prefix: '019' }
```

## API

| Function | Returns | Notes |
| --- | --- | --- |
| `normalize(input)` | `string \| null` | 11-digit local form `01XXXXXXXXX`. Strips spaces, dashes, dots, brackets; handles `+880`, `880`, `88`, `00880`, a missing leading `0`, and Bangla digits. `null` if the input cannot be a BD mobile number, or has letters or other characters in it. |
| `isValid(input)` | `boolean` | `normalize(input)` matches `^01[3-9]\d{8}$`. |
| `toE164(input)` | `string \| null` | `+8801XXXXXXXXX`, or `null` when invalid. |
| `operator(input)` | `Operator \| null` | By prefix — see the table below. |
| `format(input, options?)` | `string \| null` | `style: "local"` (default) → `01712-345678`; `"international"` → `+880 1712-345678`. |
| `maskPhone(input, options?)` | `string \| null` | `017*****678`. Options: `visibleStart` (3), `visibleEnd` (3), `char` (`*`). |
| `parse(input)` | `ParsedPhone` | Everything at once: `{ input, normalized, valid, e164, operator, prefix }`. |
| `OPERATORS` | `Record<prefix, Operator>` | The frozen prefix table. |

All functions accept strings (and safe-integer numbers) and never throw on bad input — they return `null` / `false`. Only invalid options throw `RangeError`.

## Operator prefixes

| Prefix | Operator |
| --- | --- |
| 013, 017 | Grameenphone |
| 014, 019 | Banglalink |
| 015 | Teletalk |
| 016, 018 | Robi (016 was Airtel, which merged into Robi) |

> **Mobile Number Portability.** Since 2018 Bangladeshi subscribers can keep their number when they switch operator. `operator()` tells you who the prefix was allocated to, not a live network lookup. Use it for display hints and analytics, not for routing payments or SMS.

Landlines and short codes are out of scope.

## Python

The same package is on [PyPI](https://pypi.org/project/bd-phone/) and gives the same answers: `pip install bd-phone`. It also has a validator for Django and Django REST Framework.

## License

MIT © 2026 [Arcyn Tech](https://arcyntech.com)
