// Prints the MCP tools of the JavaScript package and what they answer, for the test of the Kotlin server.
import { callTool, tools } from '../packages/bangladesh-mcp/src/tools.mjs';

const CALLS = [
  ['taka_format', { amount: 1234567.5 }],
  ['taka_format', { amount: '৳১২,৩৪৫', bangla: true, decimals: 0 }],
  ['taka_format', { amount: -950, symbol: 'Tk ' }],
  ['taka_format', { amount: 5, symbol: false }],
  ['taka_format', { amount: 0.05, symbol: true, decimals: 3 }],
  ['taka_format', { amount: 123456789012345 }],
  ['taka_format', { amount: 5, decimals: -1 }],
  ['taka_format', { amount: 'abc' }],
  ['taka_format', { amount: true }],
  ['taka_format', {}],
  ['taka_in_words', { amount: 1234567.5 }],
  ['taka_in_words', { amount: '৳4,50,000', lang: 'bn', only: true }],
  ['taka_in_words', { amount: 5, lang: 'fr' }],
  ['phone_validate', { phone: '+880 1712-345678' }],
  ['phone_validate', { phone: '01212345678' }],
  ['phone_validate', { phone: 'abc01712345678x' }],
  ['geo_lookup', { query: 'Comilla' }],
  ['geo_lookup', { query: 'Shylet' }],
  ['geo_lookup', { query: 'ময়মনসিংহ' }],
  ['geo_lookup', { query: 'pur' }],
  ['geo_lookup', { query: 'Atlantis' }],
  ['geo_list_districts', {}],
  ['geo_list_districts', { division: 'চট্টগ্রাম' }],
  ['geo_list_districts', { division: 'nowhere' }],
  ['geo_lookup_area', { query: 'Shavar' }],
  ['geo_lookup_area', { query: 'Kaliganj' }],
  ['geo_lookup_area', { query: 'Kotwali', district: 'Sylhet' }],
  ['geo_lookup_area', { query: 'Savar', district: 'nowhere' }],
  ['geo_lookup_area', { query: 'DNCC' }],
  ['geo_lookup_area', { query: 'Dhaka City' }],
  ['geo_lookup_area', { query: 'Ashulia, Savar' }],
  ['geo_list_areas', { district: 'Dhaka' }],
  ['geo_list_areas', { district: 'Dhaka', upazila: 'Savar' }],
  ['geo_list_areas', { district: 'Dhaka', upazila: 'nowhere' }],
  ['geo_list_areas', { district: 'nowhere' }],
  ['geo_postcode', { query: 'Dhaka-১২০৭' }],
  ['geo_postcode', { query: 'Shavar' }],
  ['geo_postcode', { query: 'Savar', district: 'Dhaka' }],
  ['geo_postcode', { query: '9999' }],
  ['no_such_tool', {}],
];

process.stdout.write(
  JSON.stringify({
    tools: tools.map(({ name, description, inputSchema }) => ({ name, description, inputSchema })),
    calls: CALLS.map(([name, args]) => {
      const result = callTool(name, args);
      return { name, arguments: args, isError: Boolean(result.isError), text: result.content[0].text };
    }),
  }),
);
