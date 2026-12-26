// Writes the Python data files from the JavaScript packages, so place names, Bangla
// number words and MCP tool descriptions are edited in one place only.
// Run "npm install" once, then: node python/scripts/sync_data.mjs
import { writeFileSync } from 'node:fs';
import geo from '../../packages/bangladesh-geo/data.cjs';
import { numberToWords } from '../../packages/bd-taka/index.mjs';
import { tools } from '../../packages/bangladesh-mcp/src/tools.mjs';

const PACKAGES = new URL('../packages/', import.meta.url);
const write = (file, text) => writeFileSync(new URL(file, PACKAGES), text);
const header = (source) => `"""Generated from ${source} by python/scripts/sync_data.mjs. Do not edit."""`;

const str = (s) => JSON.stringify(s);
const tuple = (items) => (items.length === 1 ? `(${items[0]},)` : `(${items.join(', ')})`);
const row = ([id, name, bn, aliases]) => tuple([str(id), str(name), str(bn), tuple(aliases.map(str))]);

write('bangladesh-geo/src/bangladesh_geo/_data.py', `${header('packages/bangladesh-geo/data.cjs')}

from __future__ import annotations

# (id, English, Bangla, aliases)
Row = tuple[str, str, str, tuple[str, ...]]

DIVISIONS: tuple[Row, ...] = (
${geo.DIVISIONS.map((d) => `    ${row(d)},`).join('\n')}
)

DISTRICTS: dict[str, tuple[Row, ...]] = {
${Object.entries(geo.DISTRICTS)
  .map(([id, list]) => `    ${str(id)}: (\n${list.map((d) => `        ${row(d)},`).join('\n')}\n    ),`)
  .join('\n')}
}
`);

const words = Array.from({ length: 100 }, (_, n) => str(numberToWords(n, { lang: 'bn' })));
const lines = Array.from({ length: 10 }, (_, ten) => `    ${words.slice(ten * 10, ten * 10 + 10).join(', ')},`);
write('bd-taka/src/bd_taka/_data.py', `${header('packages/bd-taka/index.cjs')}

# Bangla words for 0 to 99, ten to a line. They are irregular, so each one is listed.
BANGLA_0_TO_99 = (
${lines.join('\n')}
)
`);

const definitions = tools.map(({ name, description, inputSchema }) => ({ name, description, inputSchema }));
write('bangladesh-mcp/src/bangladesh_mcp/_tools.json', `${JSON.stringify(definitions, null, 2)}\n`);
