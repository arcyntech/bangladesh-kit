"""Building blocks for Bangladeshi software: Taka, mobile numbers and districts.

>>> from bangladesh_kit import geo, phone, taka
>>> taka.format(1234567.5)
'৳12,34,567.50'
>>> phone.normalize("+880 1712-345678")
'01712345678'
>>> geo.find_district("Comilla").name
'Cumilla'
"""

from . import geo, phone, taka

__all__ = ["geo", "phone", "taka"]
