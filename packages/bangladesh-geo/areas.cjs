'use strict';

/**
 * bangladesh-geo/areas — upazilas and thanas with English + Bangla names.
 * Zero dependencies. MIT © 2026 Arcyn Tech.
 */

const { UPAZILAS, THANAS, NOT_A_THANA, METRO } = require('./areas-data.cjs');
const { districts, findDistrict } = require('./index.cjs');
const { nfc, distance, key, sound, toDistrictId } = require('./match.cjs');

const DISTRICTS = districts();

/** "Savar" in dhaka is "dhaka-savar"; "Dhaka Sadar" would stay "dhaka-sadar". */
function makeId(districtId, name) {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return slug.startsWith(districtId) ? slug : `${districtId}-${slug}`;
}

const area = (districtId, name, bn, aliases, extra) =>
  Object.freeze({
    id: makeId(districtId, name),
    name,
    bn: nfc(bn),
    districtId,
    ...extra,
    aliases: Object.freeze(aliases.map(nfc)),
  });

const UPAZILA_LIST = Object.freeze(
  DISTRICTS.flatMap((d) => UPAZILAS[d.id].map(([name, bn, aliases]) => area(d.id, name, bn, aliases))),
);

const byName = (a, b) => {
  const [x, y] = [a.name.toLowerCase(), b.name.toLowerCase()];
  return x < y ? -1 : x > y ? 1 : 0;
};

const THANA_LIST = Object.freeze(
  DISTRICTS.flatMap((d) => {
    const same = UPAZILA_LIST.filter((u) => u.districtId === d.id && !NOT_A_THANA.includes(u.id)).map((u) =>
      area(d.id, u.name, u.bn, u.aliases, { upazilaId: u.id, metro: METRO[u.id] || null }),
    );
    const own = (THANAS[d.id] || []).map(([name, bn, aliases, metro, upazilaId]) =>
      area(d.id, name, bn, aliases, { upazilaId, metro }),
    );
    return [...same, ...own].sort(byName);
  }),
);

/** Every key of every area, worked out once. */
function indexOf(list) {
  const names = new Map();
  const sounds = new Map();
  const keys = new Map();
  const heard = new Map();
  const add = (map, k, item) => map.set(k, (map.get(k) || new Set()).add(item));
  for (const item of list) {
    const district = DISTRICTS.find((d) => d.id === item.districtId);
    const own = [...new Set([item.name, item.bn, ...item.aliases].map(key))];
    keys.set(item, own);
    heard.set(item, own.map(sound));
    const places = [district.name, district.bn, ...district.aliases].map(key);
    // "Kaliganj, Gazipur" and "Gazipur Kaliganj" both say which Kaliganj is meant.
    const all = [key(item.id), ...own, ...own.flatMap((k) => places.flatMap((p) => [k + p, p + k]))];
    for (const k of all) {
      add(names, k, item);
      add(sounds, sound(k), item);
    }
  }
  return { list, names, sounds, keys, heard };
}

// Built on the first lookup, so that pages that only list areas do not pay for it.
const once = (make) => {
  let made;
  return () => (made ??= make());
};
const upazilaIndex = once(() => indexOf(UPAZILA_LIST));
const thanaIndex = once(() => indexOf(THANA_LIST));

const districtId = (district) => toDistrictId(district, findDistrict);

const inDistrict = (items, id) => (id ? [...items].filter((item) => item.districtId === id) : [...items]);

/** Exact name, then a spelling that sounds the same, then a unique prefix, then the closest typo. */
function find(query, options, index) {
  const id = districtId(options && options.district);
  if (typeof query !== 'string') return null;
  const q = key(query);
  if (!q) return null;

  for (const known of [index.names.get(q), index.sounds.get(sound(q))]) {
    const items = inDistrict(known || [], id);
    if (items.length) return items.length === 1 ? items[0] : null;
  }

  const list = inDistrict(index.list, id);
  if (q.length >= 3) {
    const prefixed = list.filter((item) => index.keys.get(item).some((k) => k.startsWith(q)));
    if (prefixed.length) return prefixed.length === 1 ? prefixed[0] : null;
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

/** All 503 upazilas, or those of one district. Throws RangeError for an unknown district. */
function upazilas(district) {
  return inDistrict(UPAZILA_LIST, districtId(district));
}

/** All thanas, or those of one district. Throws RangeError for an unknown district. */
function thanas(district) {
  return inDistrict(THANA_LIST, districtId(district));
}

/**
 * Find an upazila by English, Bangla or Banglish name. Returns null when the name is used in more
 * than one district; add the district ("Kaliganj, Gazipur") or pass { district }.
 */
function findUpazila(query, options) {
  return find(query, options, upazilaIndex());
}

/** Find a thana. Same rules as findUpazila. */
function findThana(query, options) {
  return find(query, options, thanaIndex());
}

/**
 * Search upazilas and thanas by part of a name. Best match first, upazilas before thanas.
 * A thana that is the same place as an upazila is not listed twice.
 */
function searchAreas(query, options = {}) {
  const id = districtId(options.district);
  const limit = options.limit === undefined ? 20 : options.limit;
  if (typeof query !== 'string') return [];
  const q = key(query);
  if (!q) return [];
  const s = sound(q);

  const results = [];
  const upazilaIds = new Set(UPAZILA_LIST.map((u) => u.id));
  for (const [type, index] of [['upazila', upazilaIndex()], ['thana', thanaIndex()]]) {
    const exact = index.names.get(q) || new Set();
    for (const item of inDistrict(index.list, id)) {
      if (type === 'thana' && upazilaIds.has(item.id)) continue;
      const keys = index.keys.get(item);
      const score = exact.has(item) ? 3
        : keys.some((k) => k.startsWith(q)) ? 2
        : keys.some((k) => k.includes(q)) ? 1
        : s.length >= 4 && index.heard.get(item).some((k) => k.startsWith(s)) ? 0.5
        : 0;
      if (score) results.push({ type, score, item });
    }
  }
  if (!results.length) {
    const upazila = findUpazila(query, options);
    const thana = findThana(query, options);
    if (upazila) results.push({ type: 'upazila', score: 0.5, item: upazila });
    if (thana && !upazilaIds.has(thana.id)) results.push({ type: 'thana', score: 0.5, item: thana });
  }
  results.sort(
    (a, b) =>
      b.score - a.score ||
      (a.type === b.type ? byName(a.item, b.item) || (a.item.id < b.item.id ? -1 : 1) : a.type === 'upazila' ? -1 : 1),
  );
  return results.slice(0, limit);
}

module.exports = { upazilas, thanas, findUpazila, findThana, searchAreas };
