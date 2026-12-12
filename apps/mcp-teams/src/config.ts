/**
 * Runtime configuration for the Teams MCP server.
 *
 * Read from the environment at use-time (not import-time) so the server can
 * start without a token set — the token is only required when a tool actually
 * calls the backend.
 */
export interface TeamsMcpConfig {
  /** Base URL of the NestJS Teams backend. */
  apiUrl: string;
  /** Shared service token sent as x-service-token. Empty until configured. */
  serviceToken: string;
}

const DEFAULT_API_URL = 'http://localhost:3000';

/** Builds config from the current environment. */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): TeamsMcpConfig {
  return {
    apiUrl: (env.TEAMS_API_URL ?? DEFAULT_API_URL).replace(/\/+$/, ''),
    serviceToken: env.TEAMS_SERVICE_TOKEN ?? '',
  };
}
