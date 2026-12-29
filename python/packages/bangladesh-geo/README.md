# bangladesh-geo for Python

[![PyPI](https://img.shields.io/pypi/v/bangladesh-geo?color=3775a9)](https://pypi.org/project/bangladesh-geo/)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/arcyntech/bangladesh-kit/blob/main/LICENSE)

The 8 divisions, 64 districts, 503 upazilas, 638 thanas, 13 city corporations, 8 metropolitan areas, 332 municipalities, 4,567 unions and 1,348 postcodes of Bangladesh, with English and Bangla names. Finds a place by its new or old spelling, in Bangla, in Banglish, or with a small typo.

Zero dependencies, fully typed, Python 3.10+. Gives the same answers as the [`bangladesh-geo` npm package](https://www.npmjs.com/package/bangladesh-geo); a test compares the two.

```bash
pip install bangladesh-geo
```

## Use

```python
import bangladesh_geo as geo

geo.find_district("Comilla")
# District(id='cumilla', name='Cumilla', bn='কুমিল্লা', division_id='chattogram', aliases=('Comilla',))

geo.find_district("কুমিল্লা").id       # 'cumilla'
geo.find_district("ctg").name         # 'Chattogram'
geo.find_district("Narayangnj").name  # 'Narayanganj', small typos are fine
geo.find_district("raj")              # None, could be Rajbari or Rajshahi

geo.division_of("Jamalpur").name      # 'Mymensingh'
[d.name for d in geo.districts("Sylhet")]
# ['Habiganj', 'Moulvibazar', 'Sunamganj', 'Sylhet']
geo.search("pur", limit=3)            # part of any name, best match first
```

Store the `id`. It stays the same whichever spelling the customer used.

`find_district` expects a district name, not a whole address. Split the address first, then pass the part that holds the district.

The smaller places and the postcodes are in four modules of their own:

```python
from bangladesh_geo import areas, cities, postcodes, unions

[u.name for u in areas.upazilas("Gazipur")]
# ['Gazipur Sadar', 'Kaliakair', 'Kaliganj', 'Kapasia', 'Sreepur']

areas.find_upazila("Shavar").id           # 'dhaka-savar'
areas.find_upazila("Monohorgonj").name    # 'Manoharganj'
areas.find_thana("Danmondi").metro        # 'DMP'

areas.find_upazila("Kaliganj")            # None, four districts have one
areas.find_upazila("Kaliganj", district="Gazipur").id  # 'gazipur-kaliganj'
areas.find_upazila("Kaliganj, Gazipur").id             # 'gazipur-kaliganj'
areas.search_areas("Mirpur")              # the upazila in Kushtia, then the thana in Dhaka

cities.find_city_corporation("DNCC").name             # 'Dhaka North'
cities.find_metro("Dhaka").short                      # 'DMP'
cities.find_municipality("Savar Pourashava").id       # 'dhaka-savar'

len(unions.unions(upazila="Savar"))                   # 12
unions.find_union("Ashulia, Savar").id                # 'dhaka-savar-ashulia'
unions.find_union("Rampur")                           # None, many upazilas have one

postcodes.find_postcode("Dhaka-১৩৪০")
# Postcode(code='1340', office='Savar', bn='সাভার', district_id='dhaka')
postcodes.search_postcodes("Gulsan")[0].code  # '1212'
```

## Functions

| Function | Returns | Notes |
| --- | --- | --- |
| `divisions()` | `list[Division]` | All 8. |
| `districts(division=None)` | `list[District]` | All 64, or those of one division. |
| `find_division(query)`, `find_district(query)` | one place or `None` | English, Bangla, old spelling or a small typo. |
| `division_of(district)` | `Division` or `None` | Takes a `District` or a name. |
| `search(query, limit=20)` | `list[SearchResult]` | Divisions and districts, best match first. |
| `areas.upazilas(district=None)`, `areas.thanas(district=None)` | `list` | All, or those of one district. |
| `areas.find_upazila(query, district=None)`, `areas.find_thana(query, district=None)` | one place or `None` | Also accepts Banglish. |
| `areas.search_areas(query, district=None, limit=20)` | `list[AreaSearchResult]` | Upazilas and thanas, best match first. |
| `cities.city_corporations(district=None)`, `cities.metros(district=None)`, `cities.municipalities(district=None)` | `list` | All, or those of one district. |
| `cities.find_city_corporation(query, district=None)`, `cities.find_metro(query, district=None)`, `cities.find_municipality(query, district=None)` | one place or `None` | By name, or a short name such as `DNCC` or `DMP`. |
| `cities.metro_thanas(metro)` | `list[Thana]` | The thanas of a metropolitan area. |
| `cities.search_cities(query, district=None, limit=20)` | `list[CitySearchResult]` | All three kinds, best match first. |
| `unions.unions(upazila=None, district=None)` | `list[Union]` | All, or those of one upazila or district. |
| `unions.find_union(query, upazila=None, district=None)` | `Union` or `None` | `"Ashulia"`, `"Ashulia, Savar"` or `"Ashulia, Dhaka"`. |
| `unions.search_unions(query, upazila=None, district=None, limit=20)` | `list[Union]` | Best match first. |
| `postcodes.postcodes(district=None)` | `list[Postcode]` | All, or those of one district. |
| `postcodes.find_postcode(value)` | `Postcode` or `None` | `1207`, `"১২০৭"` or `"Dhaka-1207"`. |
| `postcodes.search_postcodes(query, district=None, limit=20)` | `list[Postcode]` | By post office name, or the first digits of a code. |

The `find` functions return `None` when nothing matches, and also when more than one place does. A `division`, `district` or `upazila` argument that is not known raises `ValueError`. In the `find` and `search` functions, `district` and `limit` are keyword arguments.

## Data

- **Upazilas (503):** the [National Portal's list](https://bangladesh.gov.bd/views/upazila-list) as of December 2026, plus Matamuhuri in Cox's Bazar, which was created in 2026 and is not on that list yet. English spellings follow the Bangladesh Bureau of Statistics, [published on HDX](https://data.humdata.org/dataset/cod-ab-bgd) (CC BY-IGO). Other spellings are aliases, some of them from [nuhil/bangladesh-geocode](https://github.com/nuhil/bangladesh-geocode) (MIT).
- **Thanas (638):** the 110 city thanas are checked against [Bangladesh Police](https://www.police.gov.bd). The rest follow Bangla Wikipedia's list. We found no complete government list of thanas, so a few new ones may be missing.
- **Postcodes (1,348):** [GeoNames](https://www.geonames.org) (CC BY 4.0), with Bangla names from Bangla Wikipedia. We checked about 100 codes against the [Post Office lookup](https://ekdak.com/thikana/postcode/) and corrected what was wrong. The rest are not checked one by one. The code tells you the post office and its district, not the upazila: one office often serves several.
- **City corporations (13) and metropolitan areas (8):** the [list on Wikipedia](https://en.wikipedia.org/wiki/List_of_city_corporations_in_Bangladesh), with Bogura, which became the 13th city corporation in 2026. A metropolitan area is one with its own metropolitan police.
- **Municipalities (332):** [Bangla Wikipedia's list](https://bn.wikipedia.org/wiki/%E0%A6%AC%E0%A6%BE%E0%A6%82%E0%A6%B2%E0%A6%BE%E0%A6%A6%E0%A7%87%E0%A6%B6%E0%A7%87%E0%A6%B0_%E0%A6%AA%E0%A7%8C%E0%A6%B0%E0%A6%B8%E0%A6%AD%E0%A6%BE%E0%A6%B0_%E0%A6%A4%E0%A6%BE%E0%A6%B2%E0%A6%BF%E0%A6%95%E0%A6%BE), with the English spellings of the Local Government Engineering Department, plus Mokamtola and Jaintapur, approved in November 2026. We found no current government list.
- **Unions (4,567):** the [National Portal's list](https://bangladesh.gov.bd/views/union-list) as of December 2026, with cleaned-up spellings and aliases, some of them from nuhil/bangladesh-geocode. The unions of the three newest upazilas come from the news of their gazettes.
- Wards and neighbourhoods such as Bashundhara or Agrabad are not included. Neither is which thana belongs to which city corporation, or which upazila a municipality is in.

Part of [bangladesh-kit](https://github.com/arcyntech/bangladesh-kit). To get Taka, phone numbers and places together, use `pip install bangladesh-kit`.

## License

MIT © 2026 [Arcyn Tech](https://arcyntech.com)
