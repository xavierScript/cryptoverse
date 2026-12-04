import { NextResponse } from 'next/server';
import { CoinGeckoConfigError } from '@/server/coingecko/client';
import { generateQuestSnapshot } from '@/server/evaluation/quest-engine.service';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: Request,
  context: { params: Promise<{ questId: string }> }
) {
  try {
    const { questId } = await context.params;
    const snapshot = await generateQuestSnapshot(questId);
    return NextResponse.json(snapshot);
  } catch (err) {
    const status = err instanceof CoinGeckoConfigError ? 503 : 400;
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to generate live CoinGecko quest snapshot' },
      { status }
    );
  }
}
