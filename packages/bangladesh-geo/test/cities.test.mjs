import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { districts } from '../index.mjs';
import { thanas } from '../areas.mjs';
import cities, {
  cityCorporations,
  findCityCorporation,
  findMetro,
  findMunicipality,
  metros,
  metroThanas,
  municipalities,
  searchCities,
} from '../cities.mjs';

const require = createRequire(import.meta.url);
const id = (x) => x && x.id;
const DISTRICT_IDS = new Set(districts().map((d) => d.id));

describe('cities', () => {
  test('counts', () => {
    assert.equal(cityCorporations().length, 13);
    assert.equal(metros().length, 8);
    assert.equal(municipalities().length, 332);
    assert.deepEqual(cityCorporations('Dhaka').map(id), ['dhaka-north', 'dhaka-south']);
    assert.deepEqual(municipalities('dhaka').map((m) => m.name), ['Dhamrai', 'Dohar', 'Savar']);
  });
  test('unique ids, clean names, known districts', () => {
    for (const list of [cityCorporations(), metros(), municipalities()]) {
      assert.equal(new Set(list.map(id)).size, list.length);
      for (const c of list) {
        assert.match(c.id, /^[a-z]+(-[a-z]+)*$/);
        assert.match(c.name, /^[A-Z][A-Za-z' ]+$/, c.id);
        assert.match(c.bn, /^[\u0980-\u09ff][\u0980-\u09ff ]+$/, c.id);
        assert.equal(c.bn, c.bn.normalize('NFC'));
        assert.ok(DISTRICT_IDS.has(c.districtId), c.id);
        assert.ok(Object.isFrozen(c));
      }
    }
    assert.equal(new Set(municipalities().map((m) => m.districtId)).size, 64);
  });
  test('every name finds its own city', () => {
    for (const [list, find] of [[cityCorporations(), findCityCorporation], [metros(), findMetro], [municipalities(), findMunicipality]]) {
      for (const c of list) {
        assert.equal(find(c.id), c, c.id);
        for (const name of [c.name, c.bn, ...c.aliases, ...(c.short ? [c.short] : [])]) {
          assert.equal(find(name, { district: c.districtId }), c, `${c.id}: ${name}`);
          assert.equal(find(`${name}, ${c.districtId}`), c, `${c.id}: ${name}`);
        }
      }
    }
  });
  test('names people type', () => {
    const corporations = {
      DNCC: 'dhaka-north',
      'Dhaka North City Corporation': 'dhaka-north',
      'ঢাকা দক্ষিণ সিটি কর্পোরেশন': 'dhaka-south',
      'Chittagong City Corporation': 'chattogram',
      Bogra: 'bogura',
    };
    for (const [typed, expected] of Object.entries(corporations)) assert.equal(id(findCityCorporation(typed)), expected, typed);
    for (const typed of ['DMP', 'Dhaka', 'Dhaka Metropolitan Police', 'ঢাকা মেট্রোপলিটন পুলিশ']) assert.equal(id(findMetro(typed)), 'dmp', typed);
    for (const typed of ['Savar Municipality', 'Savar Pourashava', 'Shavar paurashava', 'সাভার পৌরসভা']) {
      assert.equal(id(findMunicipality(typed)), 'dhaka-savar', typed);
    }
  });
  test('a name with several places needs more', () => {
    assert.equal(findCityCorporation('Dhaka'), null);
    assert.equal(findMunicipality('Faridpur'), null);
    assert.equal(findMunicipality('Faridpur, Pabna').id, 'pabna-faridpur');
    assert.deepEqual(searchCities('Dhaka City').slice(0, 3).map((r) => r.item.id), ['dmp', 'dhaka-north', 'dhaka-south']);
  });
  test('metroThanas', () => {
    assert.equal(metroThanas('DMP').length, 50);
    assert.equal(metros().reduce((n, m) => n + metroThanas(m).length, 0), thanas().filter((t) => t.metro).length);
    assert.throws(() => metroThanas('nowhere'), RangeError);
  });
  test('unknown input', () => {
    for (const q of ['London', 'City', 'পৌরসভা', '', null, undefined, 42]) {
      for (const find of [findCityCorporation, findMetro, findMunicipality]) assert.equal(find(q), null, String(q));
      assert.deepEqual(searchCities(q), []);
    }
    for (const list of [cityCorporations, metros, municipalities]) assert.throws(() => list('nowhere'), RangeError);
  });
  test('CommonJS, ESM and types match', () => {
    assert.equal(require('../cities.cjs'), cities);
    const read = (ext) => readFileSync(new URL(`../cities.${ext}`, import.meta.url), 'utf8');
    assert.equal(read('d.ts'), read('d.cts'));
    for (const fn of Object.keys(cities)) assert.match(read('d.mts'), new RegExp(`function ${fn}\\(`));
  });
});
