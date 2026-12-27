"""Matching shared by ``areas`` and ``postcodes``."""

from __future__ import annotations

import re

from . import _EMOJI, _PUNCTUATION, District, _nfc, find_district

_WORDS_EN = re.compile(
    r"\b(up[ao]?[zj][ie]ll?a|thana|ps|police station|model|district|zila|zilla)\b", re.ASCII
)
_WORDS_BN = re.compile("উপজেলা|থানা|মডেল|জেলা")

# Letters that people swap when they write Bangla names in English letters
# (Shavar, Savar; Monohorgonj, Manoharganj), and Bangla letters that sound the same.
_SOUNDS = [
    (re.compile(pattern), to)
    for pattern, to in (
        ("ph", "f"),
        ("([bcdgjkst])h+", r"\1"),
        ("v|w(?=[aeiou])", "b"),
        ("z", "j"),
        ("q|ck", "k"),
        ("x", "ks"),
        ("oo|ou", "u"),
        ("ee|ie|y", "i"),
        ("o", "a"),
        ("e", "i"),
        (r"h\Z", ""),
        ("ঁ|্|\u200c|\u200d", ""),
        ("ী", "ি"),
        ("ূ", "ু"),
        ("ণ", "ন"),
        ("[শষ]", "স"),
        ("ড\u09bc|ঢ\u09bc", "র"),
        ("ং", "ঙ"),
        ("ঙগ", "ঙ"),
        (r"([^0-9])\1+", r"\1"),
    )
]


def key(text: str) -> str:
    """Lower-case and drop punctuation, spaces and words like "upazila" or "থানা"."""
    text = _WORDS_BN.sub("", _WORDS_EN.sub("", _nfc(text).lower()))
    return _EMOJI.sub("\ufffd\ufffd", _PUNCTUATION.sub("", text).replace("/", ""))


def sound(k: str) -> str:
    """What a key sounds like, so that Banglish spellings of one name come out the same."""
    for pattern, to in _SOUNDS:
        k = pattern.sub(to, k)
    return k


def district_id(district: str | District | None) -> str | None:
    """The id of a district given by name or object, or ``None`` when none is given."""
    if district is None or district == "":
        return None
    found = district if isinstance(district, District) else find_district(district)
    if found is None:
        raise ValueError(f"unknown district: {district!r}")
    return found.id
