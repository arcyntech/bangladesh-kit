# Contributing to bangladesh-kit

Thanks for helping make Bangladeshi software easier to build. Bug reports, data corrections, docs and code are all welcome.

## Getting started

```bash
git clone https://github.com/arcyntech/bangladesh-kit.git
cd bangladesh-kit
npm install        # links the workspaces together
npm test           # runs every package's tests
```

Node 18 or newer is required. There is no build step: each library ships hand-written CommonJS (`index.cjs`), a thin ESM wrapper (`index.mjs`) and hand-written types.

## Layout

```
packages/
  bd-taka/          money formatting, parsing, words
  bd-phone/         mobile numbers
  bangladesh-geo/           divisions and districts
  bangladesh-mcp/   MCP server built on the three libraries
```

## Ground rules

- **Zero runtime dependencies** for `bd-taka`, `bd-phone` and `bangladesh-geo`. Only `bangladesh-mcp` may depend on other packages.
- **Tests with every change.** We use the built-in `node:test` runner. Cover edge cases (0, negatives, very large numbers, Bangla digits, malformed input).
- **Keep the types in sync.** If you change the public API, update `index.d.mts` (ESM) and `index.d.ts` / `index.d.cts` (CommonJS, identical files — a test checks this).
- **Cite sources for data.** Bangla number words, place names and operator prefixes must be backed by a reliable source (government sites, BBS, BTRC, a standard dictionary). Link it in the PR.
- **Keep it small.** These are building blocks. Prefer a focused function with clear options over a framework.

## Commit messages

We use [Conventional Commits](https://www.conventionalcommits.org/): `feat(bangladesh-geo): add upazilas for Sylhet`, `fix(bd-taka): correct Bangla word for 79`, `docs: …`.

## Releasing (maintainers)

1. Bump versions in the affected `packages/*/package.json` and update `CHANGELOG.md`.
2. Tag: `git tag v0.x.y && git push --tags`.
3. The `Release` workflow publishes every workspace to npm with provenance.

## Good first contributions

- **Upazilas / thanas** for `bangladesh-geo` (out of scope for v0.1 — PRs very welcome, one division at a time is fine).
- Postcodes.
- More aliases for district spellings you see in real-world address data.
- Ordinals in Bangla (প্রথম, দ্বিতীয় …).

By participating you agree to follow our [Code of Conduct](./CODE_OF_CONDUCT.md).
