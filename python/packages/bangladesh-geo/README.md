# bangladesh-geo for Python

The 8 divisions, 64 districts, 503 upazilas, 638 thanas and 1,348 postcodes of Bangladesh, with English and Bangla names. Finds a place by its new or old spelling, in Bangla, in Banglish, or with a small typo.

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

Upazilas, thanas and postcodes are in two modules of their own:

```python
from bangladesh_geo import areas, postcodes

[u.name for u in areas.upazilas("Gazipur")]
# ['Gazipur Sadar', 'Kaliakair', 'Kaliganj', 'Kapasia', 'Sreepur']

areas.find_upazila("Shavar").id           # 'dhaka-savar'
areas.find_upazila("Monohorgonj").name    # 'Manoharganj'
areas.find_thana("Danmondi").metro        # 'DMP'

areas.find_upazila("Kaliganj")            # None, four districts have one
areas.find_upazila("Kaliganj", district="Gazipur").id  # 'gazipur-kaliganj'
areas.find_upazila("Kaliganj, Gazipur").id             # 'gazipur-kaliganj'
areas.search_areas("Mirpur")              # the upazila in Kushtia, then the thana in Dhaka

postcodes.find_postcode("Dhaka-১৩৪০")
# Postcode(code='1340', office='Savar', bn='সাভার', district_id='dhaka')
postcodes.search_postcodes("Gulsan")[0].code  # '1212'
```

## Data

- **Upazilas (503):** the [National Portal's list](https://bangladesh.gov.bd/views/upazila-list) as of December 2026, plus Matamuhuri in Cox's Bazar, which was created in 2026 and is not on that list yet. English spellings follow the Bangladesh Bureau of Statistics, [published on HDX](https://data.humdata.org/dataset/cod-ab-bgd) (CC BY-IGO). Other spellings are aliases, some of them from [nuhil/bangladesh-geocode](https://github.com/nuhil/bangladesh-geocode) (MIT).
- **Thanas (638):** the 110 city thanas are checked against [Bangladesh Police](https://www.police.gov.bd). The rest follow Bangla Wikipedia's list. We found no complete government list of thanas, so a few new ones may be missing.
- **Postcodes (1,348):** [GeoNames](https://www.geonames.org) (CC BY 4.0), with Bangla names from Bangla Wikipedia. We checked about 100 codes against the [Post Office lookup](https://ekdak.com/thikana/postcode/) and corrected what was wrong. The rest are not checked one by one. The code tells you the post office and its district, not the upazila: one office often serves several.
- Unions are not included.

Part of [bangladesh-kit](https://github.com/arcyntech/bangladesh-kit). To get Taka, phone numbers and places together, use `pip install bangladesh-kit`.

## License

MIT © 2026 [Arcyn Tech](https://arcyntech.com)
