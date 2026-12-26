"""MCP server with the Taka, phone and district tools, for Claude and other AI clients.

Python port of the ``bangladesh-mcp`` npm package, with the same tools and results.
It needs the ``mcp`` extra. Run it with
``uvx --from "bangladesh-kit[mcp]" bangladesh-mcp``.
"""

from __future__ import annotations

import json
import sys
from collections.abc import Callable
from decimal import Decimal
from importlib.metadata import version
from pathlib import Path
from typing import TYPE_CHECKING, Any

from . import geo, phone, taka

if TYPE_CHECKING:
    from mcp.server.lowlevel import Server

__all__ = ["TOOLS", "call_tool", "create_server", "main"]

#: Name, description and input schema of every tool.
TOOLS: list[dict[str, Any]] = json.loads(
    Path(__file__).with_name("_mcp_tools.json").read_text("utf-8")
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


_HANDLERS: dict[str, Callable[..., dict[str, Any]]] = {
    "taka_format": _taka_format,
    "taka_in_words": _taka_in_words,
    "phone_validate": lambda phone: _phone_validate(phone),
    "geo_lookup": _geo_lookup,
    "geo_list_districts": _geo_list_districts,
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
    import mcp_types as types
    from mcp.server.lowlevel import Server

    async def list_tools(_context: Any, _params: Any) -> types.ListToolsResult:
        return types.ListToolsResult.model_validate({"tools": TOOLS})

    async def run_tool(_context: Any, params: types.CallToolRequestParams) -> types.CallToolResult:
        return types.CallToolResult.model_validate(call_tool(params.name, params.arguments))

    return Server(
        "bangladesh-mcp",
        version=version("bangladesh-kit"),
        on_list_tools=list_tools,
        on_call_tool=run_tool,
    )


def main() -> None:
    """Run the server on stdin and stdout."""
    try:
        import anyio
        from mcp.server.stdio import stdio_server

        server = create_server()
    except ImportError:
        sys.exit('bangladesh-mcp needs Python 3.11+ and: pip install "bangladesh-kit[mcp]"')

    async def run() -> None:
        async with stdio_server() as (read, write):
            await server.run(read, write, server.create_initialization_options())

    anyio.run(run)


if __name__ == "__main__":
    main()
