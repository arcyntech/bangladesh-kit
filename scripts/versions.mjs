// The places a version number is written, so every language always moves together.
// Used by release.mjs, and by release.test.mjs to fail when they differ.
import { readFileSync } from 'node:fs';

const ROOT = new URL('../', import.meta.url);
const REPO = 'https://github.com/arcyntech/bangladesh-kit';

export const read = (file) => readFileSync(new URL(file, ROOT), 'utf8');

/** The packages on pub.dev, in the order they have to be published. bd_taka belongs to someone else. */
export const DART = ['bd_bdt', 'bd_phone', 'bangladesh_geo', 'bangladesh_kit', 'bangladesh_mcp'];

export const currentVersion = () => JSON.parse(read('package.json')).version;

/** Every versioned file as it should look at this version: { path: text }. */
export function filesAt(version) {
  const { workspaces } = JSON.parse(read('package.json'));
  const names = workspaces.map((dir) => JSON.parse(read(`${dir}/package.json`)).name);
  const files = {};

  const bump = (pkg) => {
    pkg.version = version;
    for (const name of names) if (pkg.dependencies?.[name]) pkg.dependencies[name] = `^${version}`;
  };
  const edit = (file, change) => {
    const json = JSON.parse(read(file));
    change(json);
    files[file] = `${JSON.stringify(json, null, 2)}\n`;
  };

  for (const file of ['package.json', ...workspaces.map((dir) => `${dir}/package.json`)]) edit(file, bump);
  edit('package-lock.json', (lock) => {
    bump(lock);
    for (const key of ['', ...workspaces]) bump(lock.packages[key]);
  });
  // The Python packages have the same names and depend on each other in the same way.
  for (const name of names) {
    const file = `python/packages/${name}/pyproject.toml`;
    files[file] = read(file)
      .replace(/^version = ".*"$/m, `version = "${version}"`)
      .replace(/"([\w-]+)~=[\d.]+/g, (pin, dependency) => (names.includes(dependency) ? `"${dependency}~=${version}` : pin));
  }
  for (const name of DART) {
    const file = `dart/${name}/pubspec.yaml`;
    files[file] = read(file)
      .replace(/^version: .*$/m, `version: ${version}`)
      .replace(/^  (\w+): \^[\d.]+$/gm, (line, dependency) => (DART.includes(dependency) ? `  ${dependency}: ^${version}` : line));
  }
  files['dart/bangladesh_mcp/lib/src/version.dart'] = read('dart/bangladesh_mcp/lib/src/version.dart').replace(/'[\d.]+'/, `'${version}'`);
  files['kotlin/gradle.properties'] = read('kotlin/gradle.properties').replace(/^version=.*$/m, `version=${version}`);
  files['kotlin/README.md'] = read('kotlin/README.md').replace(/(com\.arcyntech:[\w-]+:)[\d.]+/g, `$1${version}`);
  return files;
}

/** "patch", "minor", "major" or an exact X.Y.Z that is higher than the current version. */
export function nextVersion(current, wanted) {
  const [major, minor, patch] = current.split('.').map(Number);
  if (wanted === 'major') return `${major + 1}.0.0`;
  if (wanted === 'minor') return `${major}.${minor + 1}.0`;
  if (wanted === 'patch') return `${major}.${minor}.${patch + 1}`;
  // No pre-releases: npm writes 1.0.0-beta.1 and PyPI writes 1.0.0b1.
  if (!/^(0|[1-9]\d*)(\.(0|[1-9]\d*)){2}$/.test(wanted)) throw new Error(`Not a version: ${wanted}. Use X.Y.Z, patch, minor or major.`);
  const [a, b, c] = wanted.split('.').map(Number);
  if ((a - major || b - minor || c - patch) <= 0) throw new Error(`${wanted} is not higher than ${current}.`);
  return wanted;
}

/** Turn the notes under "Unreleased" into the entry for this version. */
export function releaseChangelog(text, version, date) {
  const heading = '## [Unreleased]\n';
  const start = text.indexOf(heading);
  const notes = start < 0 ? '' : text.slice(start + heading.length).split(/^(?:## |\[)/m)[0];
  if (!/^- /m.test(notes)) throw new Error('CHANGELOG.md has no notes under "## [Unreleased]". Write what changed first.');
  return text
    .replace(heading, `${heading}\n## [${version}] — ${date}\n`)
    .replace(/^\[\d/m, (link) => `[${version}]: ${REPO}/releases/tag/v${version}\n${link}`);
}
