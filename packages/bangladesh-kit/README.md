# bangladesh-kit

**Building blocks for Bangladeshi software in one install**: Taka amounts, mobile numbers, place names and postcodes. Clean up whatever people type, and get one consistent value to store.

[![npm](https://img.shields.io/npm/v/bangladesh-kit?color=062a42)](https://www.npmjs.com/package/bangladesh-kit)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/arcyntech/bangladesh-kit/blob/main/LICENSE)

No dependencies outside this project, ESM + CommonJS, TypeScript types included. Works in Node 20+, browsers and React Native.

## Install

```bash
npm install bangladesh-kit
```

This installs three small packages. If you only need one, install that one instead:

| Package | What it does |
| --- | --- |
| [`bd-taka`](https://www.npmjs.com/package/bd-taka) | Taka formatting, parsing and amounts in words |
| [`bd-phone`](https://www.npmjs.com/package/bd-phone) | Mobile numbers |
| [`bangladesh-geo`](https://www.npmjs.com/package/bangladesh-geo) | Divisions, districts, upazilas, thanas, cities, unions and postcodes |

Each package's README has the full list of its functions and options.

## Taka

```js
import { formatTaka, parseTaka, takaInWords, compact, toBanglaDigits } from 'bangladesh-kit';

formatTaka(1234567.5);                    // "৳12,34,567.50"
formatTaka(1234567.5, { bangla: true });  // "৳১২,৩৪,৫৬৭.৫০"
parseTaka('৳১২,৩৪৫');                     // 12345
takaInWords(1500);                        // "One Thousand Five Hundred Taka"
takaInWords(500, { lang: 'bn', only: true }); // "পাঁচশত টাকা মাত্র"
compact(1250000);                         // "12.5 Lakh"
toBanglaDigits('2026');                   // "২০২৬"
```

`parseTaka` returns `NaN` for text it cannot read.

## Phone numbers

```js
import { normalize, isValid, toE164, operator, maskPhone } from 'bangladesh-kit';

normalize('+880 1712-345678');  // "01712345678"
normalize('০১৭১২৩৪৫৬৭৮');       // "01712345678"
isValid('01212345678');         // false, no operator uses 012
toE164('01712-345678');         // "+8801712345678"
operator('01812345678');        // "Robi"
maskPhone('01712345678');       // "017*****678"
```

`operator` tells you who the prefix was first given to. People can keep their number when they switch operator, so don't route SMS or payments by it.

## Districts

```js
import { findDistrict, districts, divisionOf } from 'bangladesh-kit';

findDistrict('Comilla').id;       // "cumilla"
findDistrict('কুমিল্লা').id;        // "cumilla"
divisionOf('Jamalpur').name;      // "Mymensingh"
districts('Sylhet').map(d => d.name); // ["Habiganj", "Moulvibazar", "Sunamganj", "Sylhet"]
```

Store the `id`. It stays the same whichever spelling the customer used.

## Upazilas, thanas, cities, unions and postcodes

They have their own entry points, so a page that does not need them stays small.

```js
import { upazilas, findUpazila, findThana } from 'bangladesh-kit/areas';
import { findCityCorporation, findMunicipality } from 'bangladesh-kit/cities';
import { findUnion, unions } from 'bangladesh-kit/unions';
import { findPostcode, searchPostcodes } from 'bangladesh-kit/postcodes';

upazilas('Gazipur').map(u => u.name); // ["Gazipur Sadar", "Kaliakair", "Kaliganj", "Kapasia", "Sreepur"]
findUpazila('Shavar').id;             // "dhaka-savar"
findUpazila('Kaliganj');              // null, four districts have one
findUpazila('Kaliganj, Gazipur').id;  // "gazipur-kaliganj"
findThana('Danmondi').name;           // "Dhanmondi"

findCityCorporation('DNCC').name;     // "Dhaka North"
findMunicipality('Savar Pourashava').id; // "dhaka-savar"
unions({ upazila: 'Savar' }).length;  // 12
findUnion('Ashulia, Savar').id;       // "dhaka-savar-ashulia"

findPostcode('Dhaka-১৩৪০').office;    // "Savar"
searchPostcodes('Gulsan')[0].code;    // "1212"
```

Where the data comes from, and what is checked, is described in the [`bangladesh-geo` README](https://github.com/arcyntech/bangladesh-kit/tree/main/packages/bangladesh-geo#data).

## React Native

It works in React Native without extra setup, with the Hermes engine and in old and new versions of Metro. The imports are the same as above.

## One import for each area

If names like `format` or `search` are too general for your code, import the packages as objects:

```js
import { taka, phone, geo } from 'bangladesh-kit';

taka.formatTaka(950);          // "৳950.00"
phone.format('8801712345678'); // "01712-345678"
geo.districts().length;        // 64
```

With CommonJS: `const { taka, phone, geo } = require('bangladesh-kit');`

## MCP server for AI assistants

[`bangladesh-mcp`](https://www.npmjs.com/package/bangladesh-mcp) gives Claude and other AI clients the same functions as tools:

```bash
claude mcp add bangladesh -- npx -y bangladesh-mcp
```

## Other languages

The same package is on [PyPI](https://pypi.org/project/bangladesh-kit/) for Python: `pip install bangladesh-kit`. There are also versions for [Flutter](https://github.com/arcyntech/bangladesh-kit/tree/main/dart/bangladesh_kit) and [Kotlin](https://github.com/arcyntech/bangladesh-kit/tree/main/kotlin). All of them give the same answers.

## Not included yet

Wards, neighbourhoods and landlines. If you need one of these, [open an issue](https://github.com/arcyntech/bangladesh-kit/issues).

## License

MIT © 2026 [Arcyn Tech](https://arcyntech.com)
