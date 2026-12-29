'use strict';

/**
 * bangladesh-geo/areas — upazilas and thanas with English + Bangla names.
 * Zero dependencies. MIT © 2026 Arcyn Tech.
 */

const { UPAZILAS, THANAS, NOT_A_THANA, METRO } = require('./areas-data.cjs');
const { findDistrict } = require('./index.cjs');
const { DISTRICTS, byName, districtId, find, indexOf, once, search, slug, splitPlace, startsWith } = require('./lookup.cjs');
const { nfc } = require('./match.cjs');

/** "Savar" in dhaka is "dhaka-savar"; "Dhaka Sadar" would stay "dhaka-sadar". */
function makeId(district, name) {
  const id = slug(name);
  return id.startsWith(district) ? id : `${district}-${id}`;
}

const area = (district, name, bn, aliases, extra) =>
  Object.freeze({
    id: makeId(district, name),
    name,
    bn: nfc(bn),
    districtId: district,
    ...extra,
    aliases: Object.freeze(aliases.map(nfc)),
  });

const UPAZILA_LIST = Object.freeze(
  DISTRICTS.flatMap((d) => UPAZILAS[d.id].map(([name, bn, aliases]) => area(d.id, name, bn, aliases))),
);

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

const upazilaIndex = once(() => indexOf(UPAZILA_LIST));
const thanaIndex = once(() => indexOf(THANA_LIST));

const inDistrict = (id) => (area) => !id || area.districtId === id;

// "Tongi" is not Tongibari: Gazipur has the thanas Tongi East and Tongi West. So the start of a
// name counts only when no upazila or thana elsewhere starts the same way.
const samePlace = (a, b) => a.id === b.id || a.upazilaId === b.id || b.upazilaId === a.id;
const otherThan = (index, keep) => (found, q) =>
  index().list.some((area) => keep(area) && !samePlace(area, found) && startsWith(index(), area, q));

/** All 503 upazilas, or those of one district. Throws RangeError for an unknown district. */
function upazilas(district) {
  return UPAZILA_LIST.filter(inDistrict(districtId(district)));
}

/** All thanas, or those of one district. Throws RangeError for an unknown district. */
function thanas(district) {
  return THANA_LIST.filter(inDistrict(districtId(district)));
}

/**
 * Find an upazila by English, Bangla or Banglish name. Returns null when the name is used in more
 * than one district; add the district ("Kaliganj, Gazipur") or pass { district }.
 */
function findUpazila(query, options) {
  const keep = inDistrict(districtId(options && options.district));
  return find(query, upazilaIndex(), keep, otherThan(thanaIndex, keep));
}

/** Find a thana. Same rules as findUpazila. */
function findThana(query, options) {
  const keep = inDistrict(districtId(options && options.district));
  return find(query, thanaIndex(), keep, otherThan(upazilaIndex, keep));
}

/**
 * Search upazilas and thanas by part of a name. Best match first, upazilas before thanas.
 * A thana that is the same place as an upazila is not listed twice.
 */
function searchAreas(query, options = {}) {
  const id = districtId(options.district);
  const limit = options.limit === undefined ? 20 : options.limit;
  if (typeof query !== 'string') return [];

  const upazilaIds = new Set(UPAZILA_LIST.map((u) => u.id));
  const ownName = (thana) => !upazilaIds.has(thana.id);
  const results = search(query, [
    ['upazila', upazilaIndex(), inDistrict(id)],
    ['thana', thanaIndex(), (thana) => ownName(thana) && inDistrict(id)(thana)],
  ]);
  if (!results.length) {
    const upazila = findUpazila(query, options);
    const thana = findThana(query, options);
    if (upazila) results.push({ type: 'upazila', score: 0.5, item: upazila });
    if (thana && ownName(thana)) results.push({ type: 'thana', score: 0.5, item: thana });
  }
  // "Uttara, Dhaka": no area has this name, but two thanas of Dhaka start with it.
  const split = !results.length && !id && splitPlace(query);
  const district = split && findDistrict(split.place);
  if (district) return searchAreas(split.name, { district, limit });
  return results.slice(0, limit);
}

module.exports = { upazilas, thanas, findUpazila, findThana, searchAreas };
