import crypto from 'node:crypto';
import type { SnapshotEnvelope } from '@/engine/types';

export interface StoredSnapshot<TData = unknown, TAnswer = unknown> {
  envelope: SnapshotEnvelope<TData>;
  answerKey: TAnswer;
  expiresAt: number;
}

const SNAPSHOT_TTL_MS = 30 * 60 * 1000; // 30 minutes per active quest/arena session

const globalForSnapshots = globalThis as unknown as {
  __cryptoverseSnapshots?: Map<string, StoredSnapshot>;
};

const snapshotStore = (globalForSnapshots.__cryptoverseSnapshots ??= new Map());

function pruneExpiredSnapshots() {
  const now = Date.now();
  if (snapshotStore.size < 200) return;
  for (const [id, item] of snapshotStore.entries()) {
    if (item.expiresAt < now) {
      snapshotStore.delete(id);
    }
  }
}

/**
 * Freezes a live CoinGecko payload into a versioned, SHA-256-hashed Snapshot.
 * Both the Quest Evaluator and the Solana/MagicBlock Arena bind to this exact snapshot
 * so grading always matches what the player inspected.
 */
export function createSnapshot<TData, TAnswer>(
  endpoints: string[],
  data: TData,
  answerKey: TAnswer
): SnapshotEnvelope<TData> {
  pruneExpiredSnapshots();

  const fetchedAt = new Date().toISOString();
  const snapshotId = crypto.randomBytes(8).toString('hex');
  const serialized = JSON.stringify({ endpoints, fetchedAt, data });
  const snapshotHash = crypto.createHash('sha256').update(serialized).digest('hex');

  const envelope: SnapshotEnvelope<TData> = {
    snapshotId,
    snapshotHash,
    fetchedAt,
    endpoints,
    provider: 'CoinGecko API',
    data,
  };

  snapshotStore.set(snapshotId, {
    envelope,
    answerKey,
    expiresAt: Date.now() + SNAPSHOT_TTL_MS,
  });

  return envelope;
}

export function getStoredSnapshot<TData = unknown, TAnswer = unknown>(
  snapshotId: string
): StoredSnapshot<TData, TAnswer> | null {
  const entry = snapshotStore.get(snapshotId);
  if (!entry) return null;
  if (entry.expiresAt < Date.now()) {
    snapshotStore.delete(snapshotId);
    return null;
  }
  return entry as StoredSnapshot<TData, TAnswer>;
}
