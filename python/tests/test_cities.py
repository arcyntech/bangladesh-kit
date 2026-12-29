import pytest

from bangladesh_geo import areas, cities


def test_counts():
    assert len(cities.city_corporations()) == 13
    assert len(cities.metros()) == 8
    assert len(cities.municipalities()) == 332
    assert [c.id for c in cities.city_corporations("Dhaka")] == ["dhaka-north", "dhaka-south"]


def test_names_people_type():
    assert cities.find_city_corporation("Dhaka North City Corporation").short == "DNCC"
    assert cities.find_city_corporation("Dhaka") is None
    assert cities.find_metro("ঢাকা মেট্রোপলিটন পুলিশ").short == "DMP"
    assert cities.find_municipality("Shavar pourashava").id == "dhaka-savar"
    assert cities.find_municipality("Faridpur") is None
    assert cities.find_municipality("Faridpur, Pabna").id == "pabna-faridpur"


def test_metro_thanas():
    assert len(cities.metro_thanas("DMP")) == 50
    in_metros = sum(len(cities.metro_thanas(m)) for m in cities.metros())
    assert in_metros == sum(t.metro is not None for t in areas.thanas())
    with pytest.raises(ValueError):
        cities.metro_thanas("nowhere")


@pytest.mark.parametrize("query", ["London", "City", "", None, 42])
def test_unknown(query):
    assert cities.find_city_corporation(query) is None
    assert cities.find_metro(query) is None
    assert cities.find_municipality(query) is None
    assert cities.search_cities(query) == []


def test_errors():
    with pytest.raises(ValueError):
        cities.municipalities("nowhere")
    with pytest.raises(ValueError):
        cities.search_cities("Dhaka", limit=-1)
