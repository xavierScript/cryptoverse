import { NextResponse } from 'next/server';
import { CoinGeckoConfigError } from '@/server/coingecko/client';
import { scoutSolanaToken } from '@/server/coingecko/security.service';

export const dynamic = 'force-dynamic';

const BASE58_MINT_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export async function GET(
  _req: Request,
  context: { params: Promise<{ mint: string }> }
) {
  try {
    const { mint } = await context.params;
    const cleanMint = decodeURIComponent(mint).trim();

    if (!BASE58_MINT_RE.test(cleanMint)) {
      return NextResponse.json(
        { error: 'Please enter a valid Solana token mint address (32–44 Base58 characters).' },
        { status: 400 }
      );
    }

    const report = await scoutSolanaToken(cleanMint);
    return NextResponse.json(report);
  } catch (err) {
    const status = err instanceof CoinGeckoConfigError ? 503 : 500;
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Unable to fetch token audit from CoinGecko API for this Solana address.',
      },
      { status }
    );
  }
}
