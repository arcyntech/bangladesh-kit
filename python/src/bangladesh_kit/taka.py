"""Bangladeshi Taka: lakh/crore formatting, parsing and amounts in words.

Python port of the ``bd-taka`` npm package. Amounts can be ``int``, ``float`` or
``Decimal`` and are calculated exactly, so ``Decimal`` amounts of any size keep
every paisa. Text that is not an amount makes :func:`parse` return ``None``. The
other functions raise ``TypeError`` or ``ValueError`` for something they cannot use.
"""

from __future__ import annotations

import re
import unicodedata
from decimal import ROUND_HALF_UP, Context, Decimal
from numbers import Integral
from typing import Literal, NamedTuple

from ._taka_data import BANGLA_0_TO_99

__all__ = [
    "SIGN",
    "compact",
    "format",
    "format_number",
    "in_words",
    "number_to_words",
    "parse",
    "to_bangla_digits",
    "to_english_digits",
]

#: The Taka sign, U+09F3.
SIGN = "৳"

Lang = Literal["en", "bn"]

_TO_BANGLA = str.maketrans("0123456789", "০১২৩৪৫৬৭৮৯")
_TO_ENGLISH = str.maketrans("০১২৩৪৫৬৭৮৯", "0123456789")

# The default decimal context rounds to 28 digits. This one never has to.
_EXACT = Context(prec=400)
_MAX_EXPONENT = 308  # the size of the largest float

_CURRENCY = re.compile(r"৳|টাকা|bdt|tk\.?|taka", re.IGNORECASE | re.ASCII)
_SLASH_DASH = re.compile(r"/-\s*\Z")  # "1,000/-"
_SEPARATOR = re.compile(r"[,\s\ufeff_]")
_NUMBER = re.compile(r"[0-9]+\.?[0-9]*|\.[0-9]+")

_ONES = (
    "Zero One Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve Thirteen "
    "Fourteen Fifteen Sixteen Seventeen Eighteen Nineteen"
).split()
_TENS = "Twenty Thirty Forty Fifty Sixty Seventy Eighty Ninety".split()


def _english_99(n: int) -> str:
    if n < 20:
        return _ONES[n]
    ten, one = divmod(n, 10)
    return f"{_TENS[ten - 2]}-{_ONES[one]}" if one else _TENS[ten - 2]


class _Words(NamedTuple):
    below_100: tuple[str, ...]
    hundred: str
    thousand: str
    lakh: str
    crore: str
    minus: str
    taka: str
    joiner: str
    paisa: str
    only: str


_WORDS = {
    "en": _Words(
        tuple(map(_english_99, range(100))),
        *(" Hundred", "Thousand", "Lakh", "Crore", "Minus", "Taka", " and ", "Paisa", "Only"),
    ),
    "bn": _Words(
        BANGLA_0_TO_99,
        *("শত", "হাজার", "লক্ষ", "কোটি", "ঋণাত্মক", "টাকা", " "),
        unicodedata.normalize("NFC", "পয়সা"),
        "মাত্র",
    ),
}


def _words(lang: str) -> _Words:
    if lang not in _WORDS:
        raise ValueError(f'unknown lang: {lang!r}, use "en" or "bn"')
    return _WORDS[lang]


def _decimal(amount: object) -> Decimal:
    if isinstance(amount, Integral) and not isinstance(amount, bool):
        value = Decimal(int(amount))
    elif isinstance(amount, float):
        value = Decimal(float.__repr__(amount))  # 1.005 stays 1.005
    elif isinstance(amount, Decimal):
        value = amount
    else:
        raise TypeError(f"expected a number, got {amount!r}")
    if not value.is_finite():
        raise ValueError(f"expected a finite number, got {amount!r}")
    if value and value.adjusted() > _MAX_EXPONENT:
        raise ValueError("the amount is too large")
    return value


def _round(value: Decimal, decimals: int) -> int:
    """``abs(value) * 10**decimals`` as a whole number, halves rounded up."""
    scaled = value.copy_abs().scaleb(decimals, _EXACT)
    return int(scaled.to_integral_value(ROUND_HALF_UP))


def _check_decimals(name: str, decimals: int) -> None:
    if not 0 <= decimals <= 20:
        raise ValueError(f"{name} must be between 0 and 20")


def _group(units: int, decimals: int) -> str:
    """12345678 with 2 decimals is ``1,23,456.78``."""
    digits = str(units).zfill(decimals + 1)
    whole, fraction = digits[: len(digits) - decimals], digits[len(digits) - decimals :]
    head, tail = whole[:-3], whole[-3:]
    pairs = [head[max(end - 2, 0) : end] for end in range(len(head), 0, -2)]
    grouped = ",".join([*reversed(pairs), tail])
    return f"{grouped}.{fraction}" if fraction else grouped


def to_bangla_digits(value: object) -> str:
    """Replace 0-9 with ০-৯ and keep everything else."""
    return str(value).translate(_TO_BANGLA)


def to_english_digits(value: object) -> str:
    """Replace ০-৯ with 0-9 and keep everything else."""
    return str(value).translate(_TO_ENGLISH)


def format_number(amount: float | Decimal, *, decimals: int = 0, bangla: bool = False) -> str:
    """Return the number with lakh/crore commas: ``12,34,567``."""
    return format(amount, symbol=False, decimals=decimals, bangla=bangla)


def format(
    amount: float | Decimal,
    *,
    symbol: bool | str = True,
    decimals: int = 2,
    bangla: bool = False,
    space: bool = False,
) -> str:
    """Return ``৳12,34,567.50``. Halves round away from zero, so 1.005 gives ``৳1.01``.

    ``symbol`` can be ``False`` for none, or your own text such as ``"Tk"``.
    ``space`` puts a space after the symbol.
    """
    _check_decimals("decimals", decimals)
    value = _decimal(amount)
    units = _round(value, decimals)
    number = _group(units, decimals)
    if bangla:
        number = to_bangla_digits(number)
    sign = "-" if value < 0 and units else ""
    prefix = SIGN if symbol is True else symbol or ""
    return f"{sign}{prefix}{' ' if prefix and space else ''}{number}"


def parse(value: object) -> Decimal | None:
    """Read an amount such as ``"৳১২,৩৪৫"``, ``"Tk. 1,000"`` or ``"5,000/-"``.

    Accepts English or Bangla digits, a leading minus and accounting brackets.
    Returns ``None`` when the text is not an amount.
    """
    if not isinstance(value, str):
        try:
            return _decimal(value)
        except (TypeError, ValueError):
            return None
    text = to_english_digits(unicodedata.normalize("NFC", value)).strip()
    negative = len(text) > 1 and text[0] == "(" and text[-1] == ")"
    if negative:
        text = text[1:-1]
    text = _SEPARATOR.sub("", _SLASH_DASH.sub("", _CURRENCY.sub("", text)))
    if text.startswith("-"):
        negative = not negative
    if text.startswith(("-", "+")):
        text = text[1:]
    if not _NUMBER.fullmatch(text):
        return None
    number = Decimal(text)
    return number.copy_negate() if negative and number else number


def _spell(n: int, words: _Words) -> str:
    """Words for a whole number of 1 or more. Crores repeat: "One Crore Crore"."""
    parts = []
    crore, n = divmod(n, 10_000_000)
    lakh, n = divmod(n, 100_000)
    thousand, n = divmod(n, 1000)
    hundred, rest = divmod(n, 100)
    if crore:
        parts.append(f"{_spell(crore, words)} {words.crore}")
    if lakh:
        parts.append(f"{words.below_100[lakh]} {words.lakh}")
    if thousand:
        parts.append(f"{words.below_100[thousand]} {words.thousand}")
    if hundred:
        parts.append(f"{words.below_100[hundred]}{words.hundred}")
    if rest:
        parts.append(words.below_100[rest])
    return " ".join(parts)


def number_to_words(number: float | Decimal, *, lang: Lang = "en") -> str:
    """Spell a whole number: ``Twelve Lakh Thirty-Four Thousand``. Fractions are dropped."""
    words = _words(lang)
    n = int(_decimal(number))
    text = _spell(abs(n), words) or words.below_100[0]
    return f"{words.minus} {text}" if n < 0 else text


def in_words(amount: float | Decimal | str, *, lang: Lang = "en", only: bool = False) -> str:
    """Spell an amount in Taka and paisa, for cheques and invoices.

    Also takes any text :func:`parse` can read. ``only`` adds "Only" or "মাত্র".
    """
    words = _words(lang)
    value = parse(amount) if isinstance(amount, str) else _decimal(amount)
    if value is None:
        raise ValueError(f"not an amount: {amount!r}")
    total = _round(value, 2)
    taka, paisa = divmod(total, 100)
    parts = []
    if taka or not paisa:
        parts.append(f"{_spell(taka, words) or words.below_100[0]} {words.taka}")
    if paisa:
        parts.append(f"{words.below_100[paisa]} {words.paisa}")
    text = words.joiner.join(parts)
    if value < 0 and total:
        text = f"{words.minus} {text}"
    return f"{text} {words.only}" if only else text


def compact(amount: float | Decimal, *, lang: Lang = "en", max_decimals: int = 2) -> str:
    """Return a short form: ``12.5 Lakh``, or ``১২.৫ লক্ষ`` with ``lang="bn"``."""
    words = _words(lang)
    _check_decimals("max_decimals", max_decimals)
    value = _decimal(amount)
    size = value.copy_abs()
    for power, unit in ((7, words.crore), (5, words.lakh), (3, words.thousand), (0, "")):
        if size >= 10**power:
            break
    units = _round(size.scaleb(-power, _EXACT), max_decimals)
    number = _group(units, max_decimals)
    if max_decimals:
        number = number.rstrip("0").rstrip(".")
    if lang == "bn":
        number = to_bangla_digits(number)
    sign = "-" if value < 0 and units else ""
    return f"{sign}{number} {unit}".rstrip()
