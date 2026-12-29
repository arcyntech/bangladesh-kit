import test from 'node:test';
import assert from 'node:assert/strict';
import { currentVersion, filesAt, nextVersion, read, releaseChangelog } from './versions.mjs';

test('the packages of every language have the same version', () => {
  for (const [file, expected] of Object.entries(filesAt(currentVersion()))) {
    assert.equal(read(file), expected, `${file} does not match version ${currentVersion()} in package.json`);
  }
});

test('a new version reaches every file', () => {
  const files = filesAt('9.8.7');
  assert.equal(Object.keys(files).length, 20);
  const { 'dart/bangladesh_mcp/lib/src/version.dart': dartVersion, ...rest } = files;
  assert.match(dartVersion, /packageVersion = '9\.8\.7'/);
  assert.equal(files['dart/bangladesh_kit/pubspec.yaml'].match(/: \^9\.8\.7$/gm).length, 3);
  assert.match(files['dart/bangladesh_mcp/pubspec.yaml'], /dart_mcp: \^0\.5/);
  for (const [file, text] of Object.entries(rest)) {
    assert.match(text, file.endsWith('.md') ? /bangladesh-kit:9\.8\.7"/ : /^\s*"?version"?\s*[:=] ?"?9\.8\.7"?/m, file);
  }
  assert.equal(JSON.parse(files['packages/bangladesh-mcp/package.json']).dependencies['bd-phone'], '^9.8.7');
  assert.equal(files['python/packages/bangladesh-kit/pyproject.toml'].match(/~=9\.8\.7/g).length, 4);
  assert.match(files['python/packages/bangladesh-mcp/pyproject.toml'], /"mcp>=2/);
  assert.match(JSON.parse(files['packages/bangladesh-mcp/package.json']).dependencies['@modelcontextprotocol/sdk'], /^\^1\./);
});

test('nextVersion', () => {
  assert.equal(nextVersion('0.1.9', 'patch'), '0.1.10');
  assert.equal(nextVersion('0.1.9', 'minor'), '0.2.0');
  assert.equal(nextVersion('0.1.9', 'major'), '1.0.0');
  assert.equal(nextVersion('0.1.9', '0.1.10'), '0.1.10');
  for (const bad of ['0.1.9', '0.1.8', '0.0.99', 'v0.2.0', '0.2', '0.2.0-beta.1', '00.2.0', 'big']) {
    assert.throws(() => nextVersion('0.1.9', bad), undefined, bad);
  }
});

test('releaseChangelog', () => {
  const old = '## [0.1.0] — 2026-12-06\n\n- First.\n\n[0.1.0]: https://example.com\n';
  const text = releaseChangelog(`# Changelog\n\n## [Unreleased]\n\n- New.\n\n${old}`, '0.2.0', '2027-01-01');
  assert.match(text, /## \[Unreleased\]\n\n## \[0\.2\.0\] — 2027-01-01\n\n- New\.\n\n## \[0\.1\.0\]/);
  assert.match(text, /\n\n\[0\.2\.0\]: .*\/releases\/tag\/v0\.2\.0\n\[0\.1\.0\]: /);
  assert.throws(() => releaseChangelog(`## [Unreleased]\n\n${old}`, '0.2.0', '2027-01-01'), /no notes/);
  assert.throws(() => releaseChangelog(old, '0.2.0', '2027-01-01'), /no notes/);
});
