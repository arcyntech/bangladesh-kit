'use strict';

/**
 * bangladesh-geo/cities — city corporations, metropolitan areas and municipalities.
 * Zero dependencies. MIT © 2026 Arcyn Tech.
 */

const { thanas } = require('./areas.cjs');
const { CITY_CORPORATIONS, METROS, MUNICIPALITIES } = require('./cities-data.cjs');
const { findDistrict } = require('./index.cjs');
const { DISTRICTS, districtId, find, indexOf, once, search, slug, splitPlace } = require('./lookup.cjs');
const { nfc } = require('./match.cjs');

const city = ([id, name, bn, district, short, aliases]) =>
  Object.freeze({ id, name, bn: nfc(bn), short, districtId: district, aliases: Object.freeze(aliases.map(nfc)) });

const CORPORATION_LIST = Object.freeze(CITY_CORPORATIONS.map(city));
const METRO_LIST = Object.freeze(METROS.map(city));
const MUNICIPALITY_LIST = Object.freeze(
  DISTRICTS.flatMap((d) =>
    MUNICIPALITIES[d.id].map(([name, bn, aliases]) =>
      Object.freeze({
        id: `${d.id}-${slug(name)}`,
        name,
        bn: nfc(bn),
        districtId: d.id,
        aliases: Object.freeze(aliases.map(nfc)),
      }),
    ),
  ),
);

const corporationIndex = once(() => indexOf(CORPORATION_LIST));
const metroIndex = once(() => indexOf(METRO_LIST));
const municipalityIndex = once(() => indexOf(MUNICIPALITY_LIST));

const inDistrict = (id) => (place) => !id || place.districtId === id;

// Words that say what kind of place it is. The name is what is left.
const KIND_EN =
  /\b(city corporation|municipality|municipal|p[aou]{1,2}r[aou]?s+h?[ao](v|bh)[ao]|metropolitan police|metropolitan area|metropolitan|metro|city)\b/gi;
const KIND_BN = /(সিটি কর্পোরেশন|সিটি করপোরেশন|সিটি|পৌরসভা|মেট্রোপলিটন পুলিশ|মেট্রোপলিটন এলাকা|মেট্রোপলিটন|মহানগর)/g;
const bare = (query) => (typeof query === 'string' ? nfc(query).replace(KIND_EN, '').replace(KIND_BN, '') : query);

const lookup = (index) => (query, options) =>
  find(bare(query), index(), inDistrict(districtId(options && options.district)));

/** The 13 city corporations, or those of one district. Throws RangeError for an unknown district. */
function cityCorporations(district) {
  return CORPORATION_LIST.filter(inDistrict(districtId(district)));
}

/** The 8 metropolitan areas, or that of one district. Throws RangeError for an unknown district. */
function metros(district) {
  return METRO_LIST.filter(inDistrict(districtId(district)));
}

/** All municipalities (pourashavas), or those of one district. Throws RangeError for an unknown district. */
function municipalities(district) {
  return MUNICIPALITY_LIST.filter(inDistrict(districtId(district)));
}

/** Find a city corporation by name or short name ("DNCC"). "Dhaka" has two, so it returns null. */
const findCityCorporation = lookup(corporationIndex);

/** Find a metropolitan area by name or by the short name of its police ("DMP"). */
const findMetro = lookup(metroIndex);

/** Find a municipality. Returns null when several districts have one of that name. */
const findMunicipality = lookup(municipalityIndex);

/** The thanas of a metropolitan area. Throws RangeError for an unknown one. */
function metroThanas(metro) {
  const found = typeof metro === 'string' ? findMetro(metro) : metro;
  if (!found || !found.short) throw new RangeError(`Unknown metropolitan area: ${String(metro)}`);
  return thanas().filter((thana) => thana.metro === found.short);
}

/** Search city corporations, metropolitan areas and municipalities, best match first. */
function searchCities(query, options = {}) {
  const id = districtId(options.district);
  const limit = options.limit === undefined ? 20 : options.limit;
  if (typeof query !== 'string') return [];
  const results = search(bare(query), [
    ['cityCorporation', corporationIndex(), inDistrict(id)],
    ['metro', metroIndex(), inDistrict(id)],
    ['municipality', municipalityIndex(), inDistrict(id)],
  ]);
  if (!results.length) {
    for (const [type, findOne] of [
      ['cityCorporation', findCityCorporation],
      ['metro', findMetro],
      ['municipality', findMunicipality],
    ]) {
      const item = findOne(query, options);
      if (item) results.push({ type, score: 0.5, item });
    }
  }
  const split = !results.length && !id && splitPlace(query);
  const district = split && findDistrict(split.place);
  if (district) return searchCities(split.name, { district, limit });
  return results.slice(0, limit);
}

module.exports = {
  cityCorporations,
  metros,
  municipalities,
  metroThanas,
  findCityCorporation,
  findMetro,
  findMunicipality,
  searchCities,
};
