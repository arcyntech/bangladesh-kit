#!/usr/bin/env node
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createServer } from '../src/server.mjs';

const server = createServer();
await server.connect(new StdioServerTransport());
// stdout is the protocol channel — log only to stderr.
console.error('bangladesh-mcp running on stdio');
