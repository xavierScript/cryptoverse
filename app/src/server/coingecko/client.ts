import Coingecko from '@coingecko/coingecko-typescript';

let cachedClient: Coingecko | null = null;

export class CoinGeckoConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CoinGeckoConfigError';
  }
}

/**
 * Server-only CoinGecko SDK singleton.
 * Uses COINGECKO_PRO_API_KEY (Analyst / Pro plan) by default, with optional demo fallback.
 */
export function getCoinGeckoClient(): Coingecko {
  if (cachedClient) {
    return cachedClient;
  }

  const proKey = process.env.COINGECKO_PRO_API_KEY?.trim();
  const demoKey = process.env.COINGECKO_DEMO_API_KEY?.trim();
  const tier = (process.env.COINGECKO_API_TIER || 'pro').toLowerCase();

  if (tier === 'demo' && demoKey) {
    cachedClient = new Coingecko({
      demoAPIKey: demoKey,
      environment: 'demo',
    });
    return cachedClient;
  }

  if (!proKey || proKey === 'your_coingecko_analyst_api_key_here') {
    throw new CoinGeckoConfigError(
      'COINGECKO_PRO_API_KEY is not configured. Copy app/.env.example to app/.env.local and set your CoinGecko Analyst API key.'
    );
  }

  cachedClient = new Coingecko({
    proAPIKey: proKey,
    environment: 'pro',
  });

  return cachedClient;
}
