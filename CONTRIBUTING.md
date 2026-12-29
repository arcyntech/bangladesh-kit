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

The Python packages are in `python/packages/`. They need [uv](https://docs.astral.sh/uv/), and `npm install` from the step above:

```bash
cd python
uv run pytest      # also compares the answers with the JavaScript packages
uv run mypy
```

The packages for Flutter and Kotlin are in `dart/` and `kotlin/`. Their tests need Node.js and `npm install` too, because they compare the answers:

```bash
cd dart/bangladesh_kit && dart pub get && dart test   # and the same in dart/bangladesh_mcp
cd kotlin && ./gradlew test   # Java 17 or newer
```

## Layout

```
packages/
  bd-taka/          money formatting, parsing, words
  bd-phone/         mobile numbers
  bangladesh-geo/   every place and the postcodes
  bangladesh-mcp/   MCP server built on the three libraries
  bangladesh-kit/   all three libraries in one install
python/packages/    the same five packages for Python
dart/               the same five packages for Flutter and Dart (Taka is bd_bdt, the name bd_taka was taken)
kotlin/             the same five packages for Kotlin and Android
scripts/            the release command, and the data and test cases for Dart and Kotlin
```

## Ground rules

- **Zero runtime dependencies** for `bd-taka`, `bd-phone` and `bangladesh-geo`, in JavaScript and in Python. Only `bangladesh-mcp` may depend on packages from outside this project.
- **Tests with every change.** We use the built-in `node:test` runner, and pytest for Python. Cover edge cases (0, negatives, very large numbers, Bangla digits, malformed input).
- **Keep the types in sync.** If you change the public API, update `index.d.mts` (ESM) and `index.d.ts` / `index.d.cts` (CommonJS, identical files — a test checks this).
- **Keep JavaScript and Python the same.** If you change what a JavaScript package does, change `python/` too. After editing place names, Bangla number words or MCP tool descriptions, run `node python/scripts/sync_data.mjs`. A test fails if the two differ.
- **Flutter and Kotlin too.** After editing place names or MCP tool descriptions, also run `node scripts/sync_mobile_data.mjs`, and change `dart/` and `kotlin/` when you change what a function does.
- **Cite sources for data.** Bangla number words, place names and operator prefixes must be backed by a reliable source (government sites, BBS, BTRC, a standard dictionary). Link it in the PR.
- **Keep it small.** These are building blocks. Prefer a focused function with clear options over a framework.

## Commit messages

We use [Conventional Commits](https://www.conventionalcommits.org/): `feat(bangladesh-geo): add a thana in Sylhet`, `fix(bd-taka): correct Bangla word for 79`, `docs: …`.

## Releasing (maintainers)

All packages, in every language, share one version number. One command releases them together.

1. Write what changed under `## [Unreleased]` in `CHANGELOG.md` and commit it to `main`.
2. Try it: `npm run release -- minor --dry-run`. This runs every check and test, then puts the files back.
3. Release: `npm run release -- minor`. Use `patch`, `minor`, `major` or an exact version such as `0.2.0`.

The command sets the version everywhere, runs both test suites, commits, tags and pushes. The tag starts the `Release` workflow, which tests every language and publishes to npm, PyPI, pub.dev and Maven Central. A published version can never be replaced, only followed by a new one.

If one registry fails, fix the cause and choose "Re-run failed jobs" in GitHub Actions. Versions that are already published are skipped.

npm and PyPI need no stored tokens. They accept uploads from `release.yml` in this repository through trusted publishing, set once for each package. On PyPI, a new package also needs its own environment name in the publisher settings, the same as the package name.

pub.dev and Maven Central need this setup once. Until it is done, the workflow skips them and says so.

- **pub.dev:** the first version of each package has to be uploaded by hand: `dart pub publish` in its folder in `dart/`, signed in with the Google account that will own the package. Then open the package's Admin tab, turn on publishing from GitHub Actions for `arcyntech/bangladesh-kit`, and set the tag pattern to `v{{version}}`.
- **Maven Central:** sign up at [central.sonatype.com](https://central.sonatype.com), add the namespace `com.arcyntech` and verify it with the DNS record it shows. Then add four secrets to this repository: `MAVEN_CENTRAL_USERNAME` and `MAVEN_CENTRAL_PASSWORD` (a user token from that site), and `SIGNING_KEY` and `SIGNING_KEY_PASSWORD` (a GPG key, exported with `gpg --armor --export-secret-keys`). Publish the public half of the key to `keys.openpgp.org`.

## Good first contributions

- Postcodes that are wrong or missing in `bangladesh-geo`, checked with the [Post Office lookup](https://ekdak.com/thikana/postcode/).
- Thanas that are missing, with a source.
- More aliases for place spellings you see in real-world address data.
- Ordinals in Bangla (প্রথম, দ্বিতীয় …).

By participating you agree to follow our [Code of Conduct](./CODE_OF_CONDUCT.md).
