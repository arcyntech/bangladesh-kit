# bd-taka for Python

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

Part of [bangladesh-kit](https://github.com/arcyntech/bangladesh-kit). To get Taka, phone numbers and districts together, use `pip install bangladesh-kit`.

## License

MIT © 2026 [Arcyn Tech](https://arcyntech.com)
