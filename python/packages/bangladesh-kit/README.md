# bangladesh-kit for Python

[![PyPI](https://img.shields.io/pypi/v/bangladesh-kit?color=3775a9)](https://pypi.org/project/bangladesh-kit/)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/arcyntech/bangladesh-kit/blob/main/LICENSE)

Taka amounts, mobile numbers, place names and postcodes for Bangladeshi software. Clean up whatever people type, and get one consistent value to store.

No dependencies outside this project, fully typed, Python 3.10+. Gives the same answers as the [JavaScript packages](https://github.com/arcyntech/bangladesh-kit); a test compares the two.

## Install

```bash
pip install bangladesh-kit
```

This installs three small packages. If you only need one, install that one instead:

| Package | Import | What it does |
| --- | --- | --- |
| [`bd-taka`](https://pypi.org/project/bd-taka/) | `bd_taka` | Taka formatting, parsing and amounts in words |
| [`bd-phone`](https://pypi.org/project/bd-phone/) | `bd_phone` | Mobile numbers |
| [`bangladesh-geo`](https://pypi.org/project/bangladesh-geo/) | `bangladesh_geo` | Divisions, districts, upazilas, thanas, cities, unions and postcodes |

The functions are the same either way: `from bangladesh_kit import taka` and `import bd_taka as taka` give you the same thing.

## Taka

```python
from decimal import Decimal

from bangladesh_kit import taka

taka.format(1234567.5)                # '৳12,34,567.50'
taka.format(1234567.5, bangla=True)   # '৳১২,৩৪,৫৬৭.৫০'
taka.format(950, symbol="Tk", space=True, decimals=0)  # 'Tk 950'
taka.format_number(1234567)           # '12,34,567'

taka.parse("৳১২,৩৪৫")                 # Decimal('12345')
taka.parse("Tk. 2,500.75")            # Decimal('2500.75')
taka.parse("call me")                 # None

taka.in_words(1234567.5)
# 'Twelve Lakh Thirty-Four Thousand Five Hundred Sixty-Seven Taka and Fifty Paisa'
taka.in_words(500, lang="bn", only=True)  # 'পাঁচশত টাকা মাত্র'
taka.number_to_words(100000)          # 'One Lakh'
taka.compact(Decimal("1250000"))      # '12.5 Lakh'
taka.to_bangla_digits("2026")         # '২০২৬'
```

Amounts can be `int`, `float` or `Decimal`. `parse` returns a `Decimal`, so no paisa is lost. Halves round away from zero: `1.005` becomes `৳1.01`.

`parse` returns `None` for text it cannot read. The other functions raise `TypeError` or `ValueError`, so a bad amount never ends up on an invoice.

## Phone numbers

```python
from bangladesh_kit import phone

phone.normalize("+880 1712-345678")   # '01712345678'
phone.normalize("০১৭১২৩৪৫৬৭৮")        # '01712345678'
phone.normalize(1712345678.0)         # '01712345678', as spreadsheets often load it
phone.is_valid("01212345678")         # False, no operator uses 012
phone.to_e164("01712-345678")         # '+8801712345678'
phone.operator("01812345678")         # 'Robi'
phone.format("8801712345678")         # '01712-345678'
phone.format("8801712345678", style="international")  # '+880 1712-345678'
phone.mask("01712345678")             # '017*****678'

phone.parse("+880 1912-345678")
# ParsedPhone(input='+880 1912-345678', normalized='01912345678', valid=True,
#             e164='+8801912345678', operator='Banglalink', prefix='019')
```

Bad input returns `None` or `False`. Only an invalid option raises `ValueError`.

`normalize` checks the shape only, so `01212345678` comes back unchanged. Use `is_valid` or `to_e164` before you store or call a number.

`operator` tells you who the prefix was first given to. People can keep their number when they switch operator, so don't route SMS or payments by it.

## Districts

```python
from bangladesh_kit import geo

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

## Upazilas, thanas, cities, unions and postcodes

```python
from bangladesh_kit import areas, cities, postcodes, unions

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

Where the data comes from is described in the [`bangladesh-geo` README](https://github.com/arcyntech/bangladesh-kit/tree/main/python/packages/bangladesh-geo#data).

## With FastAPI

```python
from typing import Annotated

from fastapi import FastAPI
from pydantic import AfterValidator, BaseModel

from bangladesh_kit import geo, phone


def clean_phone(value: str) -> str:
    number = phone.normalize(value)
    if number is None or not phone.is_valid(number):
        raise ValueError("not a Bangladeshi mobile number")
    return number


def clean_district(value: str) -> str:
    district = geo.find_district(value)
    if district is None:
        raise ValueError("unknown district")
    return district.id


class Order(BaseModel):
    phone: Annotated[str, AfterValidator(clean_phone)]
    district: Annotated[str, AfterValidator(clean_district)]


app = FastAPI()


@app.post("/orders")
def create_order(order: Order) -> Order:
    return order
```

Posting `{"phone": "+880 1712-345678", "district": "Comilla"}` gives you `{"phone": "01712345678", "district": "cumilla"}`.

## With Django

`from bd_phone.django import validate_phone` gives you a validator for models, forms and REST Framework. See the [`bd-phone` README](https://github.com/arcyntech/bangladesh-kit/tree/main/python/packages/bd-phone#django-and-rest-framework) for examples.

## MCP server for AI assistants

[`bangladesh-mcp`](https://pypi.org/project/bangladesh-mcp/) gives Claude and other AI clients the same functions as tools:

```bash
claude mcp add bangladesh -- uvx bangladesh-mcp
```

## Not included yet

Wards, neighbourhoods and landlines. If you need one of these, [open an issue](https://github.com/arcyntech/bangladesh-kit/issues).

## License

MIT © 2026 [Arcyn Tech](https://arcyntech.com)
