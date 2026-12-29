"""Bangladeshi mobile numbers: normalize, validate, detect the operator, format.

Python port of the ``bd-phone`` npm package. Functions return ``None`` or
``False`` for bad input. Only invalid options raise ``ValueError``.
"""

from __future__ import annotations

import re
from collections.abc import Mapping
from dataclasses import dataclass
from numbers import Integral
from types import MappingProxyType
from typing import Literal

__all__ = [
    "OPERATORS",
    "ParsedPhone",
    "format",
    "is_valid",
    "mask",
    "normalize",
    "operator",
    "parse",
    "to_e164",
]

#: Operator by prefix (original allocation). Since number portability (2018) a
#: number may have moved, so this is the prefix owner, not a live lookup.
OPERATORS: Mapping[str, str] = MappingProxyType(
    {
        "013": "Grameenphone",
        "014": "Banglalink",
        "015": "Teletalk",
        "016": "Robi",  # formerly Airtel, merged into Robi
        "017": "Grameenphone",
        "018": "Robi",
        "019": "Banglalink",
    }
)

_BANGLA_DIGITS = str.maketrans("০১২৩৪৫৬৭৮৯", "0123456789")
_NOT_DIGIT = re.compile(r"[^0-9]")
# Digits with spaces, dashes, dots and brackets between them, and one + before the first digit.
_SEPARATORS = r"\t-\r \u00a0\u2000-\u2015\u2028-\u202f\u205f-\u2069\u2212\u3000\ufeff().\[\]-"
_WRITTEN = re.compile(rf"[{_SEPARATORS}]*(?:\+[{_SEPARATORS}]*)?[0-9][0-9{_SEPARATORS}]*")
_SHAPE = re.compile(r"01[0-9]{9}")
_VALID = re.compile(r"01[3-9][0-9]{8}")


@dataclass(frozen=True, slots=True)
class ParsedPhone:
    """Everything :func:`parse` knows about a number."""

    input: object
    normalized: str | None
    valid: bool
    e164: str | None
    operator: str | None
    prefix: str | None


def normalize(value: object) -> str | None:
    """Return the 11-digit local form (``01XXXXXXXXX``), or ``None``.

    Accepts ``+880``, ``880``, ``88`` and ``00880`` prefixes, a missing leading
    zero, spaces, dashes, dots, brackets and Bangla digits. Text with anything else
    in it, such as letters, gives ``None``. Whole numbers work too, including floats
    such as ``1712345678.0``, which is how spreadsheets often load phone columns.

    Only the shape is checked here. Use :func:`is_valid` to check the prefix.
    """
    if isinstance(value, str):
        text = value
    elif isinstance(value, bool):
        return None
    elif isinstance(value, Integral) or (isinstance(value, float) and value.is_integer()):
        number = int(value)
        # Far longer than any phone number, and str() raises for thousands of digits.
        text = str(number) if abs(number) < 10**15 else ""
    else:
        return None

    text = text.translate(_BANGLA_DIGITS)
    if not _WRITTEN.fullmatch(text):
        return None
    digits = _NOT_DIGIT.sub("", text)
    digits = digits.removeprefix("00")  # 00880… international dialing prefix
    if len(digits) == 13 and digits.startswith("880"):
        digits = digits[3:]
    elif len(digits) == 12 and digits.startswith("88"):
        digits = digits[2:]  # "8801…"
    if len(digits) == 10 and digits.startswith("1"):
        digits = f"0{digits}"
    return digits if _SHAPE.fullmatch(digits) else None


def _valid(value: object) -> str | None:
    number = normalize(value)
    return number if number and _VALID.fullmatch(number) else None


def is_valid(value: object) -> bool:
    """True if the value normalizes to a valid mobile number (013 to 019)."""
    return _valid(value) is not None


def to_e164(value: object) -> str | None:
    """Return ``+8801XXXXXXXXX``, or ``None`` when invalid."""
    number = _valid(value)
    return f"+88{number}" if number else None


def operator(value: object) -> str | None:
    """Return the operator the prefix was allocated to, or ``None`` when invalid."""
    number = _valid(value)
    return OPERATORS[number[:3]] if number else None


def format(value: object, *, style: Literal["local", "international"] = "local") -> str | None:
    """Return ``01712-345678``, or ``+880 1712-345678`` with ``style="international"``."""
    if style not in ("local", "international"):
        raise ValueError(f"unknown style: {style!r}")
    number = _valid(value)
    if number is None:
        return None
    if style == "international":
        return f"+880 {number[1:5]}-{number[5:]}"
    return f"{number[:5]}-{number[5:]}"


def mask(
    value: object, *, visible_start: int = 3, visible_end: int = 3, char: str = "*"
) -> str | None:
    """Hide the middle digits: ``017*****678``. Returns ``None`` when invalid."""
    if visible_start < 0 or visible_end < 0 or visible_start + visible_end > 11:
        raise ValueError("visible_start and visible_end must be 0 or more and total at most 11")
    number = _valid(value)
    if number is None:
        return None
    hidden = 11 - visible_start - visible_end
    return number[:visible_start] + char * hidden + number[11 - visible_end :]


def parse(value: object) -> ParsedPhone:
    """Return the normalized number, validity, E.164 form, operator and prefix at once."""
    number = _valid(value)
    return ParsedPhone(
        input=value,
        normalized=normalize(value),
        valid=number is not None,
        e164=to_e164(value),
        operator=operator(value),
        prefix=number[:3] if number else None,
    )
