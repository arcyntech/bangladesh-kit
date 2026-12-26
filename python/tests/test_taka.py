import unicodedata
from decimal import Decimal

import pytest

from bangladesh_kit import taka


@pytest.mark.parametrize(
    ("amount", "expected"),
    [
        (0, "৳0.00"),
        (999, "৳999.00"),
        (1234567.5, "৳12,34,567.50"),
        (10**7, "৳1,00,00,000.00"),
        (-1234.5, "-৳1,234.50"),
        (-0.001, "৳0.00"),
        (1.005, "৳1.01"),
        (-1.005, "-৳1.01"),
        (99999.999, "৳1,00,000.00"),
        (Decimal("1234567.505"), "৳12,34,567.51"),
        (Decimal("123456789012345678901234567890.55"), "৳1,23,45,67,89,01,23,45,67,89,01,23,45,67,890.55"),
    ],
)
def test_format(amount, expected):
    assert taka.format(amount) == expected


def test_format_options():
    assert taka.format(1234567.5, bangla=True) == "৳১২,৩৪,৫৬৭.৫০"
    assert taka.format(1234567.5, decimals=0) == "৳12,34,568"
    assert taka.format(1234.5, symbol=False, space=True) == "1,234.50"
    assert taka.format(-950, symbol="Tk", space=True) == "-Tk 950.00"
    assert taka.format_number(1234567) == "12,34,567"
    assert taka.format_number(1e21) == "1,00,00,00,00,00,00,00,00,00,000"


@pytest.mark.parametrize("bad", [float("nan"), float("inf"), Decimal("NaN"), 1e300 * 10**9, 10**400])
def test_unusable_amounts(bad):
    for function in (taka.format, taka.in_words, taka.compact, taka.number_to_words):
        with pytest.raises(ValueError):
            function(bad)
    assert taka.parse(bad) is None


@pytest.mark.parametrize("bad", [None, "12", True, [1]])
def test_wrong_types(bad):
    for function in (taka.format, taka.compact, taka.number_to_words):
        with pytest.raises(TypeError):
            function(bad)


def test_bad_options():
    for call in (
        lambda: taka.format(1, decimals=-1),
        lambda: taka.format(1, decimals=21),
        lambda: taka.compact(1, max_decimals=-1),
        lambda: taka.in_words(1, lang="fr"),
        lambda: taka.in_words("abc"),
    ):
        with pytest.raises(ValueError):
            call()


@pytest.mark.parametrize(
    ("text", "expected"),
    [
        ("৳১২,৩৪৫", "12345"),
        ("৳12,34,567.50", "1234567.50"),
        ("Tk. 1,000", "1000"),
        ("BDT 2,500.75", "2500.75"),
        ("১,০০০ টাকা", "1000"),
        ("5,000/-", "5000"),
        ("(1,234)", "-1234"),
        ("-৳5", "-5"),
        (".5", "0.5"),
        (1.1, "1.1"),
        ("0.1" + "0" * 40 + "1", "0.1" + "0" * 40 + "1"),
    ],
)
def test_parse(text, expected):
    assert taka.parse(text) == Decimal(expected)


@pytest.mark.parametrize("text", ["", "abc", "1.2.3", "1e5", "Infinity", "٥٠٠", None, True, [1]])
def test_parse_rejects(text):
    assert taka.parse(text) is None


def test_in_words():
    words = "Twelve Lakh Thirty-Four Thousand Five Hundred Sixty-Seven Taka and Fifty Paisa"
    assert taka.in_words(1234567.5) == words
    assert taka.in_words("৳১২,৩৪,৫৬৭.৫০") == words
    assert taka.in_words(1234567.5, lang="bn") == unicodedata.normalize(
        "NFC", "বারো লক্ষ চৌত্রিশ হাজার পাঁচশত সাতষট্টি টাকা পঞ্চাশ পয়সা"
    )
    assert taka.in_words(0) == "Zero Taka"
    assert taka.in_words(0.5) == "Fifty Paisa"
    assert taka.in_words(-0.001) == "Zero Taka"
    assert taka.in_words(1.995) == "Two Taka"
    assert taka.in_words(-5) == "Minus Five Taka"
    assert taka.in_words(500, only=True) == "Five Hundred Taka Only"
    assert taka.in_words(500, lang="bn", only=True) == "পাঁচশত টাকা মাত্র"


def test_number_to_words():
    assert taka.number_to_words(10**14) == "One Crore Crore"
    assert taka.number_to_words(-1100.9) == "Minus One Thousand One Hundred"
    assert len({taka.number_to_words(n, lang="bn") for n in range(100)}) == 100


def test_compact():
    assert taka.compact(1250000) == "12.5 Lakh"
    assert taka.compact(1250000, lang="bn") == "১২.৫ লক্ষ"
    assert taka.compact(10**12) == "1,00,000 Crore"
    assert taka.compact(100) == "100"
    assert taka.compact(0.25) == "0.25"
    assert taka.compact(-12345678) == "-1.23 Crore"


def test_digits():
    assert taka.to_bangla_digits("Tk 12,345") == "Tk ১২,৩৪৫"
    assert taka.to_bangla_digits(1234.5) == "১২৩৪.৫"
    assert taka.to_english_digits("৳১২,৩৪৫") == "৳12,345"
