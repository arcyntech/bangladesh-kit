# bangladesh-kit

**Everything for Bangladeshi software in one install.** Taka (৳) formatting and amount in words, +880 phone validation and operator detection, and all 8 divisions / 64 districts.

```bash
npm install bangladesh-kit
```

```js
import { formatTaka, takaInWords, isValid, operator, findDistrict } from 'bangladesh-kit';

formatTaka(1234567);          // '৳12,34,567.00'
takaInWords(1500);           // English words; pass { lang: "bn" } for বাংলা
isValid('01712345678');       // true
operator('01712345678');      // 'Grameenphone'
findDistrict('Sylhet');

// or by area
import { taka, phone, geo } from 'bangladesh-kit';
geo.districts().length;       // 64
```

Works with `import` and `require`, ships TypeScript types, no runtime dependencies beyond its own three libraries:

| Library | What it does |
| --- | --- |
| [`bd-taka`](https://www.npmjs.com/package/bd-taka) | ৳ formatting with lakh/crore grouping, Bangla digits, parsing, amount in words |
| [`bd-phone`](https://www.npmjs.com/package/bd-phone) | Normalise, validate and format +880 numbers, detect the operator |
| [`bangladesh-geo`](https://www.npmjs.com/package/bangladesh-geo) | 8 divisions and 64 districts in English and Bangla, search and lookup |

Need only one part? Install that library on its own.

MIT © [Arcyn Tech](https://arcyntech.com)
