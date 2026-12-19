# bangladesh-geo

**Bangladesh divisions and districts for JavaScript** — all 8 divisions and 64 districts with English and বাংলা names, division mapping, old spellings, tolerant lookup and search.

[![npm](https://img.shields.io/npm/v/bangladesh-geo?color=006a4e)](https://www.npmjs.com/package/bangladesh-geo)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/arcyntech/bangladesh-kit/blob/main/LICENSE)
[![Zero dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](./package.json)

Part of [bangladesh-kit](https://github.com/arcyntech/bangladesh-kit). Zero dependencies, ESM + CommonJS, TypeScript types included, Node 18+.

```bash
npm install bangladesh-geo
```

```js
import { divisions, districts, findDistrict, findDivision, divisionOf, search } from 'bangladesh-geo';

divisions().length;                      // 8
districts().length;                      // 64
districts('mymensingh').map(d => d.name); // ["Jamalpur", "Mymensingh", "Netrokona", "Sherpur"]
districts('চট্টগ্রাম').length;             // 11

findDistrict('Comilla');
// { id: 'cumilla', name: 'Cumilla', bn: 'কুমিল্লা', divisionId: 'chattogram', aliases: ['Comilla'] }
findDistrict('কক্সবাজার').name;           // "Cox's Bazar"
findDistrict('jessore district').name;   // "Jashore"
findDistrict('Narayangnj').name;         // "Narayanganj" (small typo tolerated)

divisionOf('Jamalpur').bn;               // "ময়মনসিংহ"
search('pur').map(r => r.item.name);     // ["Rangpur" (division), "Chandpur", "Dinajpur", …]
```

Perfect for address forms: populate a division `<select>`, then `districts(divisionId)` for the second one, with `bn` for Bangla UI.

## API

| Function | Returns | Notes |
| --- | --- | --- |
| `divisions()` | `Division[]` | The 8 divisions. |
| `districts(division?)` | `District[]` | All 64, or those in a division given by id, English or Bangla name. Unknown division → `RangeError`. |
| `findDistrict(query)` | `District \| null` | Matches id, English name, Bangla name or alias; case-, space- and punctuation-insensitive; ignores "district" / "জেলা". Falls back to a unique prefix, then a close typo (edit distance 1–2). Ambiguous → `null`. |
| `findDivision(query)` | `Division \| null` | Same rules for divisions ("Chittagong", "সিলেট বিভাগ"). |
| `divisionOf(district)` | `Division \| null` | Accepts a `District` or a query string. |
| `search(query, { limit = 20 }?)` | `SearchResult[]` | `{ type: 'division' \| 'district', score, item }`, ranked exact → prefix → substring, divisions first on ties. |

```ts
interface Division { id: DivisionId; name: string; bn: string; aliases: readonly string[] }
interface District { id: string; name: string; bn: string; divisionId: DivisionId; aliases: readonly string[] }
```

Returned objects are frozen and shared; arrays are fresh copies you can sort or filter freely.

## Data

| Division | বিভাগ | Districts |
| --- | --- | --- |
| Barishal | বরিশাল | 6 |
| Chattogram | চট্টগ্রাম | 11 |
| Dhaka | ঢাকা | 13 |
| Khulna | খুলনা | 10 |
| Mymensingh | ময়মনসিংহ | 4 |
| Rajshahi | রাজশাহী | 8 |
| Rangpur | রংপুর | 8 |
| Sylhet | সিলেট | 4 |
| **Total** | | **64** |

- English names use the official spellings adopted in 2018 (Barishal, Chattogram, Cumilla, Jashore, Bogura). The old spellings (Barisal, Chittagong, Comilla, Jessore, Bogra …) are kept as `aliases`, so legacy address data still resolves.
- Bangla names are stored in Unicode NFC.
- **Upazilas / thanas, unions and postcodes are out of scope for v0.1.** We would love a PR that adds them — see [CONTRIBUTING](https://github.com/arcyntech/bangladesh-kit/blob/main/CONTRIBUTING.md).

## License

MIT © 2026 [Arcyn Tech](https://arcyntech.com)
