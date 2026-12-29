import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { upazilas } from '../areas.mjs';
import all, { findUnion, searchUnions, unions } from '../unions.mjs';

const require = createRequire(import.meta.url);
const id = (x) => x && x.id;

describe('unions', () => {
  test('4,567 unions, and every upazila has some', () => {
    const list = unions();
    assert.equal(list.length, 4567);
    assert.equal(new Set(list.map(id)).size, list.length);
    const byId = new Map(upazilas().map((u) => [u.id, u]));
    for (const u of list) {
      assert.match(u.id, /^[a-z]+(-[a-z]+)*$/);
      assert.match(u.name, /^[A-Z][A-Za-z'-]*( [A-Z][A-Za-z'-]*)*$/, u.id);
      assert.match(u.bn, /^[\u0980-\u09e5\u09f0-\u09ff]+( [\u0980-\u09e5\u09f0-\u09ff]+)*$/, u.id);
      assert.equal(u.bn, u.bn.normalize('NFC'));
      assert.equal(byId.get(u.upazilaId).districtId, u.districtId, u.id);
      assert.ok(Object.isFrozen(u));
    }
    assert.equal(new Set(list.map((u) => u.upazilaId)).size, byId.size);
  });
  test('every name finds its own union in its upazila', () => {
    for (const u of unions()) {
      for (const name of [u.id, u.name, u.bn, ...u.aliases]) {
        assert.equal(findUnion(name, { upazila: u.upazilaId }), u, `${u.id}: ${name}`);
      }
    }
  });
  test('names people type', () => {
    for (const typed of ['Ashulia', 'Asuliya Union', 'আশুলিয়া ইউনিয়ন', 'Ashulia, Savar', 'Ashulia, Savar, Dhaka', 'Ashulia, Dhaka']) {
      assert.equal(id(findUnion(typed)), 'dhaka-savar-ashulia', typed);
    }
    assert.equal(id(findUnion('Fatullah, Narayanganj')), 'narayanganj-sadar-fatullah');
    assert.equal(findUnion('Eliotgonj North'), findUnion('North Eliotgonj'));
  });
  test('a name that repeats needs its place', () => {
    assert.equal(findUnion('Rampur'), null);
    assert.ok(searchUnions('Rampur').length > 3);
    assert.equal(findUnion('Rampur, Trishal').id, 'mymensingh-trishal-rampur');
  });
  test('by upazila and district', () => {
    assert.equal(unions({ upazila: 'Savar' }).length, 12);
    assert.equal(unions({ upazila: upazilas('Dhaka').find((u) => u.name === 'Savar') }).length, 12);
    assert.equal(unions({ district: 'Dhaka' }).length, 62);
    assert.throws(() => unions({ upazila: 'Kaliganj' }), RangeError); // Four districts have one.
    assert.ok(unions({ upazila: 'Kaliganj', district: 'Gazipur' }).length > 0);
    assert.throws(() => unions({ district: 'nowhere' }), RangeError);
  });
  test('upazilas created in 2021 and 2026', () => {
    assert.equal(unions({ upazila: 'sunamganj-madhyanagar' }).length, 4);
    assert.equal(unions({ upazila: 'mymensingh-south-gafargaon' }).length, 8);
    assert.equal(unions({ upazila: 'coxs-bazar-matamuhuri' }).length, 7);
  });
  test('unknown input', () => {
    for (const q of ['London', 'Union', '', ',', 'Ashulia, London', null, undefined, 42]) {
      assert.equal(findUnion(q), null, String(q));
      assert.deepEqual(searchUnions(q), [], String(q));
    }
  });
  test('CommonJS, ESM and types match', () => {
    assert.equal(require('../unions.cjs'), all);
    const read = (ext) => readFileSync(new URL(`../unions.${ext}`, import.meta.url), 'utf8');
    assert.equal(read('d.ts'), read('d.cts'));
    for (const fn of Object.keys(all)) assert.match(read('d.mts'), new RegExp(`function ${fn}\\(`));
  });
});
