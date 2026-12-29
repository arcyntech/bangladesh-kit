'use strict';

// The lookup behind upazilas, thanas, cities and unions.

const { districts, findDistrict } = require('./index.cjs');
const { distance, key, sound, toDistrictId } = require('./match.cjs');

const DISTRICTS = districts();
const DISTRICT_KEYS = new Map(DISTRICTS.map((d) => [d.id, [d.name, d.bn, ...d.aliases].map(key)]));

const districtId = (district) => toDistrictId(district, findDistrict);

const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-');

const byName = (a, b) => {
  const [x, y] = [a.name.toLowerCase(), b.name.toLowerCase()];
  return x < y ? -1 : x > y ? 1 : 0;
};

/** Built on the first lookup, so that pages that only list places do not pay for it. */
const once = (make) => {
  let made;
  return () => (made ??= make());
};

/** Every key of every place, worked out once. */
function indexOf(list, { withDistrict = true } = {}) {
  const names = new Map();
  const sounds = new Map();
  const keys = new Map();
  const heard = new Map();
  const add = (map, k, item) => map.set(k, (map.get(k) || new Set()).add(item));
  for (const item of list) {
    const own = [...new Set([item.name, item.bn, ...(item.short ? [item.short] : []), ...item.aliases].map(key))];
    keys.set(item, own);
    heard.set(item, own.map(sound));
    // "Kaliganj, Gazipur" and "Gazipur Kaliganj" both say which Kaliganj is meant.
    const places = withDistrict ? DISTRICT_KEYS.get(item.districtId) : [];
    const all = [key(item.id), ...own, ...own.flatMap((k) => places.flatMap((p) => [k + p, p + k]))];
    for (const k of all) {
      add(names, k, item);
      add(sounds, sound(k), item);
    }
  }
  return { list, names, sounds, keys, heard };
}

const startsWith = (index, item, q) => index.keys.get(item).some((k) => k.startsWith(q));

/**
 * Exact name, then a spelling that sounds the same, then a unique prefix, then the closest typo.
 * `keep` limits the places. `rival(item, q)` says that the prefix could also mean something else.
 */
function find(query, index, keep, rival) {
  if (typeof query !== 'string') return null;
  const q = key(query);
  if (!q) return null;

  for (const known of [index.names.get(q), index.sounds.get(sound(q))]) {
    const items = [...(known || [])].filter(keep);
    if (items.length) return items.length === 1 ? items[0] : null;
  }

  const list = index.list.filter(keep);
  if (q.length >= 3) {
    const prefixed = list.filter((item) => startsWith(index, item, q));
    if (prefixed.length) return prefixed.length === 1 && !(rival && rival(prefixed[0], q)) ? prefixed[0] : null;
  }
  if (q.length >= 5) {
    const max = q.length >= 8 ? 2 : 1;
    let best = max + 1;
    let closest = [];
    for (const item of list) {
      const near = index.keys.get(item).filter((k) => Math.abs(k.length - q.length) <= max);
      const d = Math.min(max + 1, ...near.map((k) => distance(q, k)));
      if (d < best) [best, closest] = [d, [item]];
      else if (d === best && d <= max) closest.push(item);
    }
    if (closest.length === 1) return closest[0];
  }
  return null;
}

/** 3 for an exact match, 2 for a prefix, 1 for a substring, 0.5 for a prefix by sound, or 0. */
function score(index, item, q, s) {
  const keys = index.keys.get(item);
  return (index.names.get(q) || new Set()).has(item) ? 3
    : keys.some((k) => k.startsWith(q)) ? 2
    : keys.some((k) => k.includes(q)) ? 1
    : s.length >= 4 && index.heard.get(item).some((k) => k.startsWith(s)) ? 0.5
    : 0;
}

/** Score every place of `[type, index, keep]` and sort: best first, then in the order of the types. */
function search(query, sources) {
  const q = key(query);
  if (!q) return [];
  const s = sound(q);
  const order = sources.map(([type]) => type);
  return sources
    .flatMap(([type, index, keep]) =>
      index.list.filter(keep).map((item) => ({ type, score: score(index, item, q, s), item })),
    )
    .filter((r) => r.score)
    .sort(
      (a, b) =>
        b.score - a.score ||
        order.indexOf(a.type) - order.indexOf(b.type) ||
        byName(a.item, b.item) ||
        (a.item.id < b.item.id ? -1 : 1),
    );
}

/** Split "Uttara, Dhaka" into the name and what follows the first comma. */
function splitPlace(query) {
  const comma = query.indexOf(',');
  return comma < 0 ? null : { name: query.slice(0, comma), place: query.slice(comma + 1) };
}

module.exports = { DISTRICTS, DISTRICT_KEYS, byName, districtId, find, indexOf, once, search, slug, splitPlace, startsWith };
