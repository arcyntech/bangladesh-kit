import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { createServer, tools, callTool } from '../src/server.mjs';

const json = (result) => JSON.parse(result.content[0].text);

describe('tool handlers', () => {
  test('exposes the eight tools with object input schemas', () => {
    assert.deepEqual(
      tools.map((t) => t.name),
      ['taka_format', 'taka_in_words', 'phone_validate', 'geo_lookup', 'geo_list_districts', 'geo_lookup_area', 'geo_list_areas', 'geo_postcode'],
    );
    for (const t of tools) {
      assert.equal(t.inputSchema.type, 'object');
      assert.ok(t.description.length > 20);
    }
  });

  test('taka_format', () => {
    const r = json(callTool('taka_format', { amount: 1234567.5 }));
    assert.equal(r.formatted, '৳12,34,567.50');
    assert.equal(r.compact, '12.35 Lakh');
    const bn = json(callTool('taka_format', { amount: '৳১২,৩৪৫', bangla: true, decimals: 0 }));
    assert.equal(bn.amount, 12345);
    assert.equal(bn.formatted, '৳১২,৩৪৫');
  });

  test('taka_in_words', () => {
    assert.equal(
      json(callTool('taka_in_words', { amount: 1234567.5 })).words,
      'Twelve Lakh Thirty-Four Thousand Five Hundred Sixty-Seven Taka and Fifty Paisa',
    );
    assert.equal(
      json(callTool('taka_in_words', { amount: 1234567.5, lang: 'bn' })).words,
      'বারো লক্ষ চৌত্রিশ হাজার পাঁচশত সাতষট্টি টাকা পঞ্চাশ পয়সা'.normalize('NFC'),
    );
  });

  test('phone_validate', () => {
    const ok = json(callTool('phone_validate', { phone: '+880 1712-345678' }));
    assert.deepEqual(
      { normalized: ok.normalized, valid: ok.valid, operator: ok.operator, e164: ok.e164, pretty: ok.pretty },
      { normalized: '01712345678', valid: true, operator: 'Grameenphone', e164: '+8801712345678', pretty: '01712-345678' },
    );
    const bad = json(callTool('phone_validate', { phone: '12345' }));
    assert.equal(bad.valid, false);
    assert.equal(bad.operator, null);
  });

  test('geo_lookup', () => {
    const r = json(callTool('geo_lookup', { query: 'Comilla' }));
    assert.equal(r.found, true);
    assert.equal(r.district.name, 'Cumilla');
    assert.equal(r.district.division.name, 'Chattogram');
    const div = json(callTool('geo_lookup', { query: 'ময়মনসিংহ' }));
    assert.deepEqual(div.division.districts.sort(), ['Jamalpur', 'Mymensingh', 'Netrokona', 'Sherpur']);
    assert.equal(json(callTool('geo_lookup', { query: 'Atlantis' })).found, false);
  });

  test('geo_lookup_area', () => {
    const r = json(callTool('geo_lookup_area', { query: 'Shavar' }));
    assert.equal(r.upazila.id, 'dhaka-savar');
    const many = json(callTool('geo_lookup_area', { query: 'Kaliganj' }));
    assert.equal(many.upazila, null);
    assert.equal(many.matches.filter((m) => m.type === 'upazila').length, 4);
    assert.equal(many.matches.filter((m) => m.type === 'municipality').length, 2);
    assert.equal(json(callTool('geo_lookup_area', { query: 'Kaliganj', district: 'Gajipur' })).upazila.id, 'gazipur-kaliganj');
    assert.equal(callTool('geo_lookup_area', { query: 'Savar', district: 'nowhere' }).isError, true);
  });

  test('geo_lookup_area knows cities and unions', () => {
    const one = (query) => json(callTool('geo_lookup_area', { query }));
    assert.equal(one('DNCC').cityCorporation.id, 'dhaka-north');
    assert.equal(one('DMP').metro.short, 'DMP');
    assert.equal(one('Savar Pourashava').municipality.id, 'dhaka-savar');
    assert.equal(one('Ashulia, Savar').union.upazilaId, 'dhaka-savar');
    assert.equal(one('Atlantis').found, false);
  });

  test('geo_list_areas', () => {
    const r = json(callTool('geo_list_areas', { district: 'Dhaka' }));
    assert.equal(r.upazilas.length, 5);
    assert.equal(r.thanas.filter((t) => t.metro === 'DMP').length, 50);
    assert.equal(r.cityCorporations.length, 2);
    assert.equal(r.municipalities.length, 3);
    assert.equal(r.unions, undefined);
    assert.equal(json(callTool('geo_list_areas', { district: 'Dhaka', upazila: 'Savar' })).unions.length, 12);
    assert.equal(callTool('geo_list_areas', { district: 'nowhere' }).isError, true);
  });

  test('geo_postcode', () => {
    assert.equal(json(callTool('geo_postcode', { query: 'Dhaka-১৩৪০' })).postcode.office, 'Savar');
    assert.equal(json(callTool('geo_postcode', { query: 'Savar' })).matches[0].code, '1340');
    assert.equal(json(callTool('geo_postcode', { query: '9999' })).found, false);
  });

  test('geo_list_districts', () => {
    const all = json(callTool('geo_list_districts', {}));
    assert.equal(all.count, 64);
    assert.equal(all.divisions.length, 8);
    const syl = json(callTool('geo_list_districts', { division: 'sylhet' }));
    assert.equal(syl.count, 4);
    assert.equal(syl.division.id, 'sylhet');
  });

  test('errors are reported as isError results, not thrown', () => {
    assert.equal(callTool('taka_format', { amount: 'abc' }).isError, true);
    assert.equal(callTool('geo_list_districts', { division: 'nowhere' }).isError, true);
    assert.equal(callTool('no_such_tool', {}).isError, true);
  });
});

describe('MCP protocol (in-memory)', () => {
  let client;
  let server;

  before(async () => {
    server = createServer();
    client = new Client({ name: 'test-client', version: '0.0.0' });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
  });

  after(async () => {
    await client.close();
    await server.close();
  });

  test('lists tools', async () => {
    const { tools: listed } = await client.listTools();
    assert.equal(listed.length, 8);
    assert.ok(listed.every((t) => t.inputSchema && t.inputSchema.type === 'object'));
  });

  test('calls a tool', async () => {
    const res = await client.callTool({ name: 'phone_validate', arguments: { phone: '01812345678' } });
    assert.equal(json(res).operator, 'Robi');
  });
});

describe('stdio binary', () => {
  test('answers initialize over stdio', async () => {
    const bin = fileURLToPath(new URL('../bin/bangladesh-mcp.mjs', import.meta.url));
    const child = spawn(process.execPath, [bin], { stdio: ['pipe', 'pipe', 'pipe'] });
    const reply = new Promise((resolve, reject) => {
      let buf = '';
      child.stdout.on('data', (chunk) => {
        buf += chunk;
        const line = buf.split('\n').find((l) => l.trim());
        if (line && buf.includes('\n')) resolve(JSON.parse(line));
      });
      child.on('error', reject);
      setTimeout(() => reject(new Error('timeout waiting for initialize response')), 10000).unref();
    });
    child.stdin.write(
      `${JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't', version: '0' } },
      })}\n`,
    );
    try {
      const msg = await reply;
      assert.equal(msg.id, 1);
      assert.equal(msg.result.serverInfo.name, 'bangladesh-mcp');
      assert.ok(msg.result.capabilities.tools);
    } finally {
      child.kill();
    }
  });
});
