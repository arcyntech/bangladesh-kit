# bangladesh-mcp

**An MCP server that teaches AI assistants Bangladesh** — Taka formatting and amount-in-words (English & বাংলা), mobile number validation with operator detection, and lookup of divisions, districts, upazilas, thanas, cities, unions and postcodes.

[![npm](https://img.shields.io/npm/v/bangladesh-mcp?color=f42a41)](https://www.npmjs.com/package/bangladesh-mcp)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/arcyntech/bangladesh-kit/blob/main/LICENSE)

Language models often get lakh/crore grouping wrong, invent Bangla number words, and confuse old and new district spellings. This server gives them deterministic, tested tools instead, built on [`bd-taka`](https://github.com/arcyntech/bangladesh-kit/tree/main/packages/bd-taka), [`bd-phone`](https://github.com/arcyntech/bangladesh-kit/tree/main/packages/bd-phone) and [`bangladesh-geo`](https://github.com/arcyntech/bangladesh-kit/tree/main/packages/bangladesh-geo) from [bangladesh-kit](https://github.com/arcyntech/bangladesh-kit).

It runs locally over stdio, makes no network requests and needs no API keys.

## Install

### Claude Code

```bash
claude mcp add bangladesh -- npx -y bangladesh-mcp
```

### Claude Desktop

Add this to `claude_desktop_config.json` (Settings → Developer → Edit Config), then restart Claude Desktop:

```json
{
  "mcpServers": {
    "bangladesh": {
      "command": "npx",
      "args": ["-y", "bangladesh-mcp"]
    }
  }
}
```

### Any other MCP client

Run the `bangladesh-mcp` command (`npx -y bangladesh-mcp`) as a stdio server.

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

## Use programmatically

```js
import { createServer, callTool } from 'bangladesh-mcp';

callTool('taka_in_words', { amount: 1234567.5, lang: 'bn' });
// { content: [{ type: 'text', text: '{ "words": "বারো লক্ষ চৌত্রিশ হাজার পাঁচশত সাতষট্টি টাকা পঞ্চাশ পয়সা", … }' }], … }

const server = createServer(); // connect to any MCP transport
```

## Notes

- Operator detection is by prefix; numbers can be ported between operators.
- Where the place names and postcodes come from is described in [bangladesh-geo](https://github.com/arcyntech/bangladesh-kit/tree/main/packages/bangladesh-geo#data).
- Requires Node 20+.

## Python

If you have Python but not Node.js, the same server is on [PyPI](https://pypi.org/project/bangladesh-mcp/): `claude mcp add bangladesh -- uvx bangladesh-mcp`. It needs [uv](https://docs.astral.sh/uv/) and Python 3.11+.

## License

MIT © 2026 [Arcyn Tech](https://arcyntech.com)
