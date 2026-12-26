# bangladesh-kit for Python

Bangladeshi mobile numbers and district names for Python. Clean up whatever people type, and get one consistent value to store.

Zero dependencies, fully typed, Python 3.10+. Gives the same answers as the [JavaScript packages](https://github.com/arcyntech/bangladesh-kit) `bd-phone` and `bangladesh-geo`; a test compares the two.

## Install

```bash
pip install "bangladesh-kit @ git+https://github.com/arcyntech/bangladesh-kit.git#subdirectory=python"
```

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

## Not included yet

Upazilas, postcodes and landlines. The Taka functions are JavaScript only for now. If you need one of these, [open an issue](https://github.com/arcyntech/bangladesh-kit/issues).

## Development

From the `python` folder:

```bash
uv run pytest
uv run mypy
```

District names come from `packages/bangladesh-geo/data.cjs`. Edit them there, then run `node python/scripts/sync_geo_data.mjs` from the repository root.

## License

MIT © 2026 [Arcyn Tech](https://arcyntech.com)
