import json
import subprocess
import sys

import pytest

pytest.importorskip("bangladesh_mcp", reason="needs Python 3.11+")

import anyio
import mcp

from bangladesh_mcp import TOOLS, call_tool, create_server


def test_every_tool_runs():
    arguments = {
        "taka_format": {"amount": 1234567.5},
        "taka_in_words": {"amount": 5},
        "phone_validate": {"phone": "01712345678"},
        "geo_lookup": {"query": "Comilla"},
        "geo_list_districts": {},
        "geo_lookup_area": {"query": "Shavar"},
        "geo_list_areas": {"district": "Dhaka"},
        "geo_postcode": {"query": "1207"},
    }
    assert {tool["name"] for tool in TOOLS} == set(arguments)
    for name, values in arguments.items():
        result = call_tool(name, values)
        assert json.loads(result["content"][0]["text"]) == result["structuredContent"]


def test_errors_are_results():
    for name, values in [
        ("no_such_tool", {}),
        ("taka_format", {"amount": "abc"}),
        ("taka_format", {"unknown": 1}),
        ("geo_list_districts", {"division": "nowhere"}),
    ]:
        assert call_tool(name, values)["isError"] is True


def test_client_can_call_the_server():
    async def run():
        async with mcp.Client(create_server()) as client:
            listed = await client.list_tools()
            answer = await client.call_tool("phone_validate", {"phone": "01812345678"})
            return listed, answer

    listed, answer = anyio.run(run)
    assert [tool.name for tool in listed.tools] == [tool["name"] for tool in TOOLS]
    assert answer.structured_content["operator"] == "Robi"


def test_answers_over_stdio():
    params = {"protocolVersion": "2025-06-18", "capabilities": {}, "clientInfo": {"name": "t", "version": "0"}}
    request = {"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": params}
    run = subprocess.run(
        [sys.executable, "-m", "bangladesh_mcp"],
        input=json.dumps(request) + "\n",
        capture_output=True,
        encoding="utf-8",
        timeout=60,
    )
    assert json.loads(run.stdout.splitlines()[0])["result"]["serverInfo"]["name"] == "bangladesh-mcp", run.stderr
