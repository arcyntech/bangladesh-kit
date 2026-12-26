"""Bangladesh's 8 divisions and 64 districts, with English and Bangla names.

Python port of the ``bangladesh-geo`` npm package.
"""

from __future__ import annotations

import re
import unicodedata
from collections.abc import Iterable, Sequence
from dataclasses import dataclass
from typing import Literal, TypeVar

from ._geo_data import DISTRICTS, DIVISIONS

__all__ = [
    "District",
    "Division",
    "SearchResult",
    "districts",
    "division_of",
    "divisions",
    "find_district",
    "find_division",
    "search",
]


@dataclass(frozen=True, slots=True)
class Division:
    id: str
    name: str
    bn: str
    aliases: tuple[str, ...]


@dataclass(frozen=True, slots=True)
class District:
    id: str
    name: str
    bn: str
    division_id: str
    aliases: tuple[str, ...]


@dataclass(frozen=True, slots=True)
class SearchResult:
    """``score`` is 3 for an exact match, 2 for a prefix, 1 for a substring, 0.5 for a typo."""

    type: Literal["division", "district"]
    score: float
    item: Division | District


_Place = TypeVar("_Place", Division, District)

_SUFFIX_EN = re.compile(r"\b(district|zila|zilla|division)\b", re.ASCII)
_SUFFIX_BN = re.compile("জেলা|বিভাগ")
# The spaces are spelled out because Python's \s and JavaScript's \s differ slightly.
_PUNCTUATION = re.compile(
    r"[\t-\r \xa0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff'’`.\-_,()]"
)
_EMOJI = re.compile("[\U00010000-\U0010ffff]")


def _nfc(text: str) -> str:
    return unicodedata.normalize("NFC", text)


def _key(text: str) -> str:
    """Lower-case and drop punctuation, spaces and words like "district" or "জেলা"."""
    text = _SUFFIX_EN.sub("", _nfc(text).lower())
    text = _PUNCTUATION.sub("", _SUFFIX_BN.sub("", text))
    # JavaScript counts an emoji as two characters. Do the same, so typos score alike.
    return _EMOJI.sub("\ufffd\ufffd", text)


_DIVISIONS = tuple(
    Division(id_, name, _nfc(bn), tuple(map(_nfc, aliases))) for id_, name, bn, aliases in DIVISIONS
)
_DISTRICTS = tuple(
    District(id_, name, _nfc(bn), division.id, tuple(map(_nfc, aliases)))
    for division in _DIVISIONS
    for id_, name, bn, aliases in DISTRICTS[division.id]
)
_DIVISION_BY_ID = {d.id: d for d in _DIVISIONS}


def _keys(place: Division | District) -> tuple[str, ...]:
    return tuple(_key(s) for s in (place.id, place.name, place.bn, *place.aliases))


_PLACES: tuple[Division | District, ...] = (*_DIVISIONS, *_DISTRICTS)
_KEYS = {id(place): _keys(place) for place in _PLACES}


def _index(places: Iterable[_Place]) -> dict[str, _Place]:
    index: dict[str, _Place] = {}
    for place in places:
        for key in _KEYS[id(place)]:
            index.setdefault(key, place)
    return index


_DIVISION_INDEX = _index(_DIVISIONS)
_DISTRICT_INDEX = _index(_DISTRICTS)


def _distance(a: str, b: str) -> int:
    """Levenshtein distance."""
    row = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        diagonal, row[0] = row[0], i
        for j, cb in enumerate(b, 1):
            diagonal, row[j] = row[j], min(row[j] + 1, row[j - 1] + 1, diagonal + (ca != cb))
    return row[-1]


def _find(query: object, places: Sequence[_Place], index: dict[str, _Place]) -> _Place | None:
    """Exact match, then a unique prefix, then the single closest typo."""
    if not isinstance(query, str):
        return None
    q = _key(query)
    if not q:
        return None
    if q in index:
        return index[q]

    if len(q) >= 3:
        prefixed = [p for p in places if any(k.startswith(q) for k in _KEYS[id(p)])]
        if len(prefixed) == 1:
            return prefixed[0]

    if len(q) >= 4:
        max_distance = 2 if len(q) >= 8 else 1
        typos = [
            (distance, p)
            for p in places
            for k in _KEYS[id(p)]
            if abs(len(q) - len(k)) <= max_distance  # otherwise it cannot be close enough
            and (distance := _distance(q, k)) <= max_distance
        ]
        best = min((distance for distance, _ in typos), default=0)
        closest = {p for distance, p in typos if distance == best}
        if len(closest) == 1:
            return closest.pop()
    return None


def divisions() -> list[Division]:
    """All 8 divisions."""
    return list(_DIVISIONS)


def districts(division: str | Division | None = None) -> list[District]:
    """All 64 districts, or those of one division (id, English or Bangla name).

    Raises ``ValueError`` for an unknown division.
    """
    if division is None or division == "":
        return list(_DISTRICTS)
    found = division if isinstance(division, Division) else find_division(division)
    if found is None:
        raise ValueError(f"unknown division: {division!r}")
    return [d for d in _DISTRICTS if d.division_id == found.id]


def find_division(query: object) -> Division | None:
    """Find a division by id, English or Bangla name, or old spelling."""
    return _find(query, _DIVISIONS, _DIVISION_INDEX)


def find_district(query: object) -> District | None:
    """Find a district by id, English or Bangla name, or old spelling.

    Falls back to a unique prefix, then a small typo. Ambiguous input returns ``None``.
    """
    return _find(query, _DISTRICTS, _DISTRICT_INDEX)


def division_of(district: str | District) -> Division | None:
    """The division a district belongs to. Accepts a ``District`` or a name."""
    found = district if isinstance(district, District) else find_district(district)
    return _DIVISION_BY_ID.get(found.division_id) if found else None


def search(query: object, *, limit: int = 20) -> list[SearchResult]:
    """Search divisions and districts by part of any name, best match first."""
    if limit < 0:
        raise ValueError("limit must be 0 or more")
    if not isinstance(query, str):
        return []
    q = _key(query)
    if not q:
        return []

    def score(place: Division | District) -> int:
        return max(
            3 if k == q else 2 if k.startswith(q) else 1 if q in k else 0 for k in _KEYS[id(place)]
        )

    results = [SearchResult("division", s, d) for d in _DIVISIONS if (s := score(d))]
    results += [SearchResult("district", s, d) for d in _DISTRICTS if (s := score(d))]
    results.sort(key=lambda r: (-r.score, r.type == "district", r.item.name.lower()))
    if not results and (typo := find_district(query)):
        results.append(SearchResult("district", 0.5, typo))
    return results[:limit]
