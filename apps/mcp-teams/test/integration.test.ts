import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { describe, expect, it, vi } from 'vitest';
import { BackendClient } from '../src/client.js';
import { createServer } from '../src/index.js';
import { TOOL_NAMES } from '../src/tools.js';

/**
 * In-process integration test using the SDK's linked in-memory transports:
 * a real MCP Client lists the server's tools and calls one, with the backend
 * fetch mocked. Verifies the 9 tools register and a call round-trips.
 */
describe('MCP server (in-memory transport)', () => {
  async function connect(fetchImpl: typeof fetch) {
    const backend = new BackendClient(
      { apiUrl: 'http://backend', serviceToken: 't' },
      fetchImpl,
    );
    const server = createServer(backend);
    const [clientTransport, serverTransport] =
      InMemoryTransport.createLinkedPair();
    const client = new Client({ name: 'test-client', version: '0.0.0' });
    await Promise.all([
      server.connect(serverTransport),
      client.connect(clientTransport),
    ]);
    return client;
  }

  it('lists all 9 tools', async () => {
    const client = await connect(vi.fn() as unknown as typeof fetch);
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name).sort()).toEqual([...TOOL_NAMES].sort());
    await client.close();
  });

  it('calls get_approval_status end-to-end through the mocked backend', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          data: {
            requestKey: 'AR-001',
            status: 'Approved',
            decidedBy: 'u1',
            decidedAt: null,
            comment: null,
          },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    );
    const client = await connect(fetchImpl as unknown as typeof fetch);

    const result = await client.callTool({
      name: 'get_approval_status',
      arguments: { approvalRequestKey: 'AR-001' },
    });

    const content = result.content as { type: string; text: string }[];
    expect(JSON.parse(content[0].text)).toMatchObject({
      requestKey: 'AR-001',
      status: 'Approved',
    });
    expect(fetchImpl).toHaveBeenCalledWith(
      'http://backend/api/v1/teams/approvals/AR-001',
      expect.objectContaining({ method: 'GET' }),
    );
    await client.close();
  });
});
