import re
import unicodedata

import pytest

import bangladesh_geo as geo
from bangladesh_geo import areas, postcodes


@pytest.mark.parametrize(
    ("places", "find"),
    [(areas.upazilas(), areas.find_upazila), (areas.thanas(), areas.find_thana)],
)
def test_every_name_finds_its_own_area(places, find):
    assert len({a.id for a in places}) == len(places)
    assert {a.district_id for a in places} == {d.id for d in geo.districts()}
    for a in places:
        assert re.fullmatch("[\u0980-\u09ff ]+", a.bn)
        assert a.bn == unicodedata.normalize("NFC", a.bn)
        assert find(a.id) is a
        for name in (a.name, a.bn, *a.aliases):
            assert find(name, district=a.district_id) is a, name
            assert find(f"{name}, {a.district_id}") is a, name


def test_counts():
    assert len(areas.upazilas()) == 503
    assert len(areas.upazilas("Comilla")) == 18
    assert sum(t.metro == "DMP" for t in areas.thanas("Dhaka")) == 50


@pytest.mark.parametrize(
    ("query", "expected"),
    [
        ("Shavar", "dhaka-savar"),
        ("savar upozila", "dhaka-savar"),
        ("সাভার উপজেলা", "dhaka-savar"),
        ("Monohorgonj", "cumilla-manoharganj"),
        ("Vanga", "faridpur-bhanga"),
        ("Indurkani", "pirojpur-zianagar"),
        ("Kaligonj, Gajipur", "gazipur-kaliganj"),
    ],
)
def test_find_upazila(query, expected):
    assert areas.find_upazila(query).id == expected


def test_find_thana():
    assert areas.find_thana("Danmondi").id == "dhaka-dhanmondi"
    assert areas.find_thana("Kotwali, Chittagong").metro == "CMP"
    assert areas.find_thana("Kotwali") is None


@pytest.mark.parametrize("query", ["Kaliganj", "London", "Sadar", "", None, 42, "x" * 100_000])
def test_find_upazila_ambiguous_or_unknown(query):
    assert areas.find_upazila(query) is None


def test_district_option():
    gazipur = geo.find_district("Gazipur")
    assert areas.find_upazila("Kaliganj", district=gazipur).id == "gazipur-kaliganj"
    assert areas.find_upazila("Savar", district="Sylhet") is None
    for call in (areas.upazilas, areas.thanas, postcodes.postcodes):
        with pytest.raises(ValueError):
            call("nowhere")


def test_search_areas():
    found = areas.search_areas("Mirpur")
    assert [(r.type, r.item.id) for r in found] == [
        ("upazila", "kushtia-mirpur"),
        ("thana", "dhaka-mirpur"),
    ]
    assert areas.search_areas("") == areas.search_areas(None) == []
    with pytest.raises(ValueError):
        areas.search_areas("a", limit=-1)


@pytest.mark.parametrize("value", [1340, "1340", "১৩৪০", "Savar-1340"])
def test_find_postcode(value):
    assert postcodes.find_postcode(value).office == "Savar"


@pytest.mark.parametrize("value", ["9999", "134", "13401", "", "Savar", None, True, 1340.0])
def test_find_postcode_unknown(value):
    assert postcodes.find_postcode(value) is None


def test_search_postcodes():
    assert [p.code for p in postcodes.search_postcodes("Gulsan")] == ["1212"]
    assert postcodes.search_postcodes("Shavar")[0].code == "1340"
    assert [p.code for p in postcodes.search_postcodes("১৩৪", limit=2)] == ["1340", "1341"]
    assert postcodes.search_postcodes(None) == []
    with pytest.raises(ValueError):
        postcodes.search_postcodes("a", limit=-1)
