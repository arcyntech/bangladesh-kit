import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { districts } from '../index.mjs';
import areas, { findThana, findUpazila, searchAreas, thanas, upazilas } from '../areas.mjs';
import post, { findPostcode, postcodes, searchPostcodes } from '../postcodes.mjs';

const require = createRequire(import.meta.url);
const id = (x) => x && x.id;

describe('areas', () => {
  for (const [name, list] of [['upazilas', upazilas()], ['thanas', thanas()]]) {
    test(`${name}: unique ids, clean names, every district covered`, () => {
      assert.equal(new Set(list.map((a) => a.id)).size, list.length);
      for (const a of list) {
        assert.ok(a.id.startsWith(a.districtId), a.id);
        assert.match(a.id, /^[a-z]+(-[a-z]+)*$/);
        assert.match(a.name, /^[A-Z][A-Za-z' -]+$/, a.id);
        assert.match(a.bn, /^[\u0980-\u09ff][\u0980-\u09ff ]+$/, a.id);
        assert.equal(a.bn, a.bn.normalize('NFC'));
        assert.ok(Object.isFrozen(a));
      }
      assert.deepEqual(new Set(list.map((a) => a.districtId)), new Set(districts().map((d) => d.id)));
    });
  }
  test('counts', () => {
    assert.equal(upazilas().length, 503);
    assert.equal(upazilas('Comilla').length, 18);
    assert.equal(upazilas('dhaka').length, 5);
    const metro = {};
    for (const t of thanas()) if (t.metro) metro[t.metro] = (metro[t.metro] || 0) + 1;
    assert.deepEqual(metro, { DMP: 50, CMP: 16, RMP: 12, GMP: 8, KMP: 8, SMP: 6, RPMP: 6, BMP: 4 });
  });
  test('every thana points to an upazila of its own district, or to none', () => {
    const byId = new Map(upazilas().map((u) => [u.id, u]));
    for (const t of thanas()) {
      if (t.upazilaId) assert.equal(byId.get(t.upazilaId).districtId, t.districtId, t.id);
      if (byId.has(t.id)) assert.equal(t.upazilaId, t.id);
    }
  });
  test('every name finds its own area', () => {
    for (const [list, find] of [[upazilas(), findUpazila], [thanas(), findThana]]) {
      for (const a of list) {
        assert.equal(find(a.id), a);
        for (const name of [a.name, a.bn, ...a.aliases]) {
          assert.equal(find(name, { district: a.districtId }), a, `${a.id}: ${name}`);
          assert.equal(find(`${name}, ${a.districtId}`), a, `${a.id}: ${name}, ${a.districtId}`);
        }
      }
    }
  });
  test('Banglish spellings of every upazila', () => {
    const swaps = { ganj: 'gonj', sh: 's', s: 'sh', a: 'o', o: 'a', i: 'ee', u: 'oo', bh: 'v', j: 'z', z: 'j', ph: 'f', f: 'ph', chh: 'ch', pur: 'poor' };
    for (const u of upazilas()) {
      const name = u.name.toLowerCase();
      for (const [from, to] of Object.entries(swaps)) {
        if (name.includes(from)) {
          const typed = name.replace(from, to);
          assert.equal(id(findUpazila(typed, { district: u.districtId })), u.id, typed);
        }
      }
    }
  });
  test('spellings people type', () => {
    const cases = {
      Shavar: 'dhaka-savar',
      'savar upozila': 'dhaka-savar',
      'সাভার উপজেলা': 'dhaka-savar',
      Monohorgonj: 'cumilla-manoharganj',
      Shrimongol: 'moulvibazar-sreemangal',
      Jhikorgacha: 'jashore-jhikargachha',
      Vanga: 'faridpur-bhanga',
      Isshordi: 'pabna-ishwardi',
      'সীতাকুন্ড': 'chattogram-sitakunda',
      Indurkani: 'pirojpur-zianagar',
      'Bogra Sadar': 'bogura-sadar',
      'Kaligonj, Gajipur': 'gazipur-kaliganj',
    };
    for (const [typed, expected] of Object.entries(cases)) assert.equal(id(findUpazila(typed)), expected, typed);
    const cityCases = {
      Danmondi: 'dhaka-dhanmondi',
      'Gulsan thana': 'dhaka-gulshan',
      Motijhil: 'dhaka-motijheel',
      'Kotwali, Chittagong': 'chattogram-kotwali',
      'কোতয়ালী ঢাকা': 'dhaka-kotwali',
    };
    for (const [typed, expected] of Object.entries(cityCases)) assert.equal(id(findThana(typed)), expected, typed);
  });
  test('a name used in several districts needs the district', () => {
    assert.equal(findUpazila('Kaliganj'), null);
    assert.equal(findUpazila('Kaligonj'), null);
    assert.equal(findUpazila('Kaliganj', { district: 'Satkhira' }).id, 'satkhira-kaliganj');
    assert.equal(findUpazila('Kaliganj', { district: districts()[0] }), null);
    assert.equal(findThana('Kotwali'), null);
    assert.equal(findUpazila('Savar', { district: 'Sylhet' }), null);
  });
  test('the start of a name counts only when it can mean one place', () => {
    assert.equal(findUpazila('Tongi'), null); // Not Tongibari: Gazipur has Tongi East and Tongi West.
    assert.equal(findUpazila('Tongiba').id, 'munshiganj-tongibari');
    assert.equal(findUpazila('Tongi', { district: 'Munshiganj' }).id, 'munshiganj-tongibari');
    const ids = (q) => searchAreas(q).map((r) => r.item.id);
    assert.deepEqual(ids('Tongi'), ['munshiganj-tongibari', 'gazipur-tongi-east', 'gazipur-tongi-west']);
    assert.deepEqual(ids('Tongi, Gazipur'), ['gazipur-tongi-east', 'gazipur-tongi-west']);
    assert.deepEqual(ids('Uttara, Dhaka'), ['dhaka-uttara-east', 'dhaka-uttara-west']);
  });
  test('unknown input', () => {
    for (const q of ['London', 'Sadar', '', ' ', 'upazila', null, undefined, 42]) {
      assert.equal(findUpazila(q), null, String(q));
      assert.equal(findThana(q), null, String(q));
    }
    for (const call of [upazilas, thanas]) assert.throws(() => call('nowhere'), RangeError);
    assert.throws(() => findUpazila('Savar', { district: 'nowhere' }), RangeError);
  });
  test('searchAreas', () => {
    const ids = (q, options) => searchAreas(q, options).map((r) => `${r.type} ${r.item.id}`);
    assert.deepEqual(ids('Mirpur'), ['upazila kushtia-mirpur', 'thana dhaka-mirpur']);
    assert.deepEqual(ids('Savar'), ['upazila dhaka-savar']);
    assert.deepEqual(ids('Dhanmandi'), ['thana dhaka-dhanmondi']);
    assert.equal(ids('kaliganj').length, 4);
    assert.deepEqual(ids('kaliganj', { district: 'Gazipur' }), ['upazila gazipur-kaliganj']);
    assert.equal(ids('a', { limit: 3 }).length, 3);
    assert.deepEqual(ids(''), []);
    assert.deepEqual(searchAreas(undefined), []);
  });
});

describe('postcodes', () => {
  test('four digits, unique, sorted, every district covered', () => {
    const list = postcodes();
    const codes = list.map((p) => p.code);
    assert.equal(new Set(codes).size, codes.length);
    assert.deepEqual(codes, [...codes].sort());
    assert.ok(list.length > 1300);
    for (const p of list) {
      assert.match(p.code, /^[1-9][0-9]{3}$/);
      assert.match(p.office, /^[A-Z][A-Za-z'. -]+$/, p.code);
      assert.match(p.bn, /^[\u0980-\u09ff][\u0980-\u09ff .-]+$/, p.code);
    }
    assert.equal(new Set(list.map((p) => p.districtId)).size, 64);
  });
  test('findPostcode', () => {
    for (const value of [1340, '1340', '১৩৪০', 'Savar-1340', 'সাভার ১৩৪০']) {
      assert.equal(findPostcode(value).office, 'Savar', String(value));
    }
    assert.equal(findPostcode('5470').districtId, 'rangpur');
    for (const value of ['9999', '134', '13401', '1340 1341', '', 'Savar', null, NaN, 13.4]) {
      assert.equal(findPostcode(value), null, String(value));
    }
  });
  test('searchPostcodes', () => {
    const codes = (q, options) => searchPostcodes(q, options).map((p) => p.code);
    assert.deepEqual(codes('Savar'), ['1340', '1343', '1344']);
    assert.equal(codes('Shavar')[0], '1340');
    assert.equal(codes('সাভার')[0], '1340');
    assert.deepEqual(codes('Gulsan'), ['1212']);
    assert.deepEqual(codes('134', { limit: 2 }), ['1340', '1341']);
    assert.deepEqual(codes('১৩৪', { limit: 1 }), ['1340']);
    assert.deepEqual(codes('Savar', { district: 'Sylhet' }), []);
    assert.deepEqual(codes(''), []);
    assert.throws(() => postcodes('nowhere'), RangeError);
  });
});

describe('packaging', () => {
  test('CommonJS, ESM and the two CommonJS type files match', () => {
    for (const [name, esm] of [['areas', areas], ['postcodes', post]]) {
      assert.equal(require(`../${name}.cjs`), esm);
      const read = (ext) => readFileSync(new URL(`../${name}.${ext}`, import.meta.url), 'utf8');
      assert.equal(read('d.ts'), read('d.cts'));
      for (const fn of Object.keys(esm)) assert.match(read('d.mts'), new RegExp(`function ${fn}\\(`));
    }
  });
  test('every file the package needs is published', () => {
    const { files, exports } = require('../package.json');
    for (const file of files) readFileSync(new URL(`../${file}`, import.meta.url));
    for (const file of ['match.cjs', 'lookup.cjs', 'areas-data.cjs', 'cities-data.cjs', 'postcodes-data.cjs', 'unions-data.cjs']) assert.ok(files.includes(file));
    for (const entry of ['./areas', './cities', './postcodes', './unions']) {
      for (const { types, default: main } of Object.values(exports[entry])) {
        assert.ok(files.includes(types.slice(2)) && files.includes(main.slice(2)));
      }
    }
  });
});
