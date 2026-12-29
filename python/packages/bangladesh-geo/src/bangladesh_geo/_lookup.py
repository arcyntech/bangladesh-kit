"""The lookup behind ``areas``, ``cities`` and ``unions``."""

from __future__ import annotations

import re
from collections.abc import Callable, Iterable, Sequence
from typing import Generic, Protocol, TypeVar

from . import _DISTRICTS, _distance
from ._match import key, sound


class Place(Protocol):
    """What the lookup needs to know about a place."""

    @property
    def id(self) -> str: ...
    @property
    def name(self) -> str: ...
    @property
    def bn(self) -> str: ...
    @property
    def district_id(self) -> str: ...
    @property
    def aliases(self) -> tuple[str, ...]: ...


P = TypeVar("P", bound=Place)

DISTRICT_KEYS = {d.id: [key(s) for s in (d.name, d.bn, *d.aliases)] for d in _DISTRICTS}


def slug(name: str) -> str:
    return re.sub("[^a-z0-9]+", "-", name.lower())


def by_name(place: Place) -> str:
    return place.name.lower()


def in_district(places: Iterable[P], district: str | None) -> list[P]:
    return [p for p in places if district is None or p.district_id == district]


class Index(Generic[P]):
    """Every key of every place, worked out once."""

    def __init__(self, places: Sequence[P], *, with_district: bool = True) -> None:
        self.places: Sequence[P] = places
        self.names: dict[str, dict[str, P]] = {}
        self.sounds: dict[str, dict[str, P]] = {}
        self.keys: dict[str, list[str]] = {}
        self.heard: dict[str, list[str]] = {}
        self.letters: dict[str, frozenset[str]] = {}
        for place in places:
            short: str | None = getattr(place, "short", None)
            spellings = (place.name, place.bn, *([short] if short else []), *place.aliases)
            own: list[str] = list(dict.fromkeys(map(key, spellings)))
            self.keys[place.id] = own
            self.heard[place.id] = [sound(k) for k in own]
            self.letters.update((k, frozenset(k)) for k in own)
            # "Kaliganj, Gazipur" and "Gazipur Kaliganj" both say which Kaliganj is meant.
            districts = DISTRICT_KEYS[place.district_id] if with_district else []
            both: list[str] = [k for o in own for d in districts for k in (o + d, d + o)]
            for k in (key(place.id), *own, *both):
                self.names.setdefault(k, {})[place.id] = place
                self.sounds.setdefault(sound(k), {})[place.id] = place

    def starts_with(self, place: P, q: str) -> bool:
        return any(k.startswith(q) for k in self.keys[place.id])

    def score(self, place: P, q: str, s: str) -> float:
        """3 for an exact match, 2 for a prefix, 1 for a substring, 0.5 for a prefix by sound."""
        if place.id in self.names.get(q, ()):
            return 3
        if self.starts_with(place, q):
            return 2
        if any(q in k for k in self.keys[place.id]):
            return 1
        return 0.5 if len(s) >= 4 and any(k.startswith(s) for k in self.heard[place.id]) else 0


def anywhere(_: Place) -> bool:
    return True


def find(
    query: object,
    index: Index[P],
    keep: Callable[[P], bool] = anywhere,
    rival: Callable[[P, str], bool] | None = None,
) -> P | None:
    """Exact name, then one that sounds the same, then a unique prefix, then the closest typo.

    ``keep`` limits the places. ``rival(place, q)`` says that the prefix could mean something else.
    """
    if not isinstance(query, str):
        return None
    q = key(query)
    if not q:
        return None

    for known in (index.names.get(q), index.sounds.get(sound(q))):
        found = [p for p in (known or {}).values() if keep(p)]
        if found:
            return found[0] if len(found) == 1 else None

    places = [p for p in index.places if keep(p)]
    if len(q) >= 3:
        prefixed = [p for p in places if index.starts_with(p, q)]
        if prefixed:
            only = len(prefixed) == 1 and not (rival and rival(prefixed[0], q))
            return prefixed[0] if only else None

    if len(q) >= 5:
        max_distance = 2 if len(q) >= 8 else 1
        letters = frozenset(q)
        typos = [
            (distance, p)
            for p in places
            for k in index.keys[p.id]
            if abs(len(q) - len(k)) <= max_distance
            # Every letter that is only in one of them needs an edit, so most names end here.
            and len(letters - index.letters[k]) <= max_distance
            and (distance := _distance(q, k)) <= max_distance
        ]
        best = min((distance for distance, _ in typos), default=0)
        closest = {p.id: p for distance, p in typos if distance == best}
        if len(closest) == 1:
            return closest.popitem()[1]
    return None


def search(query: str, index: Index[P], keep: Callable[[P], bool] = anywhere) -> list[tuple[float, P]]:
    """Every place that matches, with its score, best first."""
    q = key(query)
    if not q:
        return []
    s = sound(q)
    hits = [(score, p) for p in index.places if keep(p) and (score := index.score(p, q, s))]
    return sorted(hits, key=lambda hit: (-hit[0], by_name(hit[1]), hit[1].id))


def split_place(query: str) -> tuple[str, str] | None:
    """Split "Uttara, Dhaka" into the name and what follows the first comma."""
    name, comma, place = query.partition(",")
    return (name, place) if comma else None
