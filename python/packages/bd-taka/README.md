# bd-taka for Python

[![PyPI](https://img.shields.io/pypi/v/bd-taka?color=3775a9)](https://pypi.org/project/bd-taka/)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/arcyntech/bangladesh-kit/blob/main/LICENSE)

Bangladeshi Taka: lakh and crore commas, Bangla digits, reading amounts people type, and amounts in words in English and Bangla.

Zero dependencies, fully typed, Python 3.10+. Gives the same answers as the [`bd-taka` npm package](https://www.npmjs.com/package/bd-taka); a test compares the two.

```bash
pip install bd-taka
```

## Use

```python
from decimal import Decimal

import bd_taka as taka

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

## Functions

| Function | Returns | Notes |
| --- | --- | --- |
| `format(amount)` | `str` | Options: `symbol` (`True` for ৳, `False` for none, or your own text such as `"Tk"`), `decimals` (2), `bangla`, `space`. |
| `format_number(amount)` | `str` | Lakh and crore commas without a symbol. Options: `decimals` (0), `bangla`. |
| `parse(value)` | `Decimal` or `None` | Reads English and Bangla digits, `৳`, `Tk`, `BDT`, `টাকা`, commas, a trailing `/-`, and minus or `( )` for negative amounts. |
| `in_words(amount)` | `str` | Taka and paisa in words. Options: `lang` (`"en"` or `"bn"`), `only` (adds "Only" or "মাত্র"). |
| `number_to_words(number)` | `str` | Whole numbers, without "Taka". Option: `lang`. |
| `compact(amount)` | `str` | Thousand, Lakh or Crore. Options: `lang`, `max_decimals` (2). |
| `to_bangla_digits(value)`, `to_english_digits(value)` | `str` | Changes the digits and keeps everything else. |

Options are keyword arguments.

Part of [bangladesh-kit](https://github.com/arcyntech/bangladesh-kit). To get Taka, phone numbers and places together, use `pip install bangladesh-kit`.

## License

MIT © 2026 [Arcyn Tech](https://arcyntech.com)
