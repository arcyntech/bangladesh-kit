# Contributing to bangladesh-kit

Thanks for helping make Bangladeshi software easier to build. Bug reports, data corrections, docs and code are all welcome.

## Getting started

```bash
git clone https://github.com/arcyntech/bangladesh-kit.git
cd bangladesh-kit
npm install        # links the workspaces together
npm test           # runs every package's tests
```

Node 20 or newer is required. There is no build step: each library ships hand-written CommonJS (`index.cjs`), a thin ESM wrapper (`index.mjs`) and hand-written types.

The Python package is in `python/`. It needs [uv](https://docs.astral.sh/uv/), and `npm install` from the step above:

```bash
cd python
uv run pytest      # also compares the answers with the JavaScript packages
uv run mypy
```

## Layout

```
packages/
  bd-taka/          money formatting, parsing, words
  bd-phone/         mobile numbers
  bangladesh-geo/   divisions and districts
  bangladesh-mcp/   MCP server built on the three libraries
  bangladesh-kit/   all three libraries in one install
python/             the same tools for Python, in one package
scripts/            the release command
```

## Ground rules

- **Zero runtime dependencies** for `bd-taka`, `bd-phone`, `bangladesh-geo` and the Python package. Only `bangladesh-mcp` and the optional `mcp` extra in Python may depend on other packages.
- **Tests with every change.** We use the built-in `node:test` runner, and pytest for Python. Cover edge cases (0, negatives, very large numbers, Bangla digits, malformed input).
- **Keep the types in sync.** If you change the public API, update `index.d.mts` (ESM) and `index.d.ts` / `index.d.cts` (CommonJS, identical files — a test checks this).
- **Keep JavaScript and Python the same.** If you change what a JavaScript package does, change `python/` too. After editing place names, Bangla number words or MCP tool descriptions, run `node python/scripts/sync_data.mjs`. A test fails if the two differ.
- **Cite sources for data.** Bangla number words, place names and operator prefixes must be backed by a reliable source (government sites, BBS, BTRC, a standard dictionary). Link it in the PR.
- **Keep it small.** These are building blocks. Prefer a focused function with clear options over a framework.

## Commit messages

We use [Conventional Commits](https://www.conventionalcommits.org/): `feat(bangladesh-geo): add upazilas for Sylhet`, `fix(bd-taka): correct Bangla word for 79`, `docs: …`.

## Releasing (maintainers)

All five npm packages and the Python package share one version number. One command releases them together.

1. Write what changed under `## [Unreleased]` in `CHANGELOG.md` and commit it to `main`.
2. Try it: `npm run release -- minor --dry-run`. This runs every check and test, then puts the files back.
3. Release: `npm run release -- minor`. Use `patch`, `minor`, `major` or an exact version such as `0.2.0`.

The command sets the version everywhere, runs both test suites, commits, tags and pushes. The tag starts the `Release` workflow, which publishes to npm and PyPI. A published version can never be replaced on either registry, only followed by a new one.

If only one registry fails, fix the cause and choose "Re-run failed jobs" in GitHub Actions. Versions that are already published are skipped.

No tokens are stored. npm and PyPI accept uploads from `release.yml` in this repository through trusted publishing, set once for each package.

## Good first contributions

- **Upazilas / thanas** for `bangladesh-geo` (out of scope for v0.1 — PRs very welcome, one division at a time is fine).
- Postcodes.
- More aliases for district spellings you see in real-world address data.
- Ordinals in Bangla (প্রথম, দ্বিতীয় …).

By participating you agree to follow our [Code of Conduct](./CODE_OF_CONDUCT.md).
