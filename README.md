<div align="center">

# 🇧🇩 bangladesh-kit

**Taka, phone numbers and geography for Bangladeshi software, done right.**

Small, tested, zero-dependency building blocks, plus an MCP server so AI assistants get them right too.

[![CI](https://github.com/arcyntech/bangladesh-kit/actions/workflows/ci.yml/badge.svg)](https://github.com/arcyntech/bangladesh-kit/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)
[![bangladesh-kit](https://img.shields.io/npm/v/bangladesh-kit?label=bangladesh-kit&color=062a42)](https://www.npmjs.com/package/bangladesh-kit)
[![PyPI](https://img.shields.io/pypi/v/bangladesh-kit?label=PyPI&color=3775a9)](https://pypi.org/project/bangladesh-kit/)
[![bd-taka](https://img.shields.io/npm/v/bd-taka?label=bd-taka&color=006a4e)](https://www.npmjs.com/package/bd-taka)
[![bd-phone](https://img.shields.io/npm/v/bd-phone?label=bd-phone&color=006a4e)](https://www.npmjs.com/package/bd-phone)
[![bangladesh-geo](https://img.shields.io/npm/v/bangladesh-geo?label=bangladesh-geo&color=006a4e)](https://www.npmjs.com/package/bangladesh-geo)
[![bangladesh-mcp](https://img.shields.io/npm/v/bangladesh-mcp?label=bangladesh-mcp&color=f42a41)](https://www.npmjs.com/package/bangladesh-mcp)
[![Zero dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](#packages)
![Node](https://img.shields.io/badge/node-%3E%3D20-339933.svg)

</div>

---

## Packages

| Package | What it does | Deps |
| --- | --- | --- |
| [`bangladesh-kit`](./packages/bangladesh-kit) | **All-in-one**: everything below (except the MCP server) from one install | 3 libs |
| [`bd-taka`](./packages/bd-taka) | ৳ formatting with lakh/crore grouping, Bangla digits, parsing, **amount in words** (English & বাংলা), compact `12.5 Lakh` | 0 |
| [`bd-phone`](./packages/bd-phone) | Normalize `+880` / `880` / `01…` numbers, validate, detect operator, E.164, pretty format, masking | 0 |
| [`bangladesh-geo`](./packages/bangladesh-geo) | **Divisions, districts, upazilas, thanas, city corporations, municipalities, unions and postcodes** in English & বাংলা, old and Banglish spellings, fuzzy lookup, search | 0 |
| [`bangladesh-mcp`](./packages/bangladesh-mcp) | **MCP server** exposing all of the above to Claude and other AI clients | MCP SDK |

All five are on **npm and PyPI** under the same names. The [Python packages](./python) need Python 3.10+ (3.11+ for the MCP server) and give the same answers.

For mobile apps:

| | Package | Notes |
| --- | --- | --- |
| **React Native** | the npm packages above | Works with Hermes and with old and new versions of Metro |
| **Flutter and Dart** | [`bangladesh_kit`](./dart/bangladesh_kit) | Also five packages, on pub.dev: [`bd_bdt`](./dart/bd_bdt) for Taka, [`bd_phone`](./dart/bd_phone), [`bangladesh_geo`](./dart/bangladesh_geo) and [`bangladesh_mcp`](./dart/bangladesh_mcp). Pure Dart, all platforms |
| **Kotlin and Android** | [`com.arcyntech:bangladesh-kit`](./kotlin) | All five packages are on Maven Central. The libraries are Java 8 bytecode |

They hold the same data, and tests compare their answers with the JavaScript ones.

Every JavaScript library ships **ESM + CommonJS + TypeScript types**, runs on Node 20+, Bun and Deno (and in browsers and React Native through their bundlers), and has no runtime dependencies.

## Quick look

```bash
npm install bangladesh-kit        # everything
# or pick only what you need
npm install bd-taka bd-phone bangladesh-geo
```

```bash
pip install bangladesh-kit        # the same for Python
pip install bd-taka bd-phone bangladesh-geo
```

```js
import { formatTaka, takaInWords, compact, parseTaka } from 'bd-taka';
import { normalize, isValid, operator } from 'bd-phone';
import { findDistrict, districts } from 'bangladesh-geo';
import { findUpazila } from 'bangladesh-geo/areas';
import { findCityCorporation } from 'bangladesh-geo/cities';
import { findUnion } from 'bangladesh-geo/unions';
import { findPostcode } from 'bangladesh-geo/postcodes';

formatTaka(1234567.5);                  // "৳12,34,567.50"
formatTaka(1234567.5, { bangla: true }); // "৳১২,৩৪,৫৬৭.৫০"
parseTaka('৳১২,৩৪৫');                    // 12345
compact(1250000);                       // "12.5 Lakh"

takaInWords(1234567.5);
// "Twelve Lakh Thirty-Four Thousand Five Hundred Sixty-Seven Taka and Fifty Paisa"
takaInWords(1234567.5, { lang: 'bn' });
// "বারো লক্ষ চৌত্রিশ হাজার পাঁচশত সাতষট্টি টাকা পঞ্চাশ পয়সা"

normalize('+880 1712-345678');          // "01712345678"
isValid('01712345678');                 // true
operator('01812345678');                // "Robi"

findDistrict('Comilla');                // { id: 'cumilla', name: 'Cumilla', bn: 'কুমিল্লা', divisionId: 'chattogram', … }
districts('mymensingh').map(d => d.name); // ["Jamalpur", "Mymensingh", "Netrokona", "Sherpur"]
findUpazila('Shavar').id;               // "dhaka-savar"
findCityCorporation('DNCC').name;       // "Dhaka North"
findUnion('Ashulia, Savar').id;         // "dhaka-savar-ashulia"
findPostcode('Dhaka-১৩৪০').office;       // "Savar"
```

### Give your AI assistant the same powers

```bash
claude mcp add bangladesh -- npx -y bangladesh-mcp
```

Or with Python: `claude mcp add bangladesh -- uvx bangladesh-mcp`

Then ask: *"Write ৳4,50,000 in Bangla words for a cheque"*, *"Which operator is 01912-345678?"* or *"List the districts of Sylhet division in Bangla"*. See [`bangladesh-mcp`](./packages/bangladesh-mcp) for Claude Desktop and other clients.

## Why

Almost every Bangladeshi product — e-commerce, payroll, invoicing, CRMs, delivery apps — re-implements the same things, and gets them subtly wrong:

- **Lakh/crore grouping.** `Intl.NumberFormat('en-IN')` gets close, but runtime ICU support varies, and there is no Taka-in-words at all.
- **Bangla numbers 1–99 are irregular.** You cannot build ৭৯ (ঊনআশি) from ৭ and ৯ — every word has to be listed, and most copy-pasted tables online contain mistakes.
- **Phone numbers arrive in a dozen shapes** — `+880 17…`, `88017…`, `017-…`, Bangla digits — and the operator table changed when Airtel merged into Robi.
- **District names changed spelling in 2018** (Chittagong → Chattogram, Comilla → Cumilla, Jessore → Jashore, Bogra → Bogura), so address data contains both.

There was no maintained, tested, dependency-free toolkit for this. Older packages are abandoned, untyped or cover one piece. `bangladesh-kit` is the shared foundation we wanted: each function is small, documented, typed and covered by tests, and data changes require a source.

## Scope and data notes

- **Operators** are detected by prefix (013/017 Grameenphone, 014/019 Banglalink, 015 Teletalk, 016/018 Robi). Since mobile number portability, a number can move to another operator — treat the result as the *original* operator.
- **Upazilas, thanas, cities, unions and postcodes** come from the National Portal, Bangladesh Police, GeoNames and Wikipedia. The [`bangladesh-geo` README](./packages/bangladesh-geo#data) says what is checked and what is not. Wards and neighbourhoods are not included.
- **Bangla spellings** follow common modern usage (for example ঊনত্রিশ, ছয়, ষোলো). Some variants (উনত্রিশ, ষোল) are also correct; open an issue if your context needs a different standard.

## Contributing

Issues and pull requests are very welcome — especially data corrections and more spelling aliases.

```bash
git clone https://github.com/arcyntech/bangladesh-kit.git
cd bangladesh-kit && npm install && npm test
```

Read [CONTRIBUTING.md](./CONTRIBUTING.md) before opening a PR. Please follow the [Code of Conduct](./CODE_OF_CONDUCT.md) and report security issues privately as described in [SECURITY.md](./SECURITY.md).

## License

[MIT](./LICENSE) © 2026 [Arcyn Tech](https://arcyntech.com) · [github.com/arcyntech](https://github.com/arcyntech)
