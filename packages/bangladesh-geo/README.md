# bangladesh-geo

**Bangladesh places for JavaScript**: 8 divisions, 64 districts, 503 upazilas, 638 thanas and 1,348 postcodes, with English and বাংলা names, old spellings, tolerant lookup and search.

[![npm](https://img.shields.io/npm/v/bangladesh-geo?color=006a4e)](https://www.npmjs.com/package/bangladesh-geo)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/arcyntech/bangladesh-kit/blob/main/LICENSE)
[![Zero dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](./package.json)

Part of [bangladesh-kit](https://github.com/arcyntech/bangladesh-kit), which installs Taka, phone numbers and places together. Zero dependencies, ESM + CommonJS, TypeScript types included, Node 20+.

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

### Upazilas and thanas

They have their own entry point, so a page that only needs districts stays small.

```js
import { upazilas, thanas, findUpazila, findThana, searchAreas } from 'bangladesh-geo/areas';

upazilas('Gazipur').map(u => u.name);     // ["Gazipur Sadar", "Kaliakair", "Kaliganj", "Kapasia", "Sreepur"]

findUpazila('Shavar').id;                 // "dhaka-savar"
findUpazila('Monohorgonj').name;          // "Manoharganj"
findUpazila('সাভার উপজেলা').id;            // "dhaka-savar"
findThana('Danmondi');
// { id: 'dhaka-dhanmondi', name: 'Dhanmondi', bn: 'ধানমন্ডি', districtId: 'dhaka', upazilaId: null, metro: 'DMP', aliases: [] }

findUpazila('Kaliganj');                  // null, four districts have one
findUpazila('Kaliganj', { district: 'Gazipur' }).id; // "gazipur-kaliganj"
findUpazila('Kaliganj, Gazipur').id;      // "gazipur-kaliganj"
```

### Postcodes

```js
import { postcodes, findPostcode, searchPostcodes } from 'bangladesh-geo/postcodes';

findPostcode('Dhaka-১৩৪০');               // { code: '1340', office: 'Savar', bn: 'সাভার', districtId: 'dhaka' }
searchPostcodes('Gulsan')[0].code;        // "1212"
postcodes('Sylhet').length;               // 54
```

## API

| Function | Returns | Notes |
| --- | --- | --- |
| `divisions()` | `Division[]` | The 8 divisions. |
| `districts(division?)` | `District[]` | All 64, or those in a division given by id, English or Bangla name. Unknown division → `RangeError`. |
| `findDistrict(query)` | `District \| null` | Matches id, English name, Bangla name or alias; case-, space- and punctuation-insensitive; ignores "district" / "জেলা". Falls back to a unique prefix, then a close typo (edit distance 1–2). Ambiguous → `null`. |
| `findDivision(query)` | `Division \| null` | Same rules for divisions ("Chittagong", "সিলেট বিভাগ"). |
| `divisionOf(district)` | `Division \| null` | Accepts a `District` or a query string. |
| `search(query, { limit = 20 }?)` | `SearchResult[]` | `{ type: 'division' \| 'district', score, item }`, ranked exact → prefix → substring, divisions first on ties. |

From `bangladesh-geo/areas`. `district` is an id, an English or Bangla name, or a `District`:

| Function | Returns | Notes |
| --- | --- | --- |
| `upazilas(district?)` | `Upazila[]` | All 503, or those of a district. Unknown district → `RangeError`. |
| `thanas(district?)` | `Thana[]` | All 638, or those of a district. |
| `findUpazila(query, { district }?)` | `Upazila \| null` | Exact name, then a spelling that sounds the same (sh/s, j/z, o/a, v/bh …), then a unique prefix, then a close typo. Ambiguous → `null`. |
| `findThana(query, { district }?)` | `Thana \| null` | Same rules. |
| `searchAreas(query, { district, limit = 20 }?)` | `AreaSearchResult[]` | Both kinds, best match first. |

From `bangladesh-geo/postcodes`:

| Function | Returns | Notes |
| --- | --- | --- |
| `postcodes(district?)` | `Postcode[]` | All, or those of a district. |
| `findPostcode(value)` | `Postcode \| null` | `1207`, `"১২০৭"` or `"Dhaka-1207"`. |
| `searchPostcodes(query, { district, limit = 20 }?)` | `Postcode[]` | By post office name, or the first digits of a code. |

```ts
interface Division { id: DivisionId; name: string; bn: string; aliases: readonly string[] }
interface District { id: string; name: string; bn: string; divisionId: DivisionId; aliases: readonly string[] }
interface Upazila { id: string; name: string; bn: string; districtId: string; aliases: readonly string[] }
interface Thana { id: string; name: string; bn: string; districtId: string; upazilaId: string | null; metro: string | null; aliases: readonly string[] }
interface Postcode { code: string; office: string; bn: string; districtId: string }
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
- **Upazilas (503):** the [National Portal's list](https://bangladesh.gov.bd/views/upazila-list) as of December 2026, plus Matamuhuri in Cox's Bazar, which was created in 2026 and is not on that list yet. English spellings follow the Bangladesh Bureau of Statistics, [published on HDX](https://data.humdata.org/dataset/cod-ab-bgd) (CC BY-IGO). Other spellings are aliases, some of them from [nuhil/bangladesh-geocode](https://github.com/nuhil/bangladesh-geocode) (MIT).
- **Thanas (638):** the 110 city thanas are checked against [Bangladesh Police](https://www.police.gov.bd). The rest follow Bangla Wikipedia's list. We found no complete government list of thanas, so a few new ones may be missing.
- **Postcodes (1,348):** [GeoNames](https://www.geonames.org) (CC BY 4.0), with Bangla names from Bangla Wikipedia. We checked about 100 codes against the [Post Office lookup](https://ekdak.com/thikana/postcode/) and corrected what was wrong. The rest are not checked one by one. The code tells you the post office and its district, not the upazila: one office often serves several.
- Unions are not included. Found a mistake? [Open an issue](https://github.com/arcyntech/bangladesh-kit/issues) with a source.

## Python

The same package is on [PyPI](https://pypi.org/project/bangladesh-geo/) and gives the same answers: `pip install bangladesh-geo`.

## License

MIT © 2026 [Arcyn Tech](https://arcyntech.com)
