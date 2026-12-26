// Writes src/bangladesh_kit/_geo_data.py from the JavaScript package's data,
// so place names are edited in one file only. Run: node python/scripts/sync_geo_data.mjs
import { writeFileSync } from 'node:fs';
import data from '../../packages/bangladesh-geo/data.cjs';

const str = (s) => JSON.stringify(s);
const tuple = (items) => (items.length === 1 ? `(${items[0]},)` : `(${items.join(', ')})`);
const row = ([id, name, bn, aliases]) => tuple([str(id), str(name), str(bn), tuple(aliases.map(str))]);

const out = `"""Generated from packages/bangladesh-geo/data.cjs by scripts/sync_geo_data.mjs. Do not edit."""

from __future__ import annotations

# (id, English, Bangla, aliases)
Row = tuple[str, str, str, tuple[str, ...]]

DIVISIONS: tuple[Row, ...] = (
${data.DIVISIONS.map((d) => `    ${row(d)},`).join('\n')}
)

DISTRICTS: dict[str, tuple[Row, ...]] = {
${Object.entries(data.DISTRICTS)
  .map(([id, list]) => `    ${str(id)}: (\n${list.map((d) => `        ${row(d)},`).join('\n')}\n    ),`)
  .join('\n')}
}
`;
writeFileSync(new URL('../src/bangladesh_kit/_geo_data.py', import.meta.url), out);
