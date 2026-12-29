"""City corporations, metropolitan areas and municipalities, with English and Bangla names.

>>> from bangladesh_geo import cities
>>> cities.find_city_corporation("DNCC").name
'Dhaka North'
>>> cities.find_municipality("Savar Pourashava").id
'dhaka-savar'
"""

from __future__ import annotations

import re
from collections.abc import Callable
from dataclasses import dataclass
from functools import cache
from typing import Literal

from . import _DISTRICTS, District, _nfc, find_district
from ._cities_data import CITY_CORPORATIONS, METROS, MUNICIPALITIES
from ._lookup import Index, Place, find, in_district, search, slug, split_place
from ._match import district_id
from .areas import Thana, thanas

__all__ = [
    "CityCorporation",
    "CitySearchResult",
    "Metro",
    "Municipality",
    "city_corporations",
    "find_city_corporation",
    "find_metro",
    "find_municipality",
    "metro_thanas",
    "metros",
    "municipalities",
    "search_cities",
]


@dataclass(frozen=True, slots=True)
class CityCorporation:
    """``name`` is the city without "City Corporation"; ``short`` is a short name such as "DNCC"."""

    id: str
    name: str
    bn: str
    short: str
    district_id: str
    aliases: tuple[str, ...]


@dataclass(frozen=True, slots=True)
class Metro:
    """A city with its own police. ``short`` is the same as ``Thana.metro``, such as "DMP"."""

    id: str
    name: str
    bn: str
    short: str
    district_id: str
    aliases: tuple[str, ...]


@dataclass(frozen=True, slots=True)
class Municipality:
    """A pourashava. ``id`` is the district and the name, such as "dhaka-savar"."""

    id: str
    name: str
    bn: str
    district_id: str
    aliases: tuple[str, ...]


@dataclass(frozen=True, slots=True)
class CitySearchResult:
    """``score`` is 3 for an exact match, 2 for a prefix, 1 for a substring, 0.5 for a near miss."""

    type: Literal["cityCorporation", "metro", "municipality"]
    score: float
    item: CityCorporation | Metro | Municipality


_CORPORATIONS = tuple(
    CityCorporation(i, name, _nfc(bn), short, district, tuple(map(_nfc, aliases)))
    for i, name, bn, district, short, aliases in CITY_CORPORATIONS
)
_METROS = tuple(
    Metro(i, name, _nfc(bn), short, district, tuple(map(_nfc, aliases)))
    for i, name, bn, district, short, aliases in METROS
)
_MUNICIPALITIES = tuple(
    Municipality(f"{d.id}-{slug(name)}", name, _nfc(bn), d.id, tuple(map(_nfc, aliases)))
    for d in _DISTRICTS
    for name, bn, aliases in MUNICIPALITIES[d.id]
)


@cache
def _corporation_index() -> Index[CityCorporation]:
    return Index(_CORPORATIONS)


@cache
def _metro_index() -> Index[Metro]:
    return Index(_METROS)


@cache
def _municipality_index() -> Index[Municipality]:
    return Index(_MUNICIPALITIES)


# Words that say what kind of place it is. The name is what is left.
_KIND_EN = re.compile(
    r"\b(city corporation|municipality|municipal|p[aou]{1,2}r[aou]?s+h?[ao](v|bh)[ao]"
    r"|metropolitan police|metropolitan area|metropolitan|metro|city)\b",
    re.ASCII | re.IGNORECASE,
)
_KIND_BN = re.compile(
    "(সিটি কর্পোরেশন|সিটি করপোরেশন|সিটি|পৌরসভা|মেট্রোপলিটন পুলিশ|মেট্রোপলিটন এলাকা|মেট্রোপলিটন|মহানগর)"
)


def _bare(query: object) -> object:
    return _KIND_BN.sub("", _KIND_EN.sub("", _nfc(query))) if isinstance(query, str) else query


def _within(district: str | District | None) -> Callable[[Place], bool]:
    found = district_id(district)
    return lambda place: found is None or place.district_id == found


def city_corporations(district: str | District | None = None) -> list[CityCorporation]:
    """The 13 city corporations, or those of one district.

    Raises ``ValueError`` for an unknown district.
    """
    return in_district(_CORPORATIONS, district_id(district))


def metros(district: str | District | None = None) -> list[Metro]:
    """The 8 metropolitan areas, or that of one district.

    Raises ``ValueError`` for an unknown district.
    """
    return in_district(_METROS, district_id(district))


def municipalities(district: str | District | None = None) -> list[Municipality]:
    """All municipalities (pourashavas), or those of one district.

    Raises ``ValueError`` for an unknown district.
    """
    return in_district(_MUNICIPALITIES, district_id(district))


def find_city_corporation(
    query: object, *, district: str | District | None = None
) -> CityCorporation | None:
    """Find a city corporation by name or short name ("DNCC").

    "Dhaka" has two, so it returns ``None``.
    """
    return find(_bare(query), _corporation_index(), _within(district))


def find_metro(query: object, *, district: str | District | None = None) -> Metro | None:
    """Find a metropolitan area by name or by the short name of its police ("DMP")."""
    return find(_bare(query), _metro_index(), _within(district))


def find_municipality(
    query: object, *, district: str | District | None = None
) -> Municipality | None:
    """Find a municipality. Returns ``None`` when several districts have one of that name."""
    return find(_bare(query), _municipality_index(), _within(district))


def metro_thanas(metro: str | Metro) -> list[Thana]:
    """The thanas of a metropolitan area. Raises ``ValueError`` for an unknown one."""
    found = metro if isinstance(metro, Metro) else find_metro(metro)
    if found is None:
        raise ValueError(f"unknown metropolitan area: {metro!r}")
    return [thana for thana in thanas() if thana.metro == found.short]


def search_cities(
    query: object, *, district: str | District | None = None, limit: int = 20
) -> list[CitySearchResult]:
    """Search city corporations, metropolitan areas and municipalities. Best match first."""
    if limit < 0:
        raise ValueError("limit must be 0 or more")
    keep = _within(district)
    if not isinstance(query, str):
        return []
    text = str(_bare(query))
    results = [
        *(CitySearchResult("cityCorporation", n, c) for n, c in search(text, _corporation_index(), keep)),
        *(CitySearchResult("metro", n, m) for n, m in search(text, _metro_index(), keep)),
        *(CitySearchResult("municipality", n, m) for n, m in search(text, _municipality_index(), keep)),
    ]
    if not results:
        if corporation := find_city_corporation(query, district=district):
            results.append(CitySearchResult("cityCorporation", 0.5, corporation))
        if metro := find_metro(query, district=district):
            results.append(CitySearchResult("metro", 0.5, metro))
        if municipality := find_municipality(query, district=district):
            results.append(CitySearchResult("municipality", 0.5, municipality))
    if not results and not district and (split := split_place(query)):
        name, place = split
        if found := find_district(place):
            return search_cities(name, district=found, limit=limit)
    results.sort(key=lambda r: -r.score)  # Stable: the kinds stay in this order.
    return results[:limit]
