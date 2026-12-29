'use strict';

/**
 * bangladesh-geo/unions — unions with their upazilas and districts.
 * Zero dependencies. MIT © 2026 Arcyn Tech.
 */

const { findUpazila, upazilas } = require('./areas.cjs');
const { findDistrict } = require('./index.cjs');
const { DISTRICT_KEYS, districtId, find, indexOf, once, search, slug, splitPlace } = require('./lookup.cjs');
const { key, nfc } = require('./match.cjs');
const UNIONS = require('./unions-data.cjs');

const LIST = Object.freeze(
  upazilas().flatMap((u) =>
    UNIONS[u.id].map(([name, bn, aliases]) =>
      Object.freeze({
        id: `${u.id}-${slug(name)}`,
        name,
        bn: nfc(bn),
        upazilaId: u.id,
        districtId: u.districtId,
        aliases: Object.freeze(aliases.map(nfc)),
      }),
    ),
  ),
);

const index = once(() => indexOf(LIST, { withDistrict: false }));

const bare = (query) =>
  typeof query === 'string' ? nfc(query).replace(/\b(union parishad|union)\b|(ইউনিয\u09bcন পরিষদ|ইউনিয\u09bcন)/gi, '') : query;

/** The filter for { upazila, district }. Throws RangeError when one is not known. */
function within({ upazila, district } = {}) {
  const inDistrict = districtId(district);
  let inUpazila = null;
  if (upazila !== undefined && upazila !== null && upazila !== '') {
    const found = typeof upazila === 'string' ? findUpazila(upazila, { district }) : upazila;
    if (!found || !found.id) throw new RangeError(`Unknown upazila, or one that needs its district: ${String(upazila)}`);
    inUpazila = found.id;
  }
  return (union) => (!inDistrict || union.districtId === inDistrict) && (!inUpazila || union.upazilaId === inUpazila);
}

/** What "Savar", "Savar, Dhaka" or "Dhaka" after a comma can mean, the likeliest first. */
function placesOf(text) {
  const k = key(text);
  const exact = [...DISTRICT_KEYS].find(([, keys]) => keys.includes(k));
  const upazila = findUpazila(text);
  const district = findDistrict(text);
  return [
    ...(exact ? [(union) => union.districtId === exact[0]] : []),
    ...(upazila ? [(union) => union.upazilaId === upazila.id] : []),
    ...(district ? [(union) => union.districtId === district.id] : []),
  ];
}

/**
 * All unions, or those of an upazila or a district. Throws RangeError for an unknown one, and for
 * the name of an upazila that several districts have; then pass the district too.
 */
function unions(options) {
  return LIST.filter(within(options));
}

/**
 * Find a union by English, Bangla or Banglish name. Many names repeat, and those return null; add
 * the upazila or the district ("Ashulia, Savar") or pass { upazila, district }.
 */
function findUnion(query, options) {
  const keep = within(options);
  if (typeof query !== 'string') return null;
  const split = splitPlace(query);
  if (!split) return find(bare(query), index(), keep);
  for (const inPlace of placesOf(split.place)) {
    const found = find(bare(split.name), index(), (union) => keep(union) && inPlace(union));
    if (found) return found;
  }
  return null;
}

/** Search unions by part of a name, best match first. "Rampur, Cumilla" looks in one district. */
function searchUnions(query, options = {}) {
  const keep = within(options);
  const limit = options.limit === undefined ? 20 : options.limit;
  if (typeof query !== 'string') return [];
  const split = splitPlace(query);
  for (const inPlace of split ? placesOf(split.place) : [() => true]) {
    const results = search(bare(split ? split.name : query), [
      ['union', index(), (union) => keep(union) && inPlace(union)],
    ]);
    if (results.length) return results.slice(0, limit).map((r) => r.item);
  }
  const found = findUnion(query, options);
  return found ? [found].slice(0, limit) : [];
}

module.exports = { unions, findUnion, searchUnions };
