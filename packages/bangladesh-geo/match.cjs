'use strict';

// Matching shared by the lookups in this package.

const nfc = (s) => s.normalize('NFC');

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

/** Lower-case, NFC, without spaces, punctuation and words like "upazila" or "থানা". */
function key(s) {
  return nfc(s)
    .toLowerCase()
    .replace(/\b(up[ao]?[zj][ie]ll?a|thana|ps|police station|model|district|zila|zilla)\b/g, '')
    .replace(/(উপজেলা|থানা|মডেল|জেলা)/g, '')
    .replace(/[\s'’`.\-_,()/]/g, '');
}

// Letters that people swap when they write Bangla names in English letters
// (Shavar, Savar; Monohorgonj, Manoharganj), and Bangla letters that sound the same.
const SOUNDS = [
  [/ph/g, 'f'],
  [/([bcdgjkst])h+/g, '$1'],
  [/v|w(?=[aeiou])/g, 'b'],
  [/z/g, 'j'],
  [/q|ck/g, 'k'],
  [/x/g, 'ks'],
  [/oo|ou/g, 'u'],
  [/ee|ie|y/g, 'i'],
  [/o/g, 'a'],
  [/e/g, 'i'],
  [/h$/g, ''],
  [/ঁ|্|\u200c|\u200d/g, ''],
  [/ী/g, 'ি'],
  [/ূ/g, 'ু'],
  [/ণ/g, 'ন'],
  [/[শষ]/g, 'স'],
  [/ড\u09bc|ঢ\u09bc/g, 'র'],
  [/ং/g, 'ঙ'],
  [/ঙগ/g, 'ঙ'],
  [/([^0-9])\1+/g, '$1'],
];

/** What a key sounds like, so that Banglish spellings of one name come out the same. */
function sound(k) {
  return SOUNDS.reduce((text, [from, to]) => text.replace(from, to), k);
}

/** Turn a district id, name or object into its id, or null when none is given. */
function toDistrictId(district, findDistrict) {
  if (district === undefined || district === null || district === '') return null;
  const found = typeof district === 'string' ? findDistrict(district) : district;
  if (!found || !found.id) throw new RangeError(`Unknown district: ${String(district)}`);
  return found.id;
}

module.exports = { nfc, distance, key, sound, toDistrictId };
