import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createArenaRoom } from '@/server/arena/room.service';
import { CoinGeckoConfigError } from '@/server/coingecko/client';

const CreateRoomSchema = z.object({
  mode: z.enum(['SoloBlitz', 'PvpDuel']),
  playerOne: z.string().min(2).max(64).default('Explorer'),
});

export async function POST(req: Request) {
  try {
    const json = await req.json();
    const parsed = CreateRoomSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid room creation payload' }, { status: 400 });
    }

    const room = await createArenaRoom(parsed.data.mode, parsed.data.playerOne);
    return NextResponse.json(room);
  } catch (err) {
    const status = err instanceof CoinGeckoConfigError ? 503 : 500;
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to create CoinGecko Arena room' },
      { status }
    );
  }
}

