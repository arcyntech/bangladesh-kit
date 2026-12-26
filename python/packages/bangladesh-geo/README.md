# bangladesh-geo for Python

The 8 divisions and 64 districts of Bangladesh, with English and Bangla names. Finds a district by its new or old spelling, in Bangla, or with a small typo.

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

Upazilas and postcodes are not included yet.

Part of [bangladesh-kit](https://github.com/arcyntech/bangladesh-kit). To get Taka, phone numbers and districts together, use `pip install bangladesh-kit`.

## License

MIT © 2026 [Arcyn Tech](https://arcyntech.com)
