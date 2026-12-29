"""MCP server with the Taka, phone and district tools, for Claude and other AI clients.

Python port of the ``bangladesh-mcp`` npm package, with the same tools and results.
Run it with ``uvx bangladesh-mcp``.
"""

from __future__ import annotations

import json
from collections.abc import Callable
from decimal import Decimal
from importlib.metadata import version
from pathlib import Path
from typing import Any

import anyio
import bangladesh_geo as geo
import bd_phone as phone
import bd_taka as taka
import mcp_types as types
from bangladesh_geo import areas, cities, postcodes, unions
from mcp.server.lowlevel import Server
from mcp.server.stdio import stdio_server

__all__ = ["TOOLS", "call_tool", "create_server", "main"]

#: Name, description and input schema of every tool.
TOOLS: list[dict[str, Any]] = json.loads(
    Path(__file__).with_name("_tools.json").read_text("utf-8")
)


def _amount(value: object) -> Decimal:
    number = taka.parse(value)
    if number is None:
        raise ValueError(f"Not a valid amount: {value!r}")
    return number


def _json_number(value: Decimal) -> int | float:
    return int(value) if value == value.to_integral_value() else float(value)


def _division(d: geo.Division) -> dict[str, Any]:
    return {"id": d.id, "name": d.name, "bn": d.bn, "aliases": list(d.aliases)}


def _taka_format(
    amount: object, decimals: int = 2, bangla: bool = False, symbol: bool | str = True
) -> dict[str, Any]:
    number = _amount(amount)
    return {
        "amount": _json_number(number),
        "formatted": taka.format(number, decimals=decimals, bangla=bangla, symbol=symbol),
        "compact": taka.compact(number, lang="bn" if bangla else "en"),
    }


def _taka_in_words(amount: object, lang: taka.Lang = "en", only: bool = False) -> dict[str, Any]:
    number = _amount(amount)
    words = taka.in_words(number, lang=lang, only=only)
    return {"amount": _json_number(number), "lang": lang, "words": words}


def _phone_validate(phone_: object) -> dict[str, Any]:
    parsed = phone.parse(phone_)
    return {
        "input": parsed.input,
        "normalized": parsed.normalized,
        "valid": parsed.valid,
        "operator": parsed.operator,
        "e164": parsed.e164,
        "pretty": phone.format(phone_),
    }


def _geo_lookup(query: str) -> dict[str, Any]:
    district = geo.find_district(query)
    division = geo.find_division(query)
    parent = geo.division_of(district) if district else None
    return {
        "query": query,
        "found": bool(district or division),
        "district": district
        and parent
        and {
            "id": district.id,
            "name": district.name,
            "bn": district.bn,
            "divisionId": district.division_id,
            "aliases": list(district.aliases),
            "division": _division(parent),
        },
        "division": division
        and {**_division(division), "districts": [d.name for d in geo.districts(division)]},
        "matches": [
            {"type": r.type, "id": r.item.id, "name": r.item.name, "bn": r.item.bn}
            for r in geo.search(query, limit=10)
        ],
    }


def _geo_list_districts(division: str | None = None) -> dict[str, Any]:
    districts = geo.districts(division)
    result: dict[str, Any] = {
        "count": len(districts),
        "districts": [
            {"id": d.id, "name": d.name, "bn": d.bn, "divisionId": d.division_id} for d in districts
        ],
    }
    if division:
        found = geo.find_division(division)
        result["division"] = found and _division(found)
    else:
        result["divisions"] = [{"id": d.id, "name": d.name, "bn": d.bn} for d in geo.divisions()]
    return result


def _area(
    place: areas.Upazila
    | areas.Thana
    | cities.CityCorporation
    | cities.Metro
    | cities.Municipality
    | unions.Union
    | None,
) -> dict[str, Any] | None:
    if place is None:
        return None
    out: dict[str, Any] = {"id": place.id, "name": place.name, "bn": place.bn}
    if isinstance(place, cities.CityCorporation | cities.Metro):
        out["short"] = place.short
    if isinstance(place, unions.Union):
        out["upazilaId"] = place.upazila_id
    out["districtId"] = place.district_id
    if isinstance(place, areas.Thana):
        out |= {"upazilaId": place.upazila_id, "metro": place.metro}
    out["aliases"] = list(place.aliases)
    return out


def _geo_lookup_area(query: str, district: str | None = None) -> dict[str, Any]:
    one = {
        "upazila": _area(areas.find_upazila(query, district=district)),
        "thana": _area(areas.find_thana(query, district=district)),
        "cityCorporation": _area(cities.find_city_corporation(query, district=district)),
        "metro": _area(cities.find_metro(query, district=district)),
        "municipality": _area(cities.find_municipality(query, district=district)),
        "union": _area(unions.find_union(query, district=district)),
    }
    hits: list[areas.AreaSearchResult | cities.CitySearchResult] = [
        *areas.search_areas(query, district=district, limit=10),
        *cities.search_cities(query, district=district, limit=10),
    ]
    return {
        "query": query,
        "found": any(one.values()),
        **one,
        "matches": [
            *(
                {
                    "type": r.type,
                    "id": r.item.id,
                    "name": r.item.name,
                    "bn": r.item.bn,
                    "districtId": r.item.district_id,
                }
                for r in hits
            ),
            *(
                {
                    "type": "union",
                    "id": u.id,
                    "name": u.name,
                    "bn": u.bn,
                    "districtId": u.district_id,
                    "upazilaId": u.upazila_id,
                }
                for u in unions.search_unions(query, district=district, limit=10)
            ),
        ],
    }


def _geo_list_areas(district: str, upazila: str | None = None) -> dict[str, Any]:
    d = geo.find_district(district)
    if d is None:
        raise ValueError(f"Unknown district: {district!r}")
    out: dict[str, Any] = {
        "district": {"id": d.id, "name": d.name, "bn": d.bn, "divisionId": d.division_id},
        "upazilas": [{"id": u.id, "name": u.name, "bn": u.bn} for u in areas.upazilas(d)],
        "thanas": [
            {"id": t.id, "name": t.name, "bn": t.bn, "metro": t.metro} for t in areas.thanas(d)
        ],
        "cityCorporations": [
            {"id": c.id, "name": c.name, "bn": c.bn, "short": c.short}
            for c in cities.city_corporations(d)
        ],
        "municipalities": [
            {"id": m.id, "name": m.name, "bn": m.bn} for m in cities.municipalities(d)
        ],
    }
    if upazila:
        out["unions"] = [
            {"id": u.id, "name": u.name, "bn": u.bn}
            for u in unions.unions(upazila=upazila, district=d)
        ]
    return out


def _postcode(p: postcodes.Postcode) -> dict[str, Any]:
    return {"code": p.code, "office": p.office, "bn": p.bn, "districtId": p.district_id}


def _geo_postcode(query: str, district: str | None = None) -> dict[str, Any]:
    found = postcodes.find_postcode(query)
    matches = [] if found else postcodes.search_postcodes(query, district=district, limit=20)
    return {
        "query": query,
        "found": bool(found or matches),
        "postcode": found and _postcode(found),
        "matches": [_postcode(p) for p in matches],
    }


_HANDLERS: dict[str, Callable[..., dict[str, Any]]] = {
    "taka_format": _taka_format,
    "taka_in_words": _taka_in_words,
    "phone_validate": lambda phone: _phone_validate(phone),
    "geo_lookup": _geo_lookup,
    "geo_list_districts": _geo_list_districts,
    "geo_lookup_area": _geo_lookup_area,
    "geo_list_areas": _geo_list_areas,
    "geo_postcode": _geo_postcode,
}


def call_tool(name: str, arguments: dict[str, Any] | None = None) -> dict[str, Any]:
    """Run a tool and return an MCP ``CallToolResult`` as a plain dictionary."""
    handler = _HANDLERS.get(name)
    if handler is None:
        return {"isError": True, "content": [{"type": "text", "text": f"Unknown tool: {name}"}]}
    try:
        result = handler(**(arguments or {}))
    except (TypeError, ValueError) as error:
        return {"isError": True, "content": [{"type": "text", "text": f"Error: {error}"}]}
    text = json.dumps(result, ensure_ascii=False, indent=2)
    return {"content": [{"type": "text", "text": text}], "structuredContent": result}


def create_server() -> Server[Any]:
    """Create the server, ready to run on any MCP transport."""
    async def list_tools(_context: Any, _params: Any) -> types.ListToolsResult:
        return types.ListToolsResult.model_validate({"tools": TOOLS})

    async def run_tool(_context: Any, params: types.CallToolRequestParams) -> types.CallToolResult:
        return types.CallToolResult.model_validate(call_tool(params.name, params.arguments))

    return Server(
        "bangladesh-mcp",
        version=version("bangladesh-mcp"),
        on_list_tools=list_tools,
        on_call_tool=run_tool,
    )


def main() -> None:
    """Run the server on stdin and stdout."""
    server = create_server()

    async def run() -> None:
        async with stdio_server() as (read, write):
            await server.run(read, write, server.create_initialization_options())

    anyio.run(run)
