import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import kit, { formatTaka, isValid, findDistrict, taka, phone, geo } from '../index.mjs';

const require = createRequire(import.meta.url);

test('flat ESM exports from all three libraries', () => {
  assert.equal(typeof formatTaka, 'function');
  assert.equal(typeof isValid, 'function');
  assert.equal(typeof findDistrict, 'function');
  assert.equal(isValid('01712345678'), true);
  assert.ok(formatTaka(1234567).includes('৳'));
});

test('namespaced exports', () => {
  assert.equal(taka.formatTaka, formatTaka);
  assert.equal(phone.isValid, isValid);
  assert.equal(geo.findDistrict, findDistrict);
  assert.equal(geo.districts().length, 64);
});

test('CommonJS require works', () => {
  const cjs = require('../index.cjs');
  assert.equal(cjs.formatTaka, kit.formatTaka);
  assert.equal(cjs.divisions().length, 8);
});

test('areas, cities, postcodes and unions have their own entry points', async () => {
  for (const name of ['areas', 'cities', 'postcodes', 'unions']) {
    const esm = await import(`bangladesh-kit/${name}`);
    assert.equal(esm.default, require(`bangladesh-kit/${name}`));
    assert.equal(esm.default, require(`bangladesh-geo/${name}`));
  }
  const { findUpazila } = await import('bangladesh-kit/areas');
  assert.equal(findUpazila('Shavar').id, 'dhaka-savar');
});

test('the entry points also work without "exports", as in older React Native', () => {
  for (const name of ['areas', 'cities', 'postcodes', 'unions']) {
    assert.equal(require(`../${name}.js`), require(`bangladesh-kit/${name}`));
    assert.equal(require(`../../bangladesh-geo/${name}.js`), require(`bangladesh-geo/${name}`));
  }
});
