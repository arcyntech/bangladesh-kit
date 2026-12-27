"""Upazilas and thanas, with English and Bangla names.

>>> from bangladesh_geo import areas
>>> areas.find_upazila("Shavar").id
'dhaka-savar'
"""

from __future__ import annotations

import re
from collections.abc import Iterable, Sequence
from dataclasses import dataclass
from functools import cache
from typing import Generic, Literal, TypeVar

from . import _DISTRICTS, District, _distance, _nfc
from ._areas_data import METRO, NOT_A_THANA, THANAS, UPAZILAS
from ._match import district_id, key, sound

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


_Area = TypeVar("_Area", bound=Upazila | Thana)


def _id(district: str, name: str) -> str:
    slug = re.sub("[^a-z0-9]+", "-", name.lower())
    return slug if slug.startswith(district) else f"{district}-{slug}"


def _by_name(area: Upazila | Thana) -> str:
    return area.name.lower()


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
    return sorted([*same, *own], key=_by_name)


_THANAS = tuple(thana for d in _DISTRICTS for thana in _thanas_of(d.id))


_DISTRICT_KEYS = {d.id: [key(s) for s in (d.name, d.bn, *d.aliases)] for d in _DISTRICTS}


class _Index(Generic[_Area]):
    """Every key of every area, worked out once."""

    def __init__(self, areas: Sequence[_Area]) -> None:
        self.areas: Sequence[_Area] = areas
        self.names: dict[str, dict[str, _Area]] = {}
        self.sounds: dict[str, dict[str, _Area]] = {}
        self.keys: dict[str, list[str]] = {}
        self.heard: dict[str, list[str]] = {}
        for area in areas:
            own: list[str] = list(dict.fromkeys(key(s) for s in (area.name, area.bn, *area.aliases)))
            self.keys[area.id] = own
            self.heard[area.id] = [sound(k) for k in own]
            # "Kaliganj, Gazipur" and "Gazipur Kaliganj" both say which Kaliganj is meant.
            places = _DISTRICT_KEYS[area.district_id]
            both: list[str] = [k for o in own for p in places for k in (o + p, p + o)]
            for k in (key(area.id), *own, *both):
                self.names.setdefault(k, {})[area.id] = area
                self.sounds.setdefault(sound(k), {})[area.id] = area


@cache
def _upazila_index() -> _Index[Upazila]:
    return _Index(_UPAZILAS)


@cache
def _thana_index() -> _Index[Thana]:
    return _Index(_THANAS)


def _in_district(areas: Iterable[_Area], district: str | None) -> list[_Area]:
    return [a for a in areas if district is None or a.district_id == district]


def _find(query: object, district: str | District | None, index: _Index[_Area]) -> _Area | None:
    """Exact name, then one that sounds the same, then a unique prefix, then the closest typo."""
    in_district = district_id(district)
    if not isinstance(query, str):
        return None
    q = key(query)
    if not q:
        return None

    for known in (index.names.get(q), index.sounds.get(sound(q))):
        found = _in_district(known.values() if known else (), in_district)
        if found:
            return found[0] if len(found) == 1 else None

    areas = _in_district(index.areas, in_district)
    if len(q) >= 3:
        prefixed = [a for a in areas if any(k.startswith(q) for k in index.keys[a.id])]
        if prefixed:
            return prefixed[0] if len(prefixed) == 1 else None

    if len(q) >= 5:
        max_distance = 2 if len(q) >= 8 else 1
        typos = [
            (distance, a)
            for a in areas
            for k in index.keys[a.id]
            if abs(len(q) - len(k)) <= max_distance
            and (distance := _distance(q, k)) <= max_distance
        ]
        best = min((distance for distance, _ in typos), default=0)
        closest = {a.id: a for distance, a in typos if distance == best}
        if len(closest) == 1:
            return closest.popitem()[1]
    return None


def upazilas(district: str | District | None = None) -> list[Upazila]:
    """All upazilas, or those of one district.

    Raises ``ValueError`` for an unknown district.
    """
    return _in_district(_UPAZILAS, district_id(district))


def thanas(district: str | District | None = None) -> list[Thana]:
    """All thanas, or those of one district.

    Raises ``ValueError`` for an unknown district.
    """
    return _in_district(_THANAS, district_id(district))


def find_upazila(query: object, *, district: str | District | None = None) -> Upazila | None:
    """Find an upazila by English, Bangla or Banglish name.

    Returns ``None`` when several districts have one of that name. Add the district
    ("Kaliganj, Gazipur") or pass ``district``.
    """
    return _find(query, district, _upazila_index())


def find_thana(query: object, *, district: str | District | None = None) -> Thana | None:
    """Find a thana. Same rules as ``find_upazila``."""
    return _find(query, district, _thana_index())


def search_areas(
    query: object, *, district: str | District | None = None, limit: int = 20
) -> list[AreaSearchResult]:
    """Search upazilas and thanas by part of a name. Best match first, upazilas before thanas.

    A thana that is the same place as an upazila is not listed twice.
    """
    if limit < 0:
        raise ValueError("limit must be 0 or more")
    in_district = district_id(district)
    if not isinstance(query, str):
        return []
    q = key(query)
    if not q:
        return []
    s = sound(q)

    def score(area: _Area, index: _Index[_Area]) -> float:
        keys = index.keys[area.id]
        if area.id in index.names.get(q, ()):
            return 3
        if any(k.startswith(q) for k in keys):
            return 2
        if any(q in k for k in keys):
            return 1
        return 0.5 if len(s) >= 4 and any(k.startswith(s) for k in index.heard[area.id]) else 0

    only_thanas = [t for t in _in_district(_THANAS, in_district) if t.id not in _upazila_index().keys]
    results = [
        AreaSearchResult("upazila", found, u)
        for u in _in_district(_UPAZILAS, in_district)
        if (found := score(u, _upazila_index()))
    ]
    results += [
        AreaSearchResult("thana", found, t) for t in only_thanas if (found := score(t, _thana_index()))
    ]
    if not results:
        if upazila := find_upazila(query, district=district):
            results.append(AreaSearchResult("upazila", 0.5, upazila))
        thana = find_thana(query, district=district)
        if thana and thana.id not in _upazila_index().keys:
            results.append(AreaSearchResult("thana", 0.5, thana))
    results.sort(key=lambda r: (-r.score, r.type == "thana", _by_name(r.item), r.item.id))
    return results[:limit]
