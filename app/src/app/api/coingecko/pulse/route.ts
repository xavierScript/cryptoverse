import { NextResponse } from 'next/server';
import { CoinGeckoConfigError } from '@/server/coingecko/client';
import { getGlobalPulse } from '@/server/coingecko/market.service';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const pulse = await getGlobalPulse();
    return NextResponse.json(pulse);
  } catch (err) {
    const status = err instanceof CoinGeckoConfigError ? 503 : 500;
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to fetch CoinGecko global pulse' },
      { status }
    );
  }
}
