# bangladesh-mcp for Python

[![PyPI](https://img.shields.io/pypi/v/bangladesh-mcp?color=3775a9)](https://pypi.org/project/bangladesh-mcp/)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/arcyntech/bangladesh-kit/blob/main/LICENSE)

An MCP server that gives Claude and other AI assistants eight tools for Bangladesh: format Taka, write an amount in words in English or Bangla, check a mobile number, look up a district, upazila, thana, city, union or postcode, and list the places in a division or district.

It runs on your computer, makes no network requests and needs no API key. It has the same tools and answers as the [`bangladesh-mcp` npm package](https://www.npmjs.com/package/bangladesh-mcp), so pick whichever you already have the tools for: this one needs [uv](https://docs.astral.sh/uv/) and Python 3.11+, the other needs Node.js.

## Claude Code

```bash
claude mcp add bangladesh -- uvx bangladesh-mcp
```

## Claude Desktop

Add this to `claude_desktop_config.json` (Settings → Developer → Edit Config), then restart Claude Desktop:

```json
{
  "mcpServers": {
    "bangladesh": {
      "command": "uvx",
      "args": ["bangladesh-mcp"]
    }
  }
}
```

For any other MCP client, run `uvx bangladesh-mcp` as a stdio server.

## Tools

| Tool | Input | Output |
| --- | --- | --- |
| `taka_format` | `amount` (number or string like `"৳১২,৩৪৫"`), `decimals?`, `bangla?`, `symbol?` | `{ amount, formatted: "৳12,34,567.50", compact: "12.35 Lakh" }` |
| `taka_in_words` | `amount`, `lang?` (`"en"` \| `"bn"`), `only?` | `{ amount, lang, words }` |
| `phone_validate` | `phone` | `{ input, normalized, valid, operator, e164, pretty }` |
| `geo_lookup` | `query` (English, Bangla, old spelling or small typo) | `{ found, district (with division), division (with district names), matches }` |
| `geo_list_districts` | `division?` (id, English or Bangla) | `{ count, districts[], divisions[] or division }` |
| `geo_lookup_area` | `query` (upazila, thana, city corporation, metropolitan area, municipality or union; Banglish is fine), `district?` | `{ found, upazila, thana, cityCorporation, metro, municipality, union, matches }` |
| `geo_list_areas` | `district`, `upazila?` | `{ district, upazilas[], thanas[], cityCorporations[], municipalities[] }`, and `unions[]` of the upazila |
| `geo_postcode` | `query` (a code or a post office name), `district?` | `{ found, postcode, matches }` |

Results are returned as JSON text (and as `structuredContent`). Bad input returns an error result instead of crashing the server.

## Try asking

- "Write ৳4,50,000 in Bangla words for a cheque."
- "Format 98765432.1 Taka with Bangla digits."
- "Is +880 1912 345678 a valid number? Which operator?"
- "Which division is Comilla in, and what is its Bangla name?"
- "List all districts of Rajshahi division in Bangla."
- "Which district is Monohorgonj upazila in?"
- "List the unions of Savar in Bangla."
- "What is the postcode of Savar?"

## Notes

- The operator comes from the prefix. People can keep their number when they switch operator.
- Where the place names and postcodes come from is described in [bangladesh-geo](https://github.com/arcyntech/bangladesh-kit/tree/main/python/packages/bangladesh-geo#data).
- To use the same functions in your own Python code, install [`bangladesh-kit`](https://pypi.org/project/bangladesh-kit/).

Part of [bangladesh-kit](https://github.com/arcyntech/bangladesh-kit).

## License

MIT © 2026 [Arcyn Tech](https://arcyntech.com)
