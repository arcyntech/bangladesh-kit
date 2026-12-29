# bangladesh-geo

**Bangladesh places for JavaScript**: 8 divisions, 64 districts, 503 upazilas, 638 thanas, 13 city corporations, 8 metropolitan areas, 332 municipalities, 4,567 unions and 1,348 postcodes, with English and বাংলা names, old spellings, tolerant lookup and search.

[![npm](https://img.shields.io/npm/v/bangladesh-geo?color=006a4e)](https://www.npmjs.com/package/bangladesh-geo)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/arcyntech/bangladesh-kit/blob/main/LICENSE)
[![Zero dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](./package.json)

Part of [bangladesh-kit](https://github.com/arcyntech/bangladesh-kit), which installs Taka, phone numbers and places together. Zero dependencies, ESM + CommonJS, TypeScript types included. Works in Node 20+, browsers and React Native.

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

findUpazila('Tongi');                     // null, Gazipur has Tongi East and Tongi West
searchAreas('Uttara, Dhaka').map(r => r.item.name); // ["Uttara East", "Uttara West"]
```

`findUpazila('Mirpur')` is the upazila in Kushtia. When people may mean a part of a city, use `searchAreas`: it also lists the Mirpur thana in Dhaka.

### Cities and municipalities

```js
import { findCityCorporation, findMetro, findMunicipality, metroThanas, searchCities } from 'bangladesh-geo/cities';

findCityCorporation('DNCC').name;         // "Dhaka North"
findCityCorporation('চট্টগ্রাম সিটি কর্পোরেশন').id; // "chattogram"
findCityCorporation('Dhaka');             // null, there are two
findMetro('Dhaka').short;                 // "DMP"
metroThanas('DMP').length;                // 50
findMunicipality('Savar Pourashava').id;  // "dhaka-savar"
searchCities('Dhaka', { limit: 3 }).map(r => r.item.id); // ["dmp", "dhaka-north", "dhaka-south"]
```

### Unions

The biggest part of the data, about 270 KB, so import it only where you need it.

```js
import { unions, findUnion, searchUnions } from 'bangladesh-geo/unions';

unions({ upazila: 'Savar' }).length;      // 12
findUnion('Ashulia, Savar').id;           // "dhaka-savar-ashulia"
findUnion('Rampur');                      // null, many upazilas have one
findUnion('Rampur, Trishal').id;          // "mymensingh-trishal-rampur"
searchUnions('Rampur', { district: 'Cumilla' });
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

From `bangladesh-geo/cities`:

| Function | Returns | Notes |
| --- | --- | --- |
| `cityCorporations(district?)`, `metros(district?)`, `municipalities(district?)` | lists | All 13, 8 and 332, or those of a district. |
| `findCityCorporation(query, { district }?)` | `CityCorporation \| null` | By name or short name. "City Corporation" may be there or not. |
| `findMetro(query, { district }?)` | `Metro \| null` | By name or the short name of its police. |
| `findMunicipality(query, { district }?)` | `Municipality \| null` | "Pourashava" and "Municipality" may be there or not. Ambiguous → `null`. |
| `metroThanas(metro)` | `Thana[]` | The thanas of a metropolitan area. |
| `searchCities(query, { district, limit = 20 }?)` | `CitySearchResult[]` | All three kinds, best match first. |

From `bangladesh-geo/unions`. `upazila` is an id, a name or an `Upazila`:

| Function | Returns | Notes |
| --- | --- | --- |
| `unions({ upazila, district }?)` | `Union[]` | All 4,567, or those of an upazila or district. |
| `findUnion(query, { upazila, district }?)` | `Union \| null` | `"Ashulia"`, `"Ashulia, Savar"` or `"Ashulia, Dhaka"`. Ambiguous → `null`. |
| `searchUnions(query, { upazila, district, limit = 20 }?)` | `Union[]` | Best match first. |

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
interface CityCorporation { id: string; name: string; bn: string; short: string; districtId: string; aliases: readonly string[] }
interface Metro { id: string; name: string; bn: string; short: string; districtId: string; aliases: readonly string[] }
interface Municipality { id: string; name: string; bn: string; districtId: string; aliases: readonly string[] }
interface Union { id: string; name: string; bn: string; upazilaId: string; districtId: string; aliases: readonly string[] }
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
- **City corporations (13) and metropolitan areas (8):** the [list on Wikipedia](https://en.wikipedia.org/wiki/List_of_city_corporations_in_Bangladesh), with Bogura, which became the 13th city corporation in 2026. A metropolitan area is one with its own metropolitan police.
- **Municipalities (332):** [Bangla Wikipedia's list](https://bn.wikipedia.org/wiki/%E0%A6%AC%E0%A6%BE%E0%A6%82%E0%A6%B2%E0%A6%BE%E0%A6%A6%E0%A7%87%E0%A6%B6%E0%A7%87%E0%A6%B0_%E0%A6%AA%E0%A7%8C%E0%A6%B0%E0%A6%B8%E0%A6%AD%E0%A6%BE%E0%A6%B0_%E0%A6%A4%E0%A6%BE%E0%A6%B2%E0%A6%BF%E0%A6%95%E0%A6%BE), with the English spellings of the Local Government Engineering Department, plus Mokamtola and Jaintapur, approved in November 2026. We found no current government list.
- **Unions (4,567):** the [National Portal's list](https://bangladesh.gov.bd/views/union-list) as of December 2026, with cleaned-up spellings and aliases, some of them from nuhil/bangladesh-geocode. The unions of the three newest upazilas come from the news of their gazettes.
- Wards and neighbourhoods such as Bashundhara or Agrabad are not included. Neither is which thana belongs to which city corporation, or which upazila a municipality is in.

Found a mistake? [Open an issue](https://github.com/arcyntech/bangladesh-kit/issues) with a source.

## Other languages

The same package is on [PyPI](https://pypi.org/project/bangladesh-geo/) for Python: `pip install bangladesh-geo`. There are also versions for [Flutter](https://github.com/arcyntech/bangladesh-kit/tree/main/dart/bangladesh_geo) and [Kotlin](https://github.com/arcyntech/bangladesh-kit/tree/main/kotlin). All of them give the same answers.

## License

MIT © 2026 [Arcyn Tech](https://arcyntech.com)
