import { createRequire } from 'node:module';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { tools, callTool } from './tools.mjs';

const { version } = createRequire(import.meta.url)('../package.json');

/** Create a configured (not yet connected) MCP server. */
export function createServer() {
  const server = new Server({ name: 'bangladesh-mcp', version }, { capabilities: { tools: {} } });

  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: tools.map(({ name, description, inputSchema }) => ({ name, description, inputSchema })),
  }));

  server.setRequestHandler(CallToolRequestSchema, async (request) =>
    callTool(request.params.name, request.params.arguments),
  );

  return server;
}

export { tools, callTool };
