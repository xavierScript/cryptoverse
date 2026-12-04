import { NextResponse } from 'next/server';
import { CoinGeckoConfigError } from '@/server/coingecko/client';
import { getContrastingSolanaPools } from '@/server/coingecko/onchain.service';
import { FEATURED_SOLANA_MINTS } from '@/server/coingecko/security.service';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const data = await getContrastingSolanaPools();
    return NextResponse.json({
      featuredMints: FEATURED_SOLANA_MINTS,
      trendingPools: data.trendingPools,
      fetchedAt: data.fetchedAt,
      endpoints: data.endpoints,
    });
  } catch (err) {
    const status = err instanceof CoinGeckoConfigError ? 503 : 500;
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load trending Solana pools' },
      { status }
    );
  }
}
