"""The Python and JavaScript packages must give the same answers and hold the same data."""

import json
import os
import random
import shutil
import subprocess
from pathlib import Path

import pytest

from bangladesh_kit import geo, phone

SCRIPT = Path(__file__).with_name("parity.mjs")
JS_PACKAGES = SCRIPT.parents[2] / "packages"

pytestmark = pytest.mark.skipif(
    not os.environ.get("CI") and not (shutil.which("node") and JS_PACKAGES.is_dir()),
    reason="needs Node.js and the full repository",
)


def make_phones(rng):
    out = ["", "abc", "00", "0", "88", "880", "٠١٧١٢٣٤٥٦٧٨", 1712345678, 8801712345678, -1712345678]
    for _ in range(3000):
        rest = "".join(rng.choices("0123456789", k=rng.choice([7, 8, 8, 8, 8, 9])))
        number = rng.choice(["", "0", "880", "+880", "88", "+88 0", "00880", "0088"])
        number += f"1{rng.randrange(10)}{rest}"
        if rng.random() < 0.3:
            number = number.translate(str.maketrans("0123456789", "০১২৩৪৫৬৭৮৯"))
        for _ in range(rng.randrange(4)):
            at = rng.randrange(len(number) + 1)
            number = number[:at] + rng.choice([" ", "-", ".", "(", ")", "\u00a0", "x"]) + number[at:]
        out.append(number)
    return out


def make_places(rng):
    names = [n for d in (*geo.divisions(), *geo.districts()) for n in (d.id, d.name, d.bn, *d.aliases)]
    names = list(dict.fromkeys(names))
    letters = "abcdefghijklmnopqrstuvwxyzকখগচজটডনপবমরলশসািীুোে্ '-"
    out = [*names, *letters, "", "district", "জেলা", "London", "ঢাকাdistrict", "Dhakadistrict"]
    # Every space character of either language, a zero-width non-joiner and an emoji.
    out += [f"Dha{chr(c)}ka" for c in range(0x10000) if chr(c).isspace() or c in (0xFEFF, 0x200C)]
    out += ["Dhaka 😀", "Dhaka😀😀", "Narayanganj 😀"]
    for name in names:
        out += [name.upper(), f"{name} district", f"{name} জেলা", f"{name} Division", f"{name}\u200c"]
        out += [name[:n] for n in range(1, len(name))]
        for typos in (1, 2, 3):
            text = name
            for _ in range(typos):
                at = rng.randrange(len(text) + 1)
                text = text[:at] + rng.choice(["", rng.choice(letters)]) + text[at + rng.randrange(2) :]
            out.append(text)
    return list(dict.fromkeys(out))


def test_same_answers():
    rng = random.Random(880)
    phones, places = make_phones(rng), make_places(rng)
    run = subprocess.run(
        ["node", str(SCRIPT)],
        input=json.dumps({"phones": phones, "places": places}),
        capture_output=True,
        encoding="utf-8",
        check=True,
    )
    js = json.loads(run.stdout)

    for value, expected in zip(phones, js["phones"], strict=True):
        actual = [
            phone.normalize(value),
            phone.is_valid(value),
            phone.to_e164(value),
            phone.operator(value),
            phone.format(value),
            phone.format(value, style="international"),
            phone.mask(value),
        ]
        assert actual == expected, value

    def id_of(place):
        return place.id if place else None

    for value, expected in zip(places, js["places"], strict=True):
        actual = [
            id_of(geo.find_district(value)),
            id_of(geo.find_division(value)),
            id_of(geo.division_of(value)),
            [[r.type, r.score, r.item.id] for r in geo.search(value, limit=100)],
        ]
        assert actual == expected, repr(value)

    assert [[d.id, d.name, d.bn, list(d.aliases)] for d in geo.divisions()] == js["divisions"]
    assert [
        [d.id, d.name, d.bn, d.division_id, list(d.aliases)] for d in geo.districts()
    ] == js["districts"]
