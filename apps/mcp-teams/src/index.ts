import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { BackendClient } from './client.js';
import { loadConfig } from './config.js';
import { tools } from './tools.js';

/**
 * Builds the Teams MCP server and registers the 10 controlled tools.
 *
 * The backend is the source of truth: this server holds only a scoped service
 * token and forwards validated calls. It is constructed without touching the
 * network or requiring the token — the token is read lazily by BackendClient
 * when a tool actually runs.
 */
export function createServer(
  client: BackendClient = new BackendClient(loadConfig()),
): McpServer {
  const server = new McpServer(
    { name: 'pod-mcp-teams', version: '0.1.0' },
    { capabilities: { tools: {} } },
  );

  for (const tool of tools) {
    server.registerTool(
      tool.name,
      { description: tool.description, inputSchema: tool.inputSchema },
      // McpServer passes validated args (plus an extra arg we ignore); the
      // handler re-validates defensively and returns an MCP CallToolResult.
      // ToolResult is structurally a CallToolResult (text content + isError);
      // the cast only bridges the SDK's open index signature.
      async (args: unknown): Promise<CallToolResult> =>
        (await tool.handler(args, client)) as CallToolResult,
    );
  }

  return server;
}

/** stdio entrypoint. */
async function main(): Promise<void> {
  const server = createServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
  // stderr is safe for logs; stdout is the MCP transport.
  process.stderr.write('pod-mcp-teams: connected over stdio\n');
}

// Run only when executed directly (not when imported by tests).
const invokedPath = process.argv[1] ?? '';
if (invokedPath.endsWith('index.js') || invokedPath.endsWith('index.ts')) {
  main().catch((err: unknown) => {
    const reason = err instanceof Error ? err.message : String(err);
    process.stderr.write(`pod-mcp-teams: fatal: ${reason}\n`);
    process.exitCode = 1;
  });
}
