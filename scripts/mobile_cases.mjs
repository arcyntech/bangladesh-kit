// Prints what the JavaScript packages answer, for the tests of the Dart and Kotlin packages, which
// must give the same answers. One case per line: function, arguments and answer, with tabs between.
import geo from '../packages/bangladesh-geo/index.cjs';
import areas from '../packages/bangladesh-geo/areas.cjs';
import cities from '../packages/bangladesh-geo/cities.cjs';
import post from '../packages/bangladesh-geo/postcodes.cjs';
import un from '../packages/bangladesh-geo/unions.cjs';
import phone from '../packages/bd-phone/index.cjs';
import taka from '../packages/bd-taka/index.cjs';

const lines = [];
const text = (v) => (v === null || v === undefined || Number.isNaN(v) ? '-' : String(v));
const escape = (s) => s.replace(/[\\\t\n\r]/g, (c) => ({ '\\': '\\\\', '\t': '\\t', '\n': '\\n', '\r': '\\r' })[c]);
const add = (name, args, answer) => lines.push([name, ...args.map(String), text(answer)].map(escape).join('\t'));
const id = (x) => x && x.id;
const ids = (list) => list.map((x) => x.id ?? x.code).join(' ');
const matches = (list) => list.map((r) => `${r.item.id}=${r.score}`).join(' ');

// The same "random" numbers on every run.
let seed = 20261229;
const random = (n) => {
  seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff;
  return (seed >>> 8) % n;
};
const pick = (list) => list[random(list.length)];
const sample = (list, n) => Array.from({ length: n }, () => pick(list));
const letters = [...'abcdefghijklmnopqrstuvwxyzকখগচজটডনপবমরলশসািীুোে্ '];
const typo = (s, n = 1) => {
  for (let i = 0; i < n; i++) {
    const at = random(s.length + 1);
    s = s.slice(0, at) + pick(['', pick(letters)]) + s.slice(at + random(2));
  }
  return s;
};

// Everything in the lists.
const place = (p, ...more) => [p.id, p.name, p.bn, ...more, p.aliases.join(',')].map(text).join('|');
for (const d of geo.divisions()) add('division', [], place(d));
for (const d of geo.districts()) add('district', [], place(d, d.divisionId));
for (const u of areas.upazilas()) add('upazila', [], place(u, u.districtId));
for (const t of areas.thanas()) add('thana', [], place(t, t.districtId, t.upazilaId, t.metro));
for (const c of cities.cityCorporations()) add('cityCorporation', [], place(c, c.districtId, c.short));
for (const m of cities.metros()) add('metro', [], place(m, m.districtId, m.short));
for (const m of cities.municipalities()) add('municipality', [], place(m, m.districtId));
for (const u of un.unions()) add('union', [], place(u, u.districtId, u.upazilaId));
for (const p of post.postcodes()) add('postcode', [], [p.code, p.office, p.bn, p.districtId].join('|'));

// Lists by parent.
for (const d of geo.divisions()) add('districtsOf', [d.name], ids(geo.districts(d.name)));
for (const d of geo.districts()) {
  add('divisionOf', [d.bn], id(geo.divisionOf(d.bn)));
  add('inDistrict', [d.name], [areas.upazilas, areas.thanas, cities.cityCorporations, cities.metros, cities.municipalities, post.postcodes, (district) => un.unions({ district })]
    .map((list) => list(d.name).length).join(' '));
}
for (const u of areas.upazilas()) add('unionsOf', [u.id], un.unions({ upazila: u.id }).length);
for (const m of cities.metros()) add('metroThanas', [m.short], ids(cities.metroThanas(m)));

// Lookups by name, by a part of a name and with typos.
const namesOf = (list) => list.flatMap((p) => [p.id, p.name, p.bn, ...p.aliases]);
const districtNames = namesOf([...geo.divisions(), ...geo.districts()]);
const odd = ['', ' ', ',', '-', 'district', 'জেলা', 'London', 'ঢাকাdistrict', 'Dhakadistrict', 'Dhaka 😀', "Cox's Bazar", 'Cox’s Bazar', 'DHAKA', 'Dha\u00a0ka', 'Dha\tka', 'Dhaka\n', 'ঢাকা\u200c', 'ব্রাহ্মণবাড়িয়া', 'ব্রাহ্মণবাড়িয়া', 'Dhaka Division'];
for (const q of new Set([...odd, ...districtNames, ...districtNames.map((n) => `${n} district`), ...sample(districtNames, 400).map((n) => typo(n, 1 + random(2))), ...sample(districtNames, 200).map((n) => n.slice(0, 1 + random(n.length)))])) {
  add('findDivision', [q], id(geo.findDivision(q)));
  add('findDistrict', [q], id(geo.findDistrict(q)));
  add('searchDistricts', [q], matches(geo.search(q)));
}

const areaNames = namesOf([...areas.upazilas(), ...areas.thanas(), ...cities.cityCorporations(), ...cities.metros(), ...cities.municipalities()]);
const typed = ['Tongi', 'Uttara', 'Mirpur', 'Uttara, Dhaka', 'Tongi, Gazipur', 'Kaliganj', 'Kaliganj, Gazipur', 'Gazipur Kaliganj', 'Shavar', 'Savar Upazila', 'সাভার উপজেলা', 'Dhanmondi Thana', 'Dhaka City', 'DNCC', 'dmp', 'RpMP', 'Bogra city corporation', 'Savar Pourashava', 'Savar Paurasava', 'সাভার পৌরসভা', 'ঢাকা উত্তর সিটি কর্পোরেশন', 'Metro', 'City', 'City, Dhaka', 'Dhaka-1207', '১২০৭', '12', '1207', 'Dhaka 1207 1208', 'Gulshan', 'G.P.O', 'Matijheel', 'Dhaka,'];
for (const q of new Set([...odd, ...typed, ...sample(areaNames, 700), ...sample(areaNames, 700).map((n) => typo(n, 1 + random(2))), ...sample(areaNames, 400).map((n) => n.slice(0, 1 + random(n.length))), ...sample(areaNames, 300).map((n) => `${n}, ${pick(districtNames)}`)])) {
  add('findUpazila', [q], id(areas.findUpazila(q)));
  add('findThana', [q], id(areas.findThana(q)));
  add('findThanaIn', [q, 'Dhaka'], id(areas.findThana(q, { district: 'Dhaka' })));
  add('searchAreas', [q], matches(areas.searchAreas(q)));
  add('findCityCorporation', [q], id(cities.findCityCorporation(q)));
  add('findMetro', [q], id(cities.findMetro(q)));
  add('findMunicipality', [q], id(cities.findMunicipality(q)));
  add('searchCities', [q], matches(cities.searchCities(q)));
  add('findPostcode', [q], post.findPostcode(q)?.code);
  add('searchPostcodes', [q], ids(post.searchPostcodes(q)));
}

const all = un.unions();
const unionNames = namesOf(all);
for (const q of new Set([...odd, 'union', 'Ashulia Union', 'Ashulia, Savar, Dhaka', 'Rampur', 'Rampur, Cumilla', 'আশুলিয়া ইউনিয়ন', 'Ashulia, London', 'Ashulia,', 'Kaliganj, Kaliganj', ...sample(unionNames, 300), ...sample(unionNames, 300).map((n) => typo(n, 1 + random(2))), ...sample(all, 200).map((u) => `${u.name}, ${pick([u.upazilaId, u.districtId])}`)])) {
  add('findUnion', [q], id(un.findUnion(q)));
  add('findUnionIn', [q, 'Cumilla'], id(un.findUnion(q, { district: 'Cumilla' })));
  add('searchUnions', [q], ids(un.searchUnions(q)));
}

// Phone numbers.
const bangla = (s) => taka.toBanglaDigits(s);
const phones = ['', 'abc', '0', '00', '88', '880', '٠١٧١٢٣٤٥٦٧٨', '01212345678', '+880 1712-345678', '(017) 1234-5678'];
for (let i = 0; i < 400; i++) {
  const number = `${pick(['', '0', '880', '+880', '88', '+88 0', '00880', '0088'])}1${random(10)}${Array.from({ length: pick([7, 8, 8, 8, 9]) }, () => random(10)).join('')}`;
  phones.push(random(3) ? number : bangla(number));
}
// The same numbers with other characters in them. Some are allowed, such as spaces and dashes.
const extra = [' ', '-', '.', '(', ')', '[', ']', '+', '\u00a0', '\u2011', '\u2013', '\u202a', '\u200b', '\ufeff', 'x', 'O', 'ক', '\u09bf', '$', '#', ',', '/', '_', '😀', '٣'];
for (let i = 0; i < 400; i++) {
  let text = pick(phones);
  for (let n = 1 + random(3); n > 0; n--) {
    const at = random(text.length + 1);
    text = text.slice(0, at) + pick(extra) + text.slice(at);
  }
  phones.push(text);
}
for (const p of phones) {
  add('normalizePhone', [p], phone.normalize(p));
  add('phoneToE164', [p], phone.toE164(p));
  add('phoneOperator', [p], phone.operator(p));
  add('formatPhone', [p], phone.format(p));
  add('formatPhoneInternational', [p], phone.format(p, { style: 'international' }));
  add('maskPhone', [p], phone.maskPhone(p));
  add('maskPhoneEnd', [p], phone.maskPhone(p, { visibleStart: 0, visibleEnd: 4, char: '•' }));
}

// Amounts, written as text so that every language reads the same number. None is so long that
// JavaScript itself rounds it.
const amounts = ['0', '-0.001', '1', '-1', '0.005', '1.005', '-1.005', '2.675', '0.5', '99.995', '999.999', '1000', '99999.99', '99999.999', '100000', '9999999.994', '10000000', '1234567.5', '-1234567.5', '123456789012.35', '1000000000000', '0.0000001', '1250000', '-0.4'];
for (let i = 0; i < 400; i++) amounts.push(`${random(4) ? '' : '-'}${random(10 ** (1 + random(6)))}${random(2) ? random(10 ** (1 + random(4))) : ''}${random(2) ? `.${1 + random(9999)}` : ''}`.replace(/^(-?)0+(?=\d)/, '$1'));
for (const a of amounts) {
  const n = Number(a);
  add('formatTaka', [a], taka.formatTaka(n));
  add('formatTakaOptions', [a], taka.formatTaka(n, { bangla: true, decimals: 1, symbol: 'Tk', space: true }));
  add('formatTakaPlain', [a], taka.formatTaka(n, { symbol: false, decimals: 0 }));
  add('formatNumber', [a], taka.formatNumber(n, { decimals: 3 }));
  if (Number.isInteger(n) && !Object.is(n, -0)) {
    add('numberToWords', [a], taka.numberToWords(n));
    add('numberToWordsBn', [a], taka.numberToWords(n, { lang: 'bn' }));
  }
  add('takaInWords', [a], taka.takaInWords(n));
  add('takaInWordsBn', [a], taka.takaInWords(n, { lang: 'bn', only: true }));
  add('compactTaka', [a], taka.compact(n));
  add('compactTakaBn', [a], taka.compact(n, { lang: 'bn', maxDecimals: 0 }));
}
for (let i = 0; i < 100; i++) add('numberToWordsBn', [i], taka.numberToWords(i, { lang: 'bn' }));
for (const t of ['', 'abc', '৳১২,৩৪৫', '৳12,34,567.50', 'Tk 500', 'Tk. 500', 'tk500', 'BDT 1,000', '১০০ টাকা', '1,000/-', '1,000/- ', '(250)', '(-250)', '-250', '+250', '--5', '5.', '.5', '.', '1.2.3', '1e5', '1 000', ' 1_000 ', '৳', '৫০০ taka', '12abc', '(5', '\u00a05', '5\n', '-0']) {
  const n = taka.parseTaka(t);
  add('parseTaka', [t], Object.is(n, -0) ? 0 : n);
}

process.stdout.write(`${lines.join('\n')}\n`);
