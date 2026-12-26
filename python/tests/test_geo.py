import re
import unicodedata

import pytest

from bangladesh_kit import geo

COUNTS = {
    "barishal": 6,
    "chattogram": 11,
    "dhaka": 13,
    "khulna": 10,
    "mymensingh": 4,
    "rajshahi": 8,
    "rangpur": 8,
    "sylhet": 4,
}


def test_counts():
    assert {d.id: len(geo.districts(d.id)) for d in geo.divisions()} == COUNTS
    assert len(geo.districts()) == 64


def test_names_are_unique_bangla_and_nfc():
    places = geo.districts()
    for field in ("id", "name", "bn"):
        assert len({getattr(d, field) for d in places}) == 64
    for d in places:
        assert re.fullmatch("[\u0980-\u09ff]+", d.bn)
        assert d.bn == unicodedata.normalize("NFC", d.bn)


def test_every_name_finds_its_own_district():
    for d in geo.districts():
        for name in (d.id, d.name, d.bn, *d.aliases):
            assert geo.find_district(name) is d, name


def test_lists_are_copies():
    geo.districts().clear()
    assert len(geo.districts()) == 64


def test_districts_accepts_names():
    assert len(geo.districts("চট্টগ্রাম")) == 11
    assert len(geo.districts("Chittagong")) == 11
    assert len(geo.districts(geo.find_division("Sylhet"))) == 4
    with pytest.raises(ValueError):
        geo.districts("nowhere")


@pytest.mark.parametrize(
    ("query", "expected"),
    [
        ("chittagong", "chattogram"),
        ("ctg", "chattogram"),
        ("COMILLA", "cumilla"),
        ("কুমিল্লা", "cumilla"),
        ("Jessore", "jashore"),
        ("bogra", "bogura"),
        ("Chatgaon", "chattogram"),
        ("Shylet", "sylhet"),
        ("silet", "sylhet"),
        ("Joshor", "jashore"),
        ("barisal", "barishal"),
        ("  Cox's-Bazar ", "coxs-bazar"),
        ("Dhaka District", "dhaka"),
        ("ঢাকা জেলা", "dhaka"),
        ("Chapai", "chapai-nawabganj"),
        ("Narayangnj", "narayanganj"),
        ("Kishorgonj", "kishoreganj"),
        ("Sylhett", "sylhet"),
    ],
)
def test_find_district(query, expected):
    assert geo.find_district(query).id == expected


@pytest.mark.parametrize("query", ["raj", "London", "", "  ", None, 42, "x" * 100_000])
def test_find_district_ambiguous_or_unknown(query):
    assert geo.find_district(query) is None


def test_find_division():
    assert geo.find_division("barisal division").id == "barishal"
    assert geo.find_division("সিলেট বিভাগ").id == "sylhet"
    assert geo.find_division("Chatgaon").id == "chattogram"
    assert geo.find_division("Shylet").id == geo.find_division("Silet").id == "sylhet"
    assert geo.find_division("atlantis") is None


def test_division_of():
    assert geo.division_of("Jamalpur").id == "mymensingh"
    assert geo.division_of(geo.find_district("Bhola")).name == "Barishal"
    assert geo.division_of("nowhere") is None


def test_search():
    first, second = geo.search("dhaka")[:2]
    assert (first.type, second.type, second.item.id) == ("division", "district", "dhaka")
    assert len(geo.search("গঞ্জ", limit=100)) == 9
    assert len(geo.search("a", limit=3)) == 3
    assert geo.search("") == geo.search(None) == []
    assert [r.item.id for r in geo.search("Narayangnj")] == ["narayanganj"]
    with pytest.raises(ValueError):
        geo.search("a", limit=-1)
