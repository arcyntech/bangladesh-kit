# bd-phone for Python

Bangladeshi mobile numbers: clean them up, validate them, find the operator and format them.

Zero dependencies, fully typed, Python 3.10+. Gives the same answers as the [`bd-phone` npm package](https://www.npmjs.com/package/bd-phone); a test compares the two.

```bash
pip install bd-phone
```

## Use

```python
import bd_phone as phone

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

Landlines are not included yet.

Part of [bangladesh-kit](https://github.com/arcyntech/bangladesh-kit). To get Taka, phone numbers and districts together, use `pip install bangladesh-kit`.

## License

MIT © 2026 [Arcyn Tech](https://arcyntech.com)
