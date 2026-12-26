import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import geo, { divisions, districts, findDivision, findDistrict, divisionOf, search } from '../index.mjs';

const require = createRequire(import.meta.url);

const EXPECTED_COUNTS = {
  barishal: 6,
  chattogram: 11,
  dhaka: 13,
  khulna: 10,
  mymensingh: 4,
  rajshahi: 8,
  rangpur: 8,
  sylhet: 4,
};

describe('divisions', () => {
  test('exactly 8 with English + Bangla names', () => {
    const list = divisions();
    assert.equal(list.length, 8);
    assert.deepEqual(list.map((d) => d.id).sort(), Object.keys(EXPECTED_COUNTS).sort());
    for (const d of list) {
      assert.match(d.name, /^[A-Z][a-z]+$/);
      assert.match(d.bn, /^[ঀ-৿]+$/);
    }
  });
  test('findDivision', () => {
    assert.equal(findDivision('Chittagong').id, 'chattogram');
    assert.equal(findDivision('রংপুর').id, 'rangpur');
    assert.equal(findDivision('barisal division').id, 'barishal');
    assert.equal(findDivision('সিলেট বিভাগ').id, 'sylhet');
    assert.equal(findDivision('atlantis'), null);
  });
  test('returned arrays are copies; items are frozen', () => {
    const a = divisions();
    a.pop();
    assert.equal(divisions().length, 8);
    assert.ok(Object.isFrozen(a[0]));
  });
});

describe('districts', () => {
  const all = districts();

  test('exactly 64', () => {
    assert.equal(all.length, 64);
  });
  test('ids, English names and Bangla names are all unique', () => {
    assert.equal(new Set(all.map((d) => d.id)).size, 64);
    assert.equal(new Set(all.map((d) => d.name.toLowerCase())).size, 64);
    assert.equal(new Set(all.map((d) => d.bn)).size, 64);
  });
  test('every Bangla name is Bengali script and NFC', () => {
    for (const d of all) {
      assert.match(d.bn, /^[ঀ-৿]+$/, d.name);
      assert.equal(d.bn, d.bn.normalize('NFC'));
    }
  });
  test('per-division counts', () => {
    for (const [id, n] of Object.entries(EXPECTED_COUNTS)) assert.equal(districts(id).length, n, id);
    assert.equal(Object.values(EXPECTED_COUNTS).reduce((a, b) => a + b, 0), 64);
  });
  test('Mymensingh division = Mymensingh, Jamalpur, Netrokona, Sherpur', () => {
    assert.deepEqual(districts('mymensingh').map((d) => d.name).sort(), ['Jamalpur', 'Mymensingh', 'Netrokona', 'Sherpur']);
  });
  test('every division has a district of the same name (its headquarters)', () => {
    for (const div of divisions()) {
      const d = findDistrict(div.name);
      assert.equal(d.divisionId, div.id, div.name);
    }
  });
  test('districts() accepts names and Bangla', () => {
    assert.equal(districts('Sylhet').length, 4);
    assert.equal(districts('চট্টগ্রাম').length, 11);
    assert.equal(districts('Chittagong').length, 11);
    assert.throws(() => districts('nowhere'), RangeError);
  });
  test('every district resolves by its own id, name and Bangla name', () => {
    for (const d of all) {
      assert.equal(findDistrict(d.name), d);
      assert.equal(findDistrict(d.bn), d);
      assert.equal(findDistrict(d.id), d);
      for (const a of d.aliases) assert.equal(findDistrict(a), d, `${d.name} alias ${a}`);
    }
  });
});

describe('findDistrict', () => {
  test('old spellings and case', () => {
    assert.equal(findDistrict('chittagong').id, 'chattogram');
    assert.equal(findDistrict('COMILLA').id, 'cumilla');
    assert.equal(findDistrict('Jessore').id, 'jashore');
    assert.equal(findDistrict('bogra').id, 'bogura');
    assert.equal(findDistrict('barisal').id, 'barishal');
  });
  test('informal Banglish spellings', () => {
    assert.equal(findDistrict('Chatgaon').id, 'chattogram');
    assert.equal(findDistrict('Shylet').id, 'sylhet');
    assert.equal(findDistrict('silet').id, 'sylhet');
    assert.equal(findDistrict('Joshor').id, 'jashore');
    assert.equal(findDivision('Chatgaon').id, 'chattogram');
    assert.equal(findDivision('Shylet').id, 'sylhet');
    assert.equal(findDivision('Silet').id, 'sylhet');
  });
  test('punctuation, spacing, suffixes', () => {
    assert.equal(findDistrict('coxs bazar').id, 'coxs-bazar');
    assert.equal(findDistrict("  Cox's-Bazar ").id, 'coxs-bazar');
    assert.equal(findDistrict('Dhaka District').id, 'dhaka');
    assert.equal(findDistrict('ঢাকা জেলা').id, 'dhaka');
    assert.equal(findDistrict('chapainawabganj').id, 'chapai-nawabganj');
  });
  test('unique prefixes and small typos', () => {
    assert.equal(findDistrict('Chapai').id, 'chapai-nawabganj');
    assert.equal(findDistrict('Narayangnj').id, 'narayanganj');
    assert.equal(findDistrict('Kishorgonj').id, 'kishoreganj');
    assert.equal(findDistrict('Sylhett').id, 'sylhet');
  });
  test('ambiguous or unknown → null', () => {
    assert.equal(findDistrict('raj'), null); // Rajbari / Rajshahi
    assert.equal(findDistrict('London'), null);
    assert.equal(findDistrict(''), null);
    assert.equal(findDistrict('  '), null);
    assert.equal(findDistrict(null), null);
    assert.equal(findDistrict(42), null);
  });
  test('divisionOf', () => {
    assert.equal(divisionOf('Jamalpur').id, 'mymensingh');
    assert.equal(divisionOf(findDistrict('Bhola')).name, 'Barishal');
    assert.equal(divisionOf('nowhere'), null);
  });
});

describe('search', () => {
  test('ranks exact first and divisions before districts', () => {
    const r = search('dhaka');
    assert.equal(r[0].type, 'division');
    assert.equal(r[1].type, 'district');
    assert.equal(r[1].item.id, 'dhaka');
  });
  test('substring across English and Bangla', () => {
    const pur = search('pur', { limit: 100 });
    assert.ok(pur.length >= 10);
    assert.ok(pur.every((x) => x.score >= 1));
    assert.equal(search('গঞ্জ', { limit: 100 }).length, 9); // the nine "-ganj" districts
  });
  test('limit and empty input', () => {
    assert.equal(search('a', { limit: 3 }).length, 3);
    assert.deepEqual(search(''), []);
    assert.deepEqual(search(undefined), []);
  });
  test('falls back to fuzzy district', () => {
    const r = search('Narayangnj');
    assert.equal(r.length, 1);
    assert.equal(r[0].item.id, 'narayanganj');
  });
});

describe('packaging', () => {
  test('CommonJS and ESM expose the same API and the same data objects', () => {
    const cjs = require('../index.cjs');
    assert.equal(cjs.findDistrict('Feni'), findDistrict('Feni'));
    assert.deepEqual(Object.keys(cjs).sort(), Object.keys(geo).sort());
  });
  test('CJS type declarations mirror index.d.ts', () => {
    const a = readFileSync(new URL('../index.d.ts', import.meta.url), 'utf8');
    const b = readFileSync(new URL('../index.d.cts', import.meta.url), 'utf8');
    assert.equal(a, b);
  });
});
