import { NextResponse } from 'next/server';
import { z } from 'zod';
import { evaluateQuestSubmission } from '@/server/evaluation/quest-engine.service';

const EvaluateBodySchema = z.object({
  snapshotId: z.string().min(4),
  submission: z.unknown(),
});

export async function POST(req: Request) {
  try {
    const json = await req.json();
    const parsed = EvaluateBodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid submission payload' }, { status: 400 });
    }

    const result = evaluateQuestSubmission(parsed.data.snapshotId, parsed.data.submission);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Quest evaluation failed' },
      { status: 400 }
    );
  }
}
