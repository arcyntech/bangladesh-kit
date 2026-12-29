// Runs the JavaScript packages on the inputs given on stdin, for test_parity.py.
import { readFileSync } from 'node:fs';
import phone from '../../packages/bd-phone/index.cjs';
import geo from '../../packages/bangladesh-geo/index.cjs';
import areas from '../../packages/bangladesh-geo/areas.cjs';
import cities from '../../packages/bangladesh-geo/cities.cjs';
import un from '../../packages/bangladesh-geo/unions.cjs';
import post from '../../packages/bangladesh-geo/postcodes.cjs';
import taka from '../../packages/bd-taka/index.cjs';
import { callTool, tools } from '../../packages/bangladesh-mcp/src/tools.mjs';

const { phones, places, areas: areaNames, unions: unionNames, amounts, texts, calls } = JSON.parse(readFileSync(0, 'utf8'));
const id = (x) => x && x.id;

process.stdout.write(
  JSON.stringify({
    phones: phones.map((p) => [
      phone.normalize(p),
      phone.isValid(p),
      phone.toE164(p),
      phone.operator(p),
      phone.format(p),
      phone.format(p, { style: 'international' }),
      phone.maskPhone(p),
    ]),
    places: places.map((p) => [
      id(geo.findDistrict(p)),
      id(geo.findDivision(p)),
      id(geo.divisionOf(p)),
      geo.search(p, { limit: 100 }).map((r) => [r.type, r.score, r.item.id]),
    ]),
    areas: areaNames.map((a) => [
      id(areas.findUpazila(a)),
      id(areas.findThana(a)),
      id(areas.findUpazila(a, { district: 'Dhaka' })),
      areas.searchAreas(a).map((r) => [r.type, r.score, r.item.id]),
      post.findPostcode(a)?.code ?? null,
      post.searchPostcodes(a).map((p) => p.code),
    ]),
    cities: areaNames.map((a) => [
      id(cities.findCityCorporation(a)),
      id(cities.findMetro(a)),
      id(cities.findMunicipality(a)),
      cities.searchCities(a).map((r) => [r.type, r.score, r.item.id]),
    ]),
    unions: unionNames.map((a) => [
      id(un.findUnion(a)),
      id(un.findUnion(a, { district: 'Cumilla' })),
      un.searchUnions(a).map(id),
    ]),
    amounts: amounts.map((a) => [
      taka.formatTaka(a),
      taka.formatTaka(a, { bangla: true, decimals: 1, symbol: 'Tk', space: true }),
      taka.formatTaka(a, { symbol: false, decimals: 0 }),
      taka.formatNumber(a),
      taka.formatNumber(a, { decimals: 3 }),
      taka.numberToWords(a),
      taka.numberToWords(a, { lang: 'bn' }),
      taka.takaInWords(a),
      taka.takaInWords(a, { lang: 'bn', only: true }),
      taka.compact(a),
      taka.compact(a, { lang: 'bn', maxDecimals: 0 }),
    ]),
    texts: texts.map((t) => taka.parseTaka(t)), // NaN becomes null
    calls: calls.map(([name, args]) => {
      const result = callTool(name, args);
      return [Boolean(result.isError), result.structuredContent ?? null];
    }),
    tools: tools.map(({ name, description, inputSchema }) => ({ name, description, inputSchema })),
    divisions: geo.divisions().map((d) => [d.id, d.name, d.bn, d.aliases]),
    districts: geo.districts().map((d) => [d.id, d.name, d.bn, d.divisionId, d.aliases]),
    upazilas: areas.upazilas().map((u) => [u.id, u.name, u.bn, u.districtId, u.aliases]),
    thanas: areas.thanas().map((t) => [t.id, t.name, t.bn, t.districtId, t.upazilaId, t.metro, t.aliases]),
    cityCorporations: cities.cityCorporations().map((c) => [c.id, c.name, c.bn, c.short, c.districtId, c.aliases]),
    metros: cities.metros().map((m) => [m.id, m.name, m.bn, m.short, m.districtId, m.aliases]),
    municipalities: cities.municipalities().map((m) => [m.id, m.name, m.bn, m.districtId, m.aliases]),
    unionList: un.unions().map((u) => [u.id, u.name, u.bn, u.upazilaId, u.districtId, u.aliases]),
    postcodes: post.postcodes().map((p) => [p.code, p.office, p.bn, p.districtId]),
  }),
);
