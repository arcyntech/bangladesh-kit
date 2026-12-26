// Releases every npm package and the Python package with one version number.
//
//   npm run release -- minor            0.1.0 to 0.2.0 (or patch, major, 0.2.0)
//   npm run release -- minor --dry-run  do everything except commit, tag and push
//
// Pushing the tag starts .github/workflows/release.yml, which publishes to npm and PyPI.
import { execFileSync, execSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { currentVersion, filesAt, nextVersion, read, releaseChangelog } from './versions.mjs';

process.chdir(fileURLToPath(new URL('../', import.meta.url)));

const GEO_DATA = 'python/src/bangladesh_kit/_geo_data.py';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const run = (command, cwd = '.') => {
  console.log(`\n> ${command}`);
  execSync(command, { cwd, stdio: 'inherit' });
};
const writeAll = (files) => {
  for (const [file, text] of Object.entries(files)) writeFileSync(file, text);
};

function problems(tag) {
  git('fetch', '--quiet', '--tags', 'origin', 'main');
  const found = [];
  if (git('status', '--porcelain')) found.push('There are uncommitted changes. Commit or stash them.');
  if (git('branch', '--show-current') !== 'main') found.push('You are not on the main branch.');
  if (git('rev-list', 'HEAD..origin/main')) found.push('GitHub has newer commits. Run git pull.');
  if (git('tag', '--list', tag)) found.push(`The tag ${tag} already exists.`);
  return found;
}

function main() {
  const args = process.argv.slice(2);
  // PowerShell can swallow the "--", and then npm takes --dry-run for itself.
  const dryRun = args.includes('--dry-run') || process.env.npm_config_dry_run === 'true';
  const [wanted, ...rest] = args.filter((arg) => arg !== '--dry-run');
  if (!wanted || rest.length) throw new Error('Usage: npm run release -- <patch|minor|major|X.Y.Z> [--dry-run]');

  const version = nextVersion(currentVersion(), wanted);
  const tag = `v${version}`;
  console.log(`${dryRun ? 'Dry run: ' : ''}${currentVersion()} to ${version}`);

  const found = problems(tag);
  if (found.length && !dryRun) throw new Error(found.join('\n'));
  for (const problem of found) console.log(`A real release would stop here: ${problem}`);

  const changed = filesAt(version);
  changed['CHANGELOG.md'] = releaseChangelog(read('CHANGELOG.md'), version, new Date().toISOString().slice(0, 10));
  // Only the first PyPI release changes this. Remove it afterwards.
  changed['python/README.md'] = read('python/README.md').replace(/^pip install "bangladesh-kit @ git.*"$/m, 'pip install bangladesh-kit');

  const paths = [...Object.keys(changed), GEO_DATA];
  const before = Object.fromEntries(paths.map((file) => [file, read(file)]));
  try {
    writeAll(changed);
    run('node python/scripts/sync_geo_data.mjs');
    run('npm test');
    run('uv run pytest', 'python');
    run('uv run mypy', 'python');
    if (dryRun) {
      console.log(`\nWould commit these files, tag ${tag} and push both:`);
      for (const file of paths) if (read(file) !== before[file]) console.log(`  ${file}`);
    } else {
      git('commit', '--quiet', '-m', `chore(release): ${tag}`, '--', ...paths);
    }
  } catch (error) {
    writeAll(before);
    throw new Error(`${error.message}\nNothing was released and the files are back as they were.`);
  }
  if (dryRun) {
    writeAll(before);
    console.log('\nDry run finished. The files are back as they were.');
    return;
  }

  git('tag', '-a', tag, '-m', tag);
  const push = ['push', '--atomic', 'origin', 'main', tag];
  try {
    git(...push);
  } catch (error) {
    throw new Error(`${error.message}\n${tag} is committed and tagged here but not pushed. Fix the problem, then run:\n  git ${push.join(' ')}`);
  }
  console.log(`\n${tag} is pushed. GitHub is now publishing it to npm and PyPI:`);
  console.log('https://github.com/arcyntech/bangladesh-kit/actions/workflows/release.yml');
}

try {
  main();
} catch (error) {
  console.error(`\n${error.message}`);
  process.exitCode = 1;
}
