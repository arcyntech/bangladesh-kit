# bangladesh-kit for Python

The same five packages as on npm, with the same answers. Fully typed, Python 3.10+ (3.11+ for the MCP server).

| Package | Install | What it does |
| --- | --- | --- |
| [`bangladesh-kit`](./packages/bangladesh-kit) | `pip install bangladesh-kit` | The three libraries below in one install |
| [`bd-taka`](./packages/bd-taka) | `pip install bd-taka` | Taka formatting, parsing and amounts in words |
| [`bd-phone`](./packages/bd-phone) | `pip install bd-phone` | Mobile numbers: clean up, validate, find the operator |
| [`bangladesh-geo`](./packages/bangladesh-geo) | `pip install bangladesh-geo` | Divisions, districts, upazilas, thanas, cities, unions and postcodes |
| [`bangladesh-mcp`](./packages/bangladesh-mcp) | `uvx bangladesh-mcp` | MCP server for Claude and other AI clients |

There is a [FastAPI example](./packages/bangladesh-kit#with-fastapi) in the `bangladesh-kit` README.

## Development

Run `npm install` in the repository root once, because the tests also run the JavaScript packages. Then, from the `python` folder:

```bash
uv run pytest
uv run mypy
```

Place names, Bangla number words and MCP tool descriptions come from the JavaScript packages. Edit them there, then run `node python/scripts/sync_data.mjs` from the repository root.
