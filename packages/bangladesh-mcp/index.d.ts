import type { Server } from '@modelcontextprotocol/sdk/server/index.js';

export interface ToolDefinition {
  name: 'taka_format' | 'taka_in_words' | 'phone_validate' | 'geo_lookup' | 'geo_list_districts';
  description: string;
  inputSchema: Record<string, unknown>;
  handler: (args: Record<string, unknown>) => Record<string, unknown>;
}

export interface CallToolResult {
  content: Array<{ type: 'text'; text: string }>;
  structuredContent?: Record<string, unknown>;
  isError?: boolean;
}

/** The tools this server exposes, with pure handlers usable without MCP. */
export declare const tools: ToolDefinition[];
/** Run a tool by name and get an MCP CallToolResult. */
export declare function callTool(name: string, args?: Record<string, unknown>): CallToolResult;
/** A configured MCP server; connect it to any transport. */
export declare function createServer(): Server;
