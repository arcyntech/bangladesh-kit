"""The Python and JavaScript packages must give the same answers and hold the same data."""

import json
import os
import random
import shutil
import subprocess
import sys
from pathlib import Path

import pytest

import bangladesh_geo as geo
from bangladesh_geo import areas, cities, postcodes, unions
import bd_phone as phone
import bd_taka as taka

SCRIPT = Path(__file__).with_name("parity.mjs")
JS_INSTALLED = (SCRIPT.parents[2] / "node_modules" / "bd-taka").exists()

pytestmark = pytest.mark.skipif(
    not os.environ.get("CI") and not (shutil.which("node") and JS_INSTALLED),
    reason="needs Node.js, the full repository and npm install",
)


# Spaces, dashes, dots and brackets are allowed in a number. The rest are not.
PHONE_CHARACTERS = [" ", "-", ".", "(", ")", "\u00a0", "\u2013", "\u202a", "\ufeff", "\n", "+", "x", "ক", "$", ",", "/"]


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
            number = number[:at] + rng.choice(PHONE_CHARACTERS) + number[at:]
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


def make_areas(rng):
    places = [*areas.upazilas(), *areas.thanas(), *geo.districts()]
    names = {n for a in places for n in (a.id, a.name, a.bn, *a.aliases)}
    every_city = [*cities.city_corporations(), *cities.metros(), *cities.municipalities()]
    names |= {n for c in every_city for n in (c.name, c.bn, *c.aliases)}
    names = sorted(names | {n for p in postcodes.postcodes() for n in (p.office, p.bn)})
    letters = "aeiouhsjzbvwkcgnptdlmryক খশসািীুো্ং'-,/"
    out = ["", "upazila", "থানা", "Savar PS", "savar upozila", "Kaliganj, Gazipur", "Savar 😀", "1", "13", "১৩৪০"]
    out += ["Tongi", "Uttara, Dhaka", "Dhaka City", "DNCC", "dmp", "RpMP", "Bogra city corporation"]
    out += ["Savar Pourashava", "সাভার পৌরসভা", "ঢাকা উত্তর সিটি কর্পোরেশন", "Metro", "City, Dhaka", ","]
    out += ["Dhaka-1207", "1207 1208", "12070", "٠١٢"]
    for name in rng.sample(names, 400):
        out += [name, name[: rng.randrange(1, len(name) + 1)], f"{name}, {rng.choice(places).name}"]
        for typos in (1, 2):
            text = name
            for _ in range(typos):
                at = rng.randrange(len(text) + 1)
                text = text[:at] + rng.choice(["", rng.choice(letters)]) + text[at + rng.randrange(2) :]
            out.append(text)
    return list(dict.fromkeys(out))


def make_unions(rng):
    out = ["", ",", "union", "Ashulia Union", "Ashulia, Savar, Dhaka", "Rampur, Cumilla", "আশুলিয়া ইউনিয়ন"]
    out += ["Fatullah, Narayanganj", "Ashulia, London", "Ashulia,", "Kaliganj, Kaliganj"]
    for u in rng.sample(unions.unions(), 150):
        name = rng.choice([u.name, u.bn, *u.aliases])
        at = rng.randrange(len(name) + 1)
        out += [u.id, name, name[: at + 1], name[:at] + name[at + 1 :], f"{name}, {u.upazila_id}"]
        out += [f"{name}, {u.district_id}", f"{name} union, {rng.choice(geo.districts()).bn}"]
    return list(dict.fromkeys(out))


def make_amounts(rng):
    out = [*range(101), 0.5, 0.01, 0.001, 0.005, 1.005, 1.995, 0.995, 99.995, 999.5, 99999.999]
    out += [999, 1000, 99999, 100000, 9999999, 10**7, 10**9, 10**12, 10**14, 10**7 + 1, 0.1 + 0.2]
    # Above this, JavaScript shows float noise in the third decimal and Python does not.
    for digits in range(1, 13):
        for decimals in (0, 1, 2, 3, 4):
            out += [round(rng.random() * 10**digits, decimals) for _ in range(12)]
    return [*out, *(-n for n in out)]


def make_texts(rng, amounts):
    out = ["", "-", ".", "()", "abc", "1.2.3", "5.", ".5", "+5", "--5", "-(5)", "(-5)", "1e5", "12 34"]
    out += ["৳১২,৩৪৫", "Tk. 1,000", "tk1000", "BDT 2,500.75", "১,০০০ টাকা", "5,000/-", "5,000/- ", "/-"]
    out += ["100 Taka", "TAKA 5", "Infinity", "NaN", "٥٠٠", "½", "1\u00a0000", "1_000", "5 taka only"]
    for amount in rng.sample(amounts, 400):
        out.append(taka.format(amount, bangla=rng.random() < 0.5, space=rng.random() < 0.5))
        out.append(rng.choice(["Tk ", "tk.", "BDT", "", "("]) + str(amount) + rng.choice(["", "/-", " টাকা", ")"]))
    return out


CALLS = [
    ("taka_format", {"amount": 1234567.5}),
    ("taka_format", {"amount": "৳১২,৩৪৫", "bangla": True, "decimals": 0}),
    ("taka_format", {"amount": -950, "symbol": "Tk "}),
    ("taka_format", {"amount": 5, "symbol": False}),
    ("taka_format", {"amount": 5, "decimals": -1}),
    ("taka_format", {"amount": "abc"}),
    ("taka_format", {}),
    ("taka_in_words", {"amount": 1234567.5}),
    ("taka_in_words", {"amount": "৳4,50,000", "lang": "bn", "only": True}),
    ("taka_in_words", {"amount": 5, "lang": "fr"}),
    ("phone_validate", {"phone": "+880 1712-345678"}),
    ("phone_validate", {"phone": "01212345678"}),
    ("phone_validate", {"phone": "12345"}),
    ("geo_lookup", {"query": "Comilla"}),
    ("geo_lookup", {"query": "Shylet"}),
    ("geo_lookup", {"query": "ময়মনসিংহ"}),
    ("geo_lookup", {"query": "pur"}),
    ("geo_lookup", {"query": "Atlantis"}),
    ("geo_list_districts", {}),
    ("geo_list_districts", {"division": "চট্টগ্রাম"}),
    ("geo_list_districts", {"division": "nowhere"}),
    ("geo_lookup_area", {"query": "Shavar"}),
    ("geo_lookup_area", {"query": "Kaliganj"}),
    ("geo_lookup_area", {"query": "Kotwali", "district": "Sylhet"}),
    ("geo_lookup_area", {"query": "Savar", "district": "nowhere"}),
    ("geo_lookup_area", {"query": "DNCC"}),
    ("geo_lookup_area", {"query": "Dhaka City"}),
    ("geo_lookup_area", {"query": "Ashulia, Savar"}),
    ("geo_list_areas", {"district": "Dhaka"}),
    ("geo_list_areas", {"district": "Dhaka", "upazila": "Savar"}),
    ("geo_list_areas", {"district": "Dhaka", "upazila": "nowhere"}),
    ("geo_list_areas", {"district": "nowhere"}),
    ("geo_postcode", {"query": "Dhaka-১২০৭"}),
    ("geo_postcode", {"query": "Shavar"}),
    ("geo_postcode", {"query": "9999"}),
    ("no_such_tool", {}),
]


def test_same_answers():
    rng = random.Random(880)
    phones, places, amounts = make_phones(rng), make_places(rng), make_amounts(rng)
    texts, area_names = make_texts(rng, amounts), make_areas(rng)
    union_names = make_unions(rng)
    inputs = {"areas": area_names, "unions": union_names, "phones": phones, "places": places, "amounts": amounts, "texts": texts, "calls": CALLS}
    run = subprocess.run(
        ["node", str(SCRIPT)],
        input=json.dumps(inputs),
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

    for value, expected in zip(area_names, js["areas"], strict=True):
        code = postcodes.find_postcode(value)
        actual = [
            id_of(areas.find_upazila(value)),
            id_of(areas.find_thana(value)),
            id_of(areas.find_upazila(value, district="Dhaka")),
            [[r.type, r.score, r.item.id] for r in areas.search_areas(value)],
            code and code.code,
            [p.code for p in postcodes.search_postcodes(value)],
        ]
        assert actual == expected, repr(value)

    for value, expected in zip(area_names, js["cities"], strict=True):
        actual = [
            id_of(cities.find_city_corporation(value)),
            id_of(cities.find_metro(value)),
            id_of(cities.find_municipality(value)),
            [[r.type, r.score, r.item.id] for r in cities.search_cities(value)],
        ]
        assert actual == expected, repr(value)

    for value, expected in zip(union_names, js["unions"], strict=True):
        actual = [
            id_of(unions.find_union(value)),
            id_of(unions.find_union(value, district="Cumilla")),
            [u.id for u in unions.search_unions(value)],
        ]
        assert actual == expected, repr(value)

    for value, expected in zip(amounts, js["amounts"], strict=True):
        actual = [
            taka.format(value),
            taka.format(value, bangla=True, decimals=1, symbol="Tk", space=True),
            taka.format(value, symbol=False, decimals=0),
            taka.format_number(value),
            taka.format_number(value, decimals=3),
            taka.number_to_words(value),
            taka.number_to_words(value, lang="bn"),
            taka.in_words(value),
            taka.in_words(value, lang="bn", only=True),
            taka.compact(value),
            taka.compact(value, lang="bn", max_decimals=0),
        ]
        assert actual == expected, value

    for value, expected in zip(texts, js["texts"], strict=True):
        actual = taka.parse(value)
        assert (actual if actual is None else float(actual)) == expected, repr(value)

    assert [[d.id, d.name, d.bn, list(d.aliases)] for d in geo.divisions()] == js["divisions"]
    assert [
        [d.id, d.name, d.bn, d.division_id, list(d.aliases)] for d in geo.districts()
    ] == js["districts"]
    assert [
        [u.id, u.name, u.bn, u.district_id, list(u.aliases)] for u in areas.upazilas()
    ] == js["upazilas"]
    assert [
        [t.id, t.name, t.bn, t.district_id, t.upazila_id, t.metro, list(t.aliases)]
        for t in areas.thanas()
    ] == js["thanas"]
    for name, places in (("cityCorporations", cities.city_corporations()), ("metros", cities.metros())):
        assert [
            [c.id, c.name, c.bn, c.short, c.district_id, list(c.aliases)] for c in places
        ] == js[name]
    assert [
        [m.id, m.name, m.bn, m.district_id, list(m.aliases)] for m in cities.municipalities()
    ] == js["municipalities"]
    assert [
        [u.id, u.name, u.bn, u.upazila_id, u.district_id, list(u.aliases)] for u in unions.unions()
    ] == js["unionList"]
    assert [[p.code, p.office, p.bn, p.district_id] for p in postcodes.postcodes()] == js["postcodes"]

    if sys.version_info >= (3, 11):  # The MCP SDK does not support Python 3.10.
        from bangladesh_mcp import TOOLS, call_tool

        for (name, arguments), (is_error, content) in zip(CALLS, js["calls"], strict=True):
            actual = call_tool(name, arguments)
            assert actual.get("isError", False) == is_error, (name, arguments)
            assert actual.get("structuredContent") == content, (name, arguments)
        assert js["tools"] == TOOLS
