import re
from importlib.metadata import requires, version

import bangladesh_geo
import bangladesh_geo.areas
import bangladesh_geo.cities
import bangladesh_geo.postcodes
import bangladesh_geo.unions
import bd_phone
import bd_taka
import pytest

import bangladesh_kit
import bangladesh_kit.areas
import bangladesh_kit.geo
import bangladesh_kit.phone
import bangladesh_kit.cities
import bangladesh_kit.postcodes
import bangladesh_kit.unions
import bangladesh_kit.taka


@pytest.mark.parametrize(
    ("module", "package"),
    [
        (bangladesh_kit.taka, bd_taka),
        (bangladesh_kit.phone, bd_phone),
        (bangladesh_kit.geo, bangladesh_geo),
        (bangladesh_kit.areas, bangladesh_geo.areas),
        (bangladesh_kit.cities, bangladesh_geo.cities),
        (bangladesh_kit.postcodes, bangladesh_geo.postcodes),
        (bangladesh_kit.unions, bangladesh_geo.unions),
    ],
)
def test_kit_has_everything(module, package):
    assert module.__all__ == package.__all__
    for name in package.__all__:
        assert getattr(module, name) is getattr(package, name)


def test_kit_needs_its_own_version_of_each_package():
    ours = [r for r in requires("bangladesh-kit") if re.match("bd-|bangladesh-", r)]
    assert len(ours) == 4
    assert all(f"~={version('bangladesh-kit')}" in r for r in ours)
