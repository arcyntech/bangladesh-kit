'use strict';

/**
 * bangladesh-geo/postcodes — post offices with their codes and districts.
 * Zero dependencies. MIT © 2026 Arcyn Tech.
 */

const { POSTCODES } = require('./postcodes-data.cjs');
const { districts, findDistrict } = require('./index.cjs');
const { nfc, key, sound, toDistrictId } = require('./match.cjs');

const LIST = Object.freeze(
  districts()
    .flatMap((d) =>
      POSTCODES[d.id].map(([code, office, bn]) => Object.freeze({ code, office, bn: nfc(bn), districtId: d.id })),
    )
    .sort((a, b) => (a.code < b.code ? -1 : 1)),
);
const BY_CODE = new Map(LIST.map((p) => [p.code, p]));
const KEYS = new Map(LIST.map((p) => [p, [p.office, p.bn].map(key)]));
const SOUNDS = new Map(LIST.map((p) => [p, KEYS.get(p).map(sound)]));

const toEnglishDigits = (s) => s.replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x09e6));

function inDistrict(district) {
  const id = toDistrictId(district, findDistrict);
  return id ? LIST.filter((p) => p.districtId === id) : LIST.slice();
}

/** Every postcode, or those of one district. Throws RangeError for an unknown district. */
function postcodes(district) {
  return inDistrict(district);
}

/** Look up a code: 1207, "1207", "১২০৭" or "Dhaka-1207". Returns null when it is not in the list. */
function findPostcode(value) {
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  const codes = toEnglishDigits(String(value)).match(/[0-9]+/g) || [];
  return codes.length === 1 ? BY_CODE.get(codes[0]) || null : null;
}

/** Search by post office name (English, Bangla or Banglish) or by the first digits of the code. */
function searchPostcodes(query, options = {}) {
  const list = inDistrict(options.district);
  const limit = options.limit === undefined ? 20 : options.limit;
  if (typeof query !== 'string') return [];
  const q = key(toEnglishDigits(query));
  if (!q) return [];
  if (/^[0-9]+$/.test(q)) return list.filter((p) => p.code.startsWith(q)).slice(0, limit);

  const s = sound(q);
  const rank = (p) => {
    const keys = KEYS.get(p);
    const sounds = SOUNDS.get(p);
    if (keys.includes(q)) return 0;
    if (sounds.includes(s)) return 1;
    if (keys.some((k) => k.startsWith(q))) return 2;
    if (keys.some((k) => k.includes(q))) return 3;
    return s.length >= 4 && sounds.some((k) => k.startsWith(s)) ? 4 : 5;
  };
  return list
    .map((p) => [rank(p), p])
    .filter(([r]) => r < 5)
    .sort(([a, p], [b, o]) => a - b || (p.code < o.code ? -1 : 1))
    .slice(0, limit)
    .map(([, p]) => p);
}

module.exports = { postcodes, findPostcode, searchPostcodes };
