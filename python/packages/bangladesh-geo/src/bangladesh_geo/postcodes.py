"""Post offices with their codes and districts.

>>> from bangladesh_geo import postcodes
>>> postcodes.find_postcode("Dhaka-1340").office
'Savar'
"""

from __future__ import annotations

import re
from dataclasses import dataclass

from . import _DISTRICTS, District, _nfc
from ._match import district_id, key, sound
from ._postcodes_data import POSTCODES

__all__ = ["Postcode", "find_postcode", "postcodes", "search_postcodes"]


@dataclass(frozen=True, slots=True)
class Postcode:
    code: str
    office: str
    bn: str
    district_id: str


_POSTCODES = tuple(
    sorted(
        (
            Postcode(code, office, _nfc(bn), d.id)
            for d in _DISTRICTS
            for code, office, bn in POSTCODES[d.id]
        ),
        key=lambda p: p.code,
    )
)
_BY_CODE = {p.code: p for p in _POSTCODES}
_KEYS = {p.code: (key(p.office), key(p.bn)) for p in _POSTCODES}
_SOUNDS = {code: tuple(map(sound, keys)) for code, keys in _KEYS.items()}
_ENGLISH_DIGITS = str.maketrans("০১২৩৪৫৬৭৮৯", "0123456789")


def postcodes(district: str | District | None = None) -> list[Postcode]:
    """Every postcode, or those of one district.

    Raises ``ValueError`` for an unknown district.
    """
    in_district = district_id(district)
    return [p for p in _POSTCODES if in_district is None or p.district_id == in_district]


def find_postcode(value: object) -> Postcode | None:
    """Look up a code: ``1207``, ``"1207"``, ``"১২০৭"`` or ``"Dhaka-1207"``."""
    if isinstance(value, bool) or not isinstance(value, (str, int)):
        return None
    codes = re.findall("[0-9]+", str(value).translate(_ENGLISH_DIGITS))
    return _BY_CODE.get(codes[0]) if len(codes) == 1 else None


def search_postcodes(
    query: object, *, district: str | District | None = None, limit: int = 20
) -> list[Postcode]:
    """Search by post office name (English, Bangla or Banglish) or the first digits of a code."""
    if limit < 0:
        raise ValueError("limit must be 0 or more")
    offices = postcodes(district)
    if not isinstance(query, str):
        return []
    q = key(query.translate(_ENGLISH_DIGITS))
    if not q:
        return []
    if re.fullmatch("[0-9]+", q):
        return [p for p in offices if p.code.startswith(q)][:limit]
    s = sound(q)

    def rank(p: Postcode) -> int:
        keys, sounds = _KEYS[p.code], _SOUNDS[p.code]
        if q in keys:
            return 0
        if s in sounds:
            return 1
        if any(k.startswith(q) for k in keys):
            return 2
        if any(q in k for k in keys):
            return 3
        return 4 if len(s) >= 4 and any(k.startswith(s) for k in sounds) else 5

    ranked = sorted((r, p.code) for p in offices if (r := rank(p)) < 5)
    return [_BY_CODE[code] for _, code in ranked[:limit]]
