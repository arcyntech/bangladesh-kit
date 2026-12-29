import pytest

from bangladesh_geo import areas, unions


def test_every_upazila_has_unions():
    every = unions.unions()
    assert len(every) == 4567
    assert {u.upazila_id for u in every} == {u.id for u in areas.upazilas()}


def test_names_people_type():
    for typed in ("Ashulia", "Ashulia, Savar", "Ashulia, Dhaka", "আশুলিয়া ইউনিয়ন"):
        assert unions.find_union(typed).id == "dhaka-savar-ashulia"
    assert unions.find_union("Rampur") is None
    assert unions.find_union("Rampur", upazila="Trishal").id == "mymensingh-trishal-rampur"
    assert len(unions.search_unions("Rampur", limit=3)) == 3


def test_by_upazila_and_district():
    assert len(unions.unions(upazila="Savar")) == 12
    assert len(unions.unions(district="Dhaka")) == 62
    with pytest.raises(ValueError):
        unions.unions(upazila="Kaliganj")
    assert unions.unions(upazila="Kaliganj", district="Gazipur")


@pytest.mark.parametrize("query", ["London", "union", "", ",", None, 42])
def test_unknown(query):
    assert unions.find_union(query) is None
    assert unions.search_unions(query) == []


def test_errors():
    with pytest.raises(ValueError):
        unions.search_unions("Rampur", limit=-1)
