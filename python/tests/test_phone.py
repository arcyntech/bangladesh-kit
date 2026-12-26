import pytest

from bangladesh_kit import phone


@pytest.mark.parametrize(
    "value",
    [
        "01712345678",
        "+8801712345678",
        "8801712345678",
        "008801712345678",
        "+88 01712 345 678",
        "880-1712-345678",
        "1712345678",
        "(+880) 1712.345.678",
        "০১৭১২৩৪৫৬৭৮",
        "+৮৮০১৭১২৩৪৫৬৭৮",
        " 01712345678 ",
        "01712345678\n",
        1712345678,
        1712345678.0,
    ],
)
def test_normalize_common_styles(value):
    assert phone.normalize(value) == "01712345678"


@pytest.mark.parametrize(
    "value",
    ["", "abc", "0171234567", "017123456789", "+1 415 555 0100", "02-9876543"]
    + [None, {}, 1.5, float("nan"), float("inf"), True, b"01712345678", "٠١٧١٢٣٤٥٦٧٨"],
)
def test_normalize_rejects(value):
    assert phone.normalize(value) is None
    assert phone.is_valid(value) is False


def test_normalize_rejects_huge_integers():
    assert phone.normalize(10**5000) is None
    assert phone.normalize(-(10**5000)) is None


def test_shape_and_validity_are_separate():
    assert phone.normalize("01212345678") == "01212345678"
    assert phone.is_valid("01212345678") is False


@pytest.mark.parametrize(
    ("prefix", "name"),
    [
        ("013", "Grameenphone"),
        ("014", "Banglalink"),
        ("015", "Teletalk"),
        ("016", "Robi"),
        ("017", "Grameenphone"),
        ("018", "Robi"),
        ("019", "Banglalink"),
        ("010", None),
        ("011", None),
        ("012", None),
    ],
)
def test_operator(prefix, name):
    assert phone.operator(f"{prefix}12345678") == name
    assert phone.is_valid(f"{prefix}12345678") is (name is not None)


def test_operators_is_read_only():
    with pytest.raises(TypeError):
        phone.OPERATORS["010"] = "Nobody"


def test_e164():
    assert phone.to_e164("01712-345678") == "+8801712345678"
    assert phone.to_e164("01212345678") is None


def test_format():
    assert phone.format("+8801712345678") == "01712-345678"
    assert phone.format("01712345678", style="international") == "+880 1712-345678"
    assert phone.format("123") is None
    with pytest.raises(ValueError):
        phone.format("01712345678", style="weird")


def test_mask():
    assert phone.mask("01712345678") == "017*****678"
    assert phone.mask("+880 1712-345678", visible_start=5, visible_end=2, char="•") == "01712••••78"
    assert phone.mask("01712345678", visible_start=0, visible_end=0) == "*" * 11
    assert phone.mask("bad") is None
    for bad in ({"visible_start": 6, "visible_end": 6}, {"visible_start": -1}):
        with pytest.raises(ValueError):
            phone.mask("01712345678", **bad)


def test_parse():
    assert phone.parse("+880 1912-345678") == phone.ParsedPhone(
        input="+880 1912-345678",
        normalized="01912345678",
        valid=True,
        e164="+8801912345678",
        operator="Banglalink",
        prefix="019",
    )
    assert phone.parse("01112345678") == phone.ParsedPhone(
        "01112345678", "01112345678", False, None, None, None
    )
