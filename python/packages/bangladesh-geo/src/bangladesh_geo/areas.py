"""Upazilas and thanas, with English and Bangla names.

>>> from bangladesh_geo import areas
>>> areas.find_upazila("Shavar").id
'dhaka-savar'
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from functools import cache
from typing import Literal

from . import _DISTRICTS, District, _nfc, find_district
from ._areas_data import METRO, NOT_A_THANA, THANAS, UPAZILAS
from ._lookup import Index, by_name, find, in_district, search, slug, split_place
from ._match import district_id

__all__ = [
    "AreaSearchResult",
    "Thana",
    "Upazila",
    "find_thana",
    "find_upazila",
    "search_areas",
    "thanas",
    "upazilas",
]


@dataclass(frozen=True, slots=True)
class Upazila:
    """``id`` is the district and the name, such as "dhaka-savar". Names repeat, ids do not."""

    id: str
    name: str
    bn: str
    district_id: str
    aliases: tuple[str, ...]


@dataclass(frozen=True, slots=True)
class Thana:
    """``upazila_id`` is the upazila it is the thana of, if any.

    ``metro`` is the short name of its metropolitan police, such as "DMP", if any.
    """

    id: str
    name: str
    bn: str
    district_id: str
    upazila_id: str | None
    metro: str | None
    aliases: tuple[str, ...]


@dataclass(frozen=True, slots=True)
class AreaSearchResult:
    """``score`` is 3 for an exact match, 2 for a prefix, 1 for a substring, 0.5 for a near miss."""

    type: Literal["upazila", "thana"]
    score: float
    item: Upazila | Thana


def _id(district: str, name: str) -> str:
    own = slug(name)
    return own if own.startswith(district) else f"{district}-{own}"


_UPAZILAS = tuple(
    Upazila(_id(d.id, name), name, _nfc(bn), d.id, tuple(map(_nfc, aliases)))
    for d in _DISTRICTS
    for name, bn, aliases in UPAZILAS[d.id]
)


def _thanas_of(district: str) -> list[Thana]:
    same = [
        Thana(u.id, u.name, u.bn, district, u.id, METRO.get(u.id), u.aliases)
        for u in _UPAZILAS
        if u.district_id == district and u.id not in NOT_A_THANA
    ]
    own = [
        Thana(_id(district, name), name, _nfc(bn), district, upazila, metro, tuple(map(_nfc, aliases)))
        for name, bn, aliases, metro, upazila in THANAS.get(district, ())
    ]
    return sorted([*same, *own], key=by_name)


_THANAS = tuple(thana for d in _DISTRICTS for thana in _thanas_of(d.id))


@cache
def _upazila_index() -> Index[Upazila]:
    return Index(_UPAZILAS)


@cache
def _thana_index() -> Index[Thana]:
    return Index(_THANAS)


def _within(district: str | District | None) -> Callable[[Upazila | Thana], bool]:
    found = district_id(district)
    return lambda area: found is None or area.district_id == found


def _same_place(upazila: Upazila, thana: Thana) -> bool:
    return upazila.id in (thana.id, thana.upazila_id)


def upazilas(district: str | District | None = None) -> list[Upazila]:
    """All upazilas, or those of one district.

    Raises ``ValueError`` for an unknown district.
    """
    return in_district(_UPAZILAS, district_id(district))


def thanas(district: str | District | None = None) -> list[Thana]:
    """All thanas, or those of one district.

    Raises ``ValueError`` for an unknown district.
    """
    return in_district(_THANAS, district_id(district))


def find_upazila(query: object, *, district: str | District | None = None) -> Upazila | None:
    """Find an upazila by English, Bangla or Banglish name.

    Returns ``None`` when several districts have one of that name. Add the district
    ("Kaliganj, Gazipur") or pass ``district``.
    """
    keep = _within(district)

    # "Tongi" is not Tongibari: Gazipur has the thanas Tongi East and Tongi West. So the start of
    # a name counts only when no upazila or thana elsewhere starts the same way.
    def rival(upazila: Upazila, q: str) -> bool:
        index = _thana_index()
        return any(
            keep(t) and not _same_place(upazila, t) and index.starts_with(t, q) for t in _THANAS
        )

    return find(query, _upazila_index(), keep, rival)


def find_thana(query: object, *, district: str | District | None = None) -> Thana | None:
    """Find a thana. Same rules as ``find_upazila``."""
    keep = _within(district)

    def rival(thana: Thana, q: str) -> bool:
        index = _upazila_index()
        return any(
            keep(u) and not _same_place(u, thana) and index.starts_with(u, q) for u in _UPAZILAS
        )

    return find(query, _thana_index(), keep, rival)


def search_areas(
    query: object, *, district: str | District | None = None, limit: int = 20
) -> list[AreaSearchResult]:
    """Search upazilas and thanas by part of a name. Best match first, upazilas before thanas.

    A thana that is the same place as an upazila is not listed twice.
    """
    if limit < 0:
        raise ValueError("limit must be 0 or more")
    keep = _within(district)
    if not isinstance(query, str):
        return []

    own_name = {t.id for t in _THANAS} - {u.id for u in _UPAZILAS}
    results = [
        AreaSearchResult("upazila", score, u) for score, u in search(query, _upazila_index(), keep)
    ]
    results += [
        AreaSearchResult("thana", score, t)
        for score, t in search(query, _thana_index(), lambda t: t.id in own_name and keep(t))
    ]
    if not results:
        if upazila := find_upazila(query, district=district):
            results.append(AreaSearchResult("upazila", 0.5, upazila))
        thana = find_thana(query, district=district)
        if thana and thana.id in own_name:
            results.append(AreaSearchResult("thana", 0.5, thana))
    # "Uttara, Dhaka": no area has this name, but two thanas of Dhaka start with it.
    if not results and not district and (split := split_place(query)):
        name, place = split
        if found := find_district(place):
            return search_areas(name, district=found, limit=limit)
    results.sort(key=lambda r: -r.score)  # Stable: upazilas stay before thanas.
    return results[:limit]
