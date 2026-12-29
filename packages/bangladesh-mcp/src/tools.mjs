import { formatTaka, takaInWords, compact, parseTaka } from 'bd-taka';
import { parse as parsePhone, format as formatPhone } from 'bd-phone';
import { divisions, districts, findDistrict, findDivision, search } from 'bangladesh-geo';
import { findThana, findUpazila, searchAreas, thanas, upazilas } from 'bangladesh-geo/areas';
import {
  cityCorporations,
  findCityCorporation,
  findMetro,
  findMunicipality,
  municipalities,
  searchCities,
} from 'bangladesh-geo/cities';
import { findPostcode, searchPostcodes } from 'bangladesh-geo/postcodes';
import { findUnion, searchUnions, unions } from 'bangladesh-geo/unions';

/** Accept a number or a Taka string ("৳১২,৩৪৫", "Tk 1,000"). */
function toAmount(value) {
  const n = typeof value === 'number' ? value : parseTaka(String(value));
  if (!Number.isFinite(n)) throw new Error(`Not a valid amount: ${JSON.stringify(value)}`);
  return n;
}

const amountSchema = {
  type: ['number', 'string'],
  description: 'Amount in Taka. A number, or a string such as "৳১২,৩৪৫" or "Tk 1,000".',
};

/** Tool definitions (JSON Schema) and pure handlers that return plain JSON-able objects. */
export const tools = [
  {
    name: 'taka_format',
    description:
      'Format an amount as Bangladeshi Taka with South-Asian lakh/crore grouping (৳12,34,567.50), optionally with Bangla digits, plus a compact form (12.35 Lakh).',
    inputSchema: {
      type: 'object',
      properties: {
        amount: amountSchema,
        decimals: { type: 'integer', minimum: 0, maximum: 20, description: 'Fraction digits (default 2).' },
        bangla: { type: 'boolean', description: 'Use Bangla digits (০-৯).' },
        symbol: { type: ['boolean', 'string'], description: 'true (default) for ৳, false for none, or a custom prefix like "Tk ".' },
      },
      required: ['amount'],
      additionalProperties: false,
    },
    handler: ({ amount, decimals, bangla, symbol }) => {
      const n = toAmount(amount);
      return {
        amount: n,
        formatted: formatTaka(n, { decimals, bangla, symbol }),
        compact: compact(n, { lang: bangla ? 'bn' : 'en' }),
      };
    },
  },
  {
    name: 'taka_in_words',
    description:
      'Spell a Taka amount in words (English or Bangla) using lakh/crore, with paisa — e.g. for cheques, invoices and receipts.',
    inputSchema: {
      type: 'object',
      properties: {
        amount: amountSchema,
        lang: { type: 'string', enum: ['en', 'bn'], description: 'Language (default "en").' },
        only: { type: 'boolean', description: 'Append "Only" / "মাত্র".' },
      },
      required: ['amount'],
      additionalProperties: false,
    },
    handler: ({ amount, lang = 'en', only }) => {
      const n = toAmount(amount);
      return { amount: n, lang, words: takaInWords(n, { lang, only }) };
    },
  },
  {
    name: 'phone_validate',
    description:
      'Normalize and validate a Bangladeshi mobile number (+880 / 880 / 01… / Bangla digits) and detect the operator by prefix. Note: numbers can be ported between operators, so the operator is the prefix owner.',
    inputSchema: {
      type: 'object',
      properties: { phone: { type: 'string', description: 'Phone number in any common format.' } },
      required: ['phone'],
      additionalProperties: false,
    },
    handler: ({ phone }) => {
      const r = parsePhone(phone);
      return {
        input: r.input,
        normalized: r.normalized,
        valid: r.valid,
        operator: r.operator,
        e164: r.e164,
        pretty: r.valid ? formatPhone(r.normalized) : null,
      };
    },
  },
  {
    name: 'geo_lookup',
    description:
      'Look up a Bangladeshi district or division by English or Bangla name, old spelling (Chittagong, Comilla, Jessore, Bogra…) or a close typo. Returns the best match with its division, plus other search hits.',
    inputSchema: {
      type: 'object',
      properties: { query: { type: 'string', description: 'Name to look up, e.g. "Comilla" or "কুমিল্লা".' } },
      required: ['query'],
      additionalProperties: false,
    },
    handler: ({ query }) => {
      const district = findDistrict(query);
      const division = findDivision(query);
      const hits = search(query, { limit: 10 }).map((h) => ({ type: h.type, id: h.item.id, name: h.item.name, bn: h.item.bn }));
      const withDivision = (d) => d && { ...d, division: divisions().find((v) => v.id === d.divisionId) };
      return {
        query,
        found: Boolean(district || division),
        district: withDivision(district) || null,
        division: division ? { ...division, districts: districts(division.id).map((d) => d.name) } : null,
        matches: hits,
      };
    },
  },
  {
    name: 'geo_list_districts',
    description:
      'List Bangladeshi districts (all 64, or those in one division) with English and Bangla names. Without a division it also lists the 8 divisions.',
    inputSchema: {
      type: 'object',
      properties: {
        division: { type: 'string', description: 'Optional division id or name (English or Bangla), e.g. "sylhet" or "চট্টগ্রাম".' },
      },
      additionalProperties: false,
    },
    handler: ({ division } = {}) => {
      const list = districts(division);
      const out = { count: list.length, districts: list.map(({ id, name, bn, divisionId }) => ({ id, name, bn, divisionId })) };
      if (!division) out.divisions = divisions().map(({ id, name, bn }) => ({ id, name, bn }));
      else out.division = findDivision(division);
      return out;
    },
  },
  {
    name: 'geo_lookup_area',
    description:
      'Look up a Bangladeshi upazila, thana, city corporation (DNCC), metropolitan area (DMP), municipality or union by English or Bangla name or a Banglish spelling (Shavar, Monohorgonj). Names repeat: a kind with several places of that name is null and matches lists them, so pass the district when it is known.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Name to look up, e.g. "Savar", "Dhanmondi", "DNCC" or "Kaliganj, Gazipur".' },
        district: { type: 'string', description: 'Optional district id or name (English or Bangla) to look in.' },
      },
      required: ['query'],
      additionalProperties: false,
    },
    handler: ({ query, district }) => {
      const one = {
        upazila: findUpazila(query, { district }),
        thana: findThana(query, { district }),
        cityCorporation: findCityCorporation(query, { district }),
        metro: findMetro(query, { district }),
        municipality: findMunicipality(query, { district }),
        union: findUnion(query, { district }),
      };
      const hits = [
        ...searchAreas(query, { district, limit: 10 }),
        ...searchCities(query, { district, limit: 10 }),
        ...searchUnions(query, { district, limit: 10 }).map((item) => ({ type: 'union', item })),
      ];
      return {
        query,
        found: Object.values(one).some(Boolean),
        ...one,
        matches: hits.map(({ type, item }) => ({
          type,
          id: item.id,
          name: item.name,
          bn: item.bn,
          districtId: item.districtId,
          ...(type === 'union' ? { upazilaId: item.upazilaId } : {}),
        })),
      };
    },
  },
  {
    name: 'geo_list_areas',
    description:
      'List the upazilas, thanas, city corporations and municipalities of one Bangladeshi district with English and Bangla names. With an upazila it also lists the unions of that upazila.',
    inputSchema: {
      type: 'object',
      properties: {
        district: { type: 'string', description: 'District id or name (English or Bangla), e.g. "Cumilla".' },
        upazila: { type: 'string', description: 'Optional upazila of that district, to list its unions, e.g. "Laksam".' },
      },
      required: ['district'],
      additionalProperties: false,
    },
    handler: ({ district, upazila }) => {
      const found = findDistrict(district);
      if (!found) throw new Error(`Unknown district: ${JSON.stringify(district)}`);
      const { id, name, bn, divisionId } = found;
      return {
        district: { id, name, bn, divisionId },
        upazilas: upazilas(id).map((u) => ({ id: u.id, name: u.name, bn: u.bn })),
        thanas: thanas(id).map((t) => ({ id: t.id, name: t.name, bn: t.bn, metro: t.metro })),
        cityCorporations: cityCorporations(id).map((c) => ({ id: c.id, name: c.name, bn: c.bn, short: c.short })),
        municipalities: municipalities(id).map((m) => ({ id: m.id, name: m.name, bn: m.bn })),
        ...(upazila ? { unions: unions({ upazila, district: id }).map((u) => ({ id: u.id, name: u.name, bn: u.bn })) } : {}),
      };
    },
  },
  {
    name: 'geo_postcode',
    description:
      'Look up a Bangladeshi postcode ("1207", "১২০৭", "Dhaka-1207"), or find the postcodes of a post office by its English or Bangla name.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'A postcode or a post office name, e.g. "1340" or "Savar".' },
        district: { type: 'string', description: 'Optional district id or name (English or Bangla) to look in.' },
      },
      required: ['query'],
      additionalProperties: false,
    },
    handler: ({ query, district }) => {
      const postcode = findPostcode(query);
      const matches = postcode ? [] : searchPostcodes(query, { district, limit: 20 });
      return { query, found: Boolean(postcode || matches.length), postcode, matches };
    },
  },
];

/** Run a tool by name; returns an MCP CallToolResult. */
export function callTool(name, args = {}) {
  const tool = tools.find((t) => t.name === name);
  if (!tool) {
    return { isError: true, content: [{ type: 'text', text: `Unknown tool: ${name}` }] };
  }
  try {
    const result = tool.handler(args || {});
    return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }], structuredContent: result };
  } catch (err) {
    return { isError: true, content: [{ type: 'text', text: `Error: ${err && err.message ? err.message : String(err)}` }] };
  }
}
