"""Building blocks for Bangladeshi software: Taka, mobile numbers, places and postcodes.

>>> from bangladesh_kit import areas, geo, phone, taka
>>> taka.format(1234567.5)
'৳12,34,567.50'
>>> phone.normalize("+880 1712-345678")
'01712345678'
>>> geo.find_district("Comilla").name
'Cumilla'
>>> areas.find_upazila("Shavar").id
'dhaka-savar'

``areas``, ``cities``, ``postcodes`` and ``unions`` load when you import them, because they hold more data.
"""

from . import geo, phone, taka

__all__ = ["geo", "phone", "taka"]
