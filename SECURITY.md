# Security Policy

## Supported versions

| Package | Supported |
| --- | --- |
| Latest `0.x` release of each package | Yes |
| Older releases | No — please upgrade |

## Reporting a vulnerability

Please **do not open a public issue** for security problems.

Use GitHub's [private vulnerability reporting](https://github.com/arcyntech/bangladesh-kit/security/advisories/new) or email **contact@arcyntech.com** with:

- the affected package and version,
- a description and, if possible, a minimal reproduction,
- the impact you expect.

We aim to acknowledge reports within 3 working days and to ship a fix or mitigation as quickly as the severity requires. We are happy to credit reporters in the release notes.

## Scope notes

- `bd-taka`, `bd-phone`, `bangladesh-geo` and the Python package are pure functions with no I/O and no dependencies.
- `bangladesh-mcp` runs locally over stdio, makes no network requests and reads no files. Its only dependency outside this repo is the official MCP SDK (`@modelcontextprotocol/sdk`, or `mcp` in Python).
- Releases are published from CI with [npm provenance](https://docs.npmjs.com/generating-provenance-statements), and to PyPI with [attestations](https://docs.pypi.org/attestations/).
