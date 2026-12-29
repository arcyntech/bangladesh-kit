import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import phone, { OPERATORS, normalize, isValid, toE164, operator, format, maskPhone, parse } from '../index.mjs';

const require = createRequire(import.meta.url);

describe('normalize', () => {
  test('spec example', () => {
    assert.equal(normalize('+880 1712-345678'), '01712345678');
  });
  test('common input styles', () => {
    for (const input of [
      '01712345678',
      '+8801712345678',
      '8801712345678',
      '008801712345678',
      '+88 01712 345 678',
      '880-1712-345678',
      '1712345678',
      '(+880) 1712.345.678',
      '০১৭১২৩৪৫৬৭৮',
      '+৮৮০১৭১২৩৪৫৬৭৮',
      1712345678,
      ' 01712345678 ',
    ]) {
      assert.equal(normalize(input), '01712345678', String(input));
    }
  });
  test('rejects non-mobile shapes', () => {
    for (const input of ['', 'abc', '0171234567', '017123456789', '+1 415 555 0100', '02-9876543', null, undefined, {}, 1.5, NaN]) {
      assert.equal(normalize(input), null, String(input));
    }
  });
  test('rejects letters and other characters around or inside a number', () => {
    for (const input of [
      'abc01712345678x', '01712345678x', 'call 01712345678', 'tel:01712345678', 'ফোন ০১৭১২৩৪৫৬৭৮', '০১৭১২৩৪৫৬৭৮টি',
      '01712O345678', '01712$345678', '#01712345678', '01712,345678', '01712+345678', '++8801712345678', '01712345678+',
    ]) {
      assert.equal(normalize(input), null, input);
      assert.equal(isValid(input), false, input);
      assert.equal(toE164(input), null, input);
      assert.equal(parse(input).valid, false, input);
    }
  });
  test('accepts the spaces and dashes that come with copied text', () => {
    for (const input of ['\u202a+880 1712-345678\u202c', '01712\u00a0345678', '01712\u2011345678', '01712–345678', '[017] 1234.5678', '01712345678\n']) {
      assert.equal(normalize(input), '01712345678', JSON.stringify(input));
    }
  });
  test('normalizes shape even for unassigned prefixes (validity is separate)', () => {
    assert.equal(normalize('01212345678'), '01212345678');
    assert.equal(isValid('01212345678'), false);
  });
});

describe('isValid', () => {
  test('valid prefixes 013–019', () => {
    for (const p of ['013', '014', '015', '016', '017', '018', '019']) {
      assert.equal(isValid(`${p}12345678`), true, p);
    }
  });
  test('invalid numbers', () => {
    for (const bad of ['01012345678', '01112345678', '01212345678', '02123456789', '0171234567', '', 'hello', null, '+44 7700 900123']) {
      assert.equal(isValid(bad), false, String(bad));
    }
  });
});

describe('operator', () => {
  test('prefix table', () => {
    assert.equal(operator('01312345678'), 'Grameenphone');
    assert.equal(operator('01712345678'), 'Grameenphone');
    assert.equal(operator('01412345678'), 'Banglalink');
    assert.equal(operator('01912345678'), 'Banglalink');
    assert.equal(operator('01512345678'), 'Teletalk');
    assert.equal(operator('01612345678'), 'Robi');
    assert.equal(operator('01812345678'), 'Robi');
    assert.equal(operator('+880 1612-345678'), 'Robi');
  });
  test('invalid → null', () => {
    assert.equal(operator('01212345678'), null);
    assert.equal(operator('nope'), null);
  });
  test('OPERATORS is frozen and covers 013–019', () => {
    assert.ok(Object.isFrozen(OPERATORS));
    assert.deepEqual(Object.keys(OPERATORS).sort(), ['013', '014', '015', '016', '017', '018', '019']);
  });
});

describe('toE164 / format / maskPhone', () => {
  test('toE164', () => {
    assert.equal(toE164('01712-345678'), '+8801712345678');
    assert.equal(toE164('01212345678'), null);
  });
  test('format', () => {
    assert.equal(format('+8801712345678'), '01712-345678');
    assert.equal(format('01712345678', { style: 'local' }), '01712-345678');
    assert.equal(format('01712345678', { style: 'international' }), '+880 1712-345678');
    assert.equal(format('123'), null);
    assert.throws(() => format('01712345678', { style: 'weird' }), RangeError);
  });
  test('maskPhone', () => {
    assert.equal(maskPhone('01712345678'), '017*****678');
    assert.equal(maskPhone('+880 1712-345678', { visibleStart: 5, visibleEnd: 2, char: '•' }), '01712••••78');
    assert.equal(maskPhone('01712345678', { visibleStart: 0, visibleEnd: 0 }), '***********');
    assert.equal(maskPhone('bad'), null);
    assert.throws(() => maskPhone('01712345678', { visibleStart: 6, visibleEnd: 6 }), RangeError);
  });
});

describe('parse', () => {
  test('valid', () => {
    assert.deepEqual(parse('+880 1912-345678'), {
      input: '+880 1912-345678',
      normalized: '01912345678',
      valid: true,
      e164: '+8801912345678',
      operator: 'Banglalink',
      prefix: '019',
    });
  });
  test('invalid', () => {
    const r = parse('01112345678');
    assert.equal(r.valid, false);
    assert.equal(r.normalized, '01112345678');
    assert.equal(r.operator, null);
    assert.equal(r.e164, null);
  });
});

describe('packaging', () => {
  test('CommonJS and ESM expose the same API', () => {
    const cjs = require('../index.cjs');
    assert.equal(cjs.normalize, normalize);
    assert.deepEqual(Object.keys(cjs).sort(), Object.keys(phone).sort());
  });
  test('CJS type declarations mirror index.d.ts', () => {
    const a = readFileSync(new URL('../index.d.ts', import.meta.url), 'utf8');
    const b = readFileSync(new URL('../index.d.cts', import.meta.url), 'utf8');
    assert.equal(a, b);
  });
});
