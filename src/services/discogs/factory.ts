import { ApiDiscogsConnector } from './api.connector';
import { MockDiscogsConnector } from './mock.connector';
import type { DiscogsConnector, DiscogsConnectorMode } from './types';

export interface DiscogsFactoryOptions {
  token?: string;
  userAgent?: string;
  mode?: DiscogsConnectorMode | string;
}

export function resolveDiscogsMode(options: DiscogsFactoryOptions): DiscogsConnectorMode {
  if (options.mode === 'mock') {
    return 'mock';
  }

  if (options.mode === 'api' || Boolean(options.token)) {
    return options.token ? 'api' : 'mock';
  }

  return 'mock';
}

export function createDiscogsConnector(options: DiscogsFactoryOptions = {}): DiscogsConnector {
  const mode = resolveDiscogsMode(options);

  if (mode === 'api') {
    if (!options.token) {
      throw new Error('DISCOGS_TOKEN is required to use the real Discogs API');
    }

    return new ApiDiscogsConnector({
      token: options.token,
      userAgent: options.userAgent || 'VinylBackoffice/1.0 +https://localhost',
    });
  }

  return new MockDiscogsConnector();
}

export function createDiscogsConnectorFromEnv(
  env: NodeJS.ProcessEnv = process.env
): DiscogsConnector {
  return createDiscogsConnector({
    token: env.DISCOGS_TOKEN,
    userAgent: env.DISCOGS_USER_AGENT,
    mode: env.DISCOGS_MODE,
  });
}
