"""Unions, with English and Bangla names and their upazilas and districts.

>>> from bangladesh_geo import unions
>>> unions.find_union("Ashulia, Savar").id
'dhaka-savar-ashulia'
"""

from __future__ import annotations

import re
from collections.abc import Callable
from dataclasses import dataclass
from functools import cache

from . import District, _nfc, find_district
from ._lookup import DISTRICT_KEYS, Index, find, search, slug, split_place
from ._match import district_id, key
from ._unions_data import UNIONS
from .areas import Upazila, find_upazila, upazilas

__all__ = ["Union", "find_union", "search_unions", "unions"]


@dataclass(frozen=True, slots=True)
class Union:
    """``id`` is the upazila and the name, such as "dhaka-savar-ashulia". Names repeat, ids do not."""

    id: str
    name: str
    bn: str
    upazila_id: str
    district_id: str
    aliases: tuple[str, ...]


_UNIONS = tuple(
    Union(f"{u.id}-{slug(name)}", name, _nfc(bn), u.id, u.district_id, tuple(map(_nfc, aliases)))
    for u in upazilas()
    for name, bn, aliases in UNIONS[u.id]
)

_Filter = Callable[[Union], bool]


@cache
def _index() -> Index[Union]:
    return Index(_UNIONS, with_district=False)


_KIND_EN = re.compile(r"\b(union parishad|union)\b", re.ASCII | re.IGNORECASE)
_KIND_BN = re.compile("(ইউনিয\u09bcন পরিষদ|ইউনিয\u09bcন)")


def _bare(query: str) -> str:
    return _KIND_BN.sub("", _KIND_EN.sub("", _nfc(query)))


def _within(upazila: str | Upazila | None, district: str | District | None) -> _Filter:
    in_district = district_id(district)
    in_upazila: str | None = None
    if upazila is not None and upazila != "":
        found = (
            upazila if isinstance(upazila, Upazila) else find_upazila(upazila, district=district)
        )
        if found is None:
            raise ValueError(f"unknown upazila, or one that needs its district: {upazila!r}")
        in_upazila = found.id
    return lambda union: (
        (in_district is None or union.district_id == in_district)
        and (in_upazila is None or union.upazila_id == in_upazila)
    )


def _in_district(district: str) -> _Filter:
    return lambda union: union.district_id == district


def _in_upazila(upazila: str) -> _Filter:
    return lambda union: union.upazila_id == upazila


def _places_of(text: str) -> list[_Filter]:
    """What "Savar", "Savar, Dhaka" or "Dhaka" after a comma can mean, the likeliest first."""
    k = key(text)
    exact = next((d for d, keys in DISTRICT_KEYS.items() if k in keys), None)
    upazila = find_upazila(text)
    district = find_district(text)
    return [
        *([_in_district(exact)] if exact else []),
        *([_in_upazila(upazila.id)] if upazila else []),
        *([_in_district(district.id)] if district else []),
    ]


def unions(
    *, upazila: str | Upazila | None = None, district: str | District | None = None
) -> list[Union]:
    """All unions, or those of an upazila or a district.

    Raises ``ValueError`` for an unknown one, and for the name of an upazila that several
    districts have; then pass the district too.
    """
    keep = _within(upazila, district)
    return [u for u in _UNIONS if keep(u)]


def find_union(
    query: object,
    *,
    upazila: str | Upazila | None = None,
    district: str | District | None = None,
) -> Union | None:
    """Find a union by English, Bangla or Banglish name.

    Many names repeat, and those return ``None``. Add the upazila or the district
    ("Ashulia, Savar") or pass ``upazila`` or ``district``.
    """
    keep = _within(upazila, district)
    if not isinstance(query, str):
        return None
    split = split_place(query)
    if split is None:
        return find(_bare(query), _index(), keep)
    name, place = split
    for in_place in _places_of(place):
        if found := find(_bare(name), _index(), lambda u, p=in_place: keep(u) and p(u)):  # type: ignore[misc]
            return found
    return None


def search_unions(
    query: object,
    *,
    upazila: str | Upazila | None = None,
    district: str | District | None = None,
    limit: int = 20,
) -> list[Union]:
    """Search unions by part of a name, best match first.

    "Rampur, Cumilla" looks in one district.
    """
    if limit < 0:
        raise ValueError("limit must be 0 or more")
    keep = _within(upazila, district)
    if not isinstance(query, str):
        return []
    split = split_place(query)
    name = split[0] if split else query
    for in_place in _places_of(split[1]) if split else [lambda _: True]:
        hits = search(_bare(name), _index(), lambda u, p=in_place: keep(u) and p(u))  # type: ignore[misc]
        if hits:
            return [u for _, u in hits][:limit]
    found = find_union(query, upazila=upazila, district=district)
    return [found][:limit] if found else []
