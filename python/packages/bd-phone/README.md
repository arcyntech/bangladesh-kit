# bd-phone for Python

[![PyPI](https://img.shields.io/pypi/v/bd-phone?color=3775a9)](https://pypi.org/project/bd-phone/)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/arcyntech/bangladesh-kit/blob/main/LICENSE)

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

## Functions

| Function | Returns | Notes |
| --- | --- | --- |
| `normalize(value)` | `str` or `None` | The 11-digit form, `01XXXXXXXXX`. Accepts `+880`, `880`, `00880`, a missing first `0`, spaces, dashes, dots, brackets and Bangla digits. `None` for text with anything else in it, such as `call 01712345678`. |
| `is_valid(value)` | `bool` | `True` for 013 to 019. |
| `to_e164(value)` | `str` or `None` | `+8801XXXXXXXXX`. |
| `operator(value)` | `str` or `None` | Grameenphone (013, 017), Banglalink (014, 019), Teletalk (015) or Robi (016, 018). |
| `format(value)` | `str` or `None` | Option: `style` (`"local"` or `"international"`). |
| `mask(value)` | `str` or `None` | Options: `visible_start` (3), `visible_end` (3), `char` (`"*"`). |
| `parse(value)` | `ParsedPhone` | All of the above at once. |

Options are keyword arguments.

## Django and REST Framework

`validate_phone` works on model fields, form fields and serializer fields. Django is not installed with this package; the validator uses the one in your project.

```python
from bd_phone.django import validate_phone

class Customer(models.Model):
    phone = models.CharField(max_length=20, unique=True, validators=[validate_phone])
```

A `ModelSerializer` picks the validator up from the model. It accepts every way of writing a number that `is_valid` does. The error code is `invalid_phone`.

A validator checks a value but cannot change it, so `01712-345678` and `+8801712345678` would be stored as two different customers. To store one form of each number, convert it with `to_e164`.

In a form:

```python
def clean_phone(self):
    return to_e164(self.cleaned_data["phone"])
```

In REST Framework, use a field, so that the check for duplicates sees the converted number:

```python
class PhoneField(serializers.CharField):
    def to_internal_value(self, data):
        value = super().to_internal_value(data)
        validate_phone(value)
        return to_e164(value)

class CustomerSerializer(serializers.ModelSerializer):
    phone = PhoneField(validators=[UniqueValidator(Customer.objects.all())])
```

Part of [bangladesh-kit](https://github.com/arcyntech/bangladesh-kit). To get Taka, phone numbers and places together, use `pip install bangladesh-kit`.

## License

MIT © 2026 [Arcyn Tech](https://arcyntech.com)
