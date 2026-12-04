import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  attachArenaTxMetadata,
  getArenaRoom,
  joinArenaRoom,
  submitArenaRoomAnswer,
} from '@/server/arena/room.service';

export const dynamic = 'force-dynamic';

const ActionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('join'),
    playerTwo: z.string().min(2).max(64),
  }),
  z.object({
    action: z.literal('answer'),
    playerRole: z.enum(['p1', 'p2']),
    roundIndex: z.number().int().min(0).max(4),
    selectedOptionId: z.string().min(1),
    responseMs: z.number().min(0).max(60_000),
  }),
  z.object({
    action: z.literal('tx_meta'),
    delegationTx: z.string().optional(),
    commitTx: z.string().optional(),
  }),
]);

export async function GET(
  _req: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const room = getArenaRoom(code);
  if (!room) {
    return NextResponse.json({ error: 'Arena room not found' }, { status: 404 });
  }
  return NextResponse.json(room);
}

export async function POST(
  req: Request,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const json = await req.json();
    const parsed = ActionSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid arena action' }, { status: 400 });
    }

    const body = parsed.data;
    if (body.action === 'join') {
      const room = joinArenaRoom(code, body.playerTwo);
      return NextResponse.json(room);
    }
    if (body.action === 'answer') {
      const res = submitArenaRoomAnswer(
        code,
        body.playerRole,
        body.roundIndex,
        body.selectedOptionId,
        body.responseMs
      );
      return NextResponse.json(res);
    }
    const updated = attachArenaTxMetadata(code, {
      delegationTx: body.delegationTx,
      commitTx: body.commitTx,
    });
    if (!updated) {
      return NextResponse.json({ error: 'Arena room not found' }, { status: 404 });
    }
    return NextResponse.json(updated);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Arena action failed' },
      { status: 400 }
    );
  }
}

