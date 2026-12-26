"""Building blocks for Bangladeshi software: mobile numbers and districts.

>>> from bangladesh_kit import geo, phone
>>> phone.normalize("+880 1712-345678")
'01712345678'
>>> geo.find_district("Comilla").name
'Cumilla'
"""

from . import geo, phone

__all__ = ["geo", "phone"]
