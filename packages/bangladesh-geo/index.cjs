'use strict';

/**
 * bangladesh-geo — Bangladesh divisions and districts with English + Bangla names.
 * Zero dependencies. MIT © 2026 Arcyn Tech.
 */

const data = require('./data.cjs');

const nfc = (s) => s.normalize('NFC');

/** Lower-case, NFC, strip punctuation/whitespace and common suffixes ("district", "জেলা", "division", "বিভাগ"). */
function key(s) {
  return nfc(String(s))
    .toLowerCase()
    .replace(/\b(district|zila|zilla|division)\b/g, '')
    .replace(/(জেলা|বিভাগ)/g, '')
    .replace(/[\s'’`.\-_,()]/g, '');
}

const DIVISION_LIST = Object.freeze(
  data.DIVISIONS.map(([id, name, bn, aliases]) =>
    Object.freeze({ id, name, bn: nfc(bn), aliases: Object.freeze(aliases.map(nfc)) }),
  ),
);

const DIVISION_BY_ID = new Map(DIVISION_LIST.map((d) => [d.id, d]));

const DISTRICT_LIST = Object.freeze(
  DIVISION_LIST.flatMap((div) =>
    data.DISTRICTS[div.id].map(([id, name, bn, aliases]) =>
      Object.freeze({ id, name, bn: nfc(bn), divisionId: div.id, aliases: Object.freeze(aliases.map(nfc)) }),
    ),
  ),
);

function keysOf(item) {
  return [item.id, item.name, item.bn, ...item.aliases].map(key);
}

function indexBy(list) {
  const m = new Map();
  for (const item of list) for (const k of keysOf(item)) if (!m.has(k)) m.set(k, item);
  return m;
}

const DIVISION_INDEX = indexBy(DIVISION_LIST);
const DISTRICT_INDEX = indexBy(DISTRICT_LIST);

/** Classic Levenshtein distance (small strings only). */
function distance(a, b) {
  if (a === b) return 0;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = tmp;
    }
  }
  return prev[b.length];
}

/** exact → unique prefix → closest within a small edit distance. */
function fuzzyFind(query, list, index) {
  if (typeof query !== 'string') return null;
  const q = key(query);
  if (!q) return null;
  const exact = index.get(q);
  if (exact) return exact;

  if (q.length >= 3) {
    const prefixed = new Set();
    for (const item of list) if (keysOf(item).some((k) => k.startsWith(q))) prefixed.add(item);
    if (prefixed.size === 1) return [...prefixed][0];
  }

  if (q.length >= 4) {
    const maxDist = q.length >= 8 ? 2 : 1;
    let best = null;
    let bestDist = Infinity;
    let tie = false;
    for (const item of list) {
      const d = Math.min(...keysOf(item).map((k) => distance(q, k)));
      if (d < bestDist) {
        best = item;
        bestDist = d;
        tie = false;
      } else if (d === bestDist && item !== best) {
        tie = true;
      }
    }
    if (best && bestDist <= maxDist && !tie) return best;
  }
  return null;
}

/** All 8 divisions. */
function divisions() {
  return DIVISION_LIST.slice();
}

/** Find a division by id, English or Bangla name (case-insensitive, tolerant). */
function findDivision(query) {
  return fuzzyFind(query, DIVISION_LIST, DIVISION_INDEX);
}

/**
 * All 64 districts, or those of one division (id, English or Bangla name).
 * Throws RangeError for an unknown division.
 */
function districts(division) {
  if (division === undefined || division === null || division === '') return DISTRICT_LIST.slice();
  const div = DIVISION_BY_ID.get(division) || findDivision(division);
  if (!div) throw new RangeError(`Unknown division: ${String(division)}`);
  return DISTRICT_LIST.filter((d) => d.divisionId === div.id);
}

/** Find a district by English/Bangla name, old spelling or id; fuzzy-ish and case-insensitive. */
function findDistrict(query) {
  return fuzzyFind(query, DISTRICT_LIST, DISTRICT_INDEX);
}

/** The division a district (object or query) belongs to. */
function divisionOf(district) {
  const d = typeof district === 'string' ? findDistrict(district) : district;
  return d && d.divisionId ? DIVISION_BY_ID.get(d.divisionId) || null : null;
}

/**
 * Search divisions and districts by substring of any name/alias (English or Bangla).
 * Results are ranked: exact match, then prefix, then substring; divisions before districts on ties.
 * @returns {Array<{type: 'division'|'district', score: number, item: object}>}
 */
function search(query, options = {}) {
  if (typeof query !== 'string') return [];
  const q = key(query);
  if (!q) return [];
  const limit = options.limit === undefined ? 20 : options.limit;
  const results = [];
  const consider = (type, item) => {
    let score = 0;
    for (const k of keysOf(item)) {
      if (k === q) score = Math.max(score, 3);
      else if (k.startsWith(q)) score = Math.max(score, 2);
      else if (k.includes(q)) score = Math.max(score, 1);
    }
    if (score) results.push({ type, score, item });
  };
  for (const d of DIVISION_LIST) consider('division', d);
  for (const d of DISTRICT_LIST) consider('district', d);
  results.sort((a, b) => b.score - a.score || (a.type === b.type ? a.item.name.localeCompare(b.item.name) : a.type === 'division' ? -1 : 1));
  if (results.length === 0) {
    const fuzzy = findDistrict(query);
    if (fuzzy) results.push({ type: 'district', score: 0.5, item: fuzzy });
  }
  return results.slice(0, limit);
}

module.exports = {
  divisions,
  districts,
  findDivision,
  findDistrict,
  divisionOf,
  search,
};
