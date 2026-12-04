import {
  Connection,
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionInstruction,
} from '@solana/web3.js';
import {
  CRYPTOVERSE_PROGRAM_ID,
  DELEGATION_PROGRAM_ID,
  MAGICBLOCK_ER_RPC_URL,
  MAGICBLOCK_ER_VALIDATOR,
  MAGIC_CONTEXT_ID,
  MAGIC_PROGRAM_ID,
  SOLANA_RPC_URL,
} from './config';

const PLAYER_SEED = new TextEncoder().encode('player');
const MATCH_SEED = new TextEncoder().encode('match');
const BUFFER_SEED = new TextEncoder().encode('buffer');
const DELEGATION_SEED = new TextEncoder().encode('delegation');
const DELEGATION_METADATA_SEED = new TextEncoder().encode('delegation-metadata');

export interface OnChainPlayerProfile {
  authority: string;
  completedWorldsMask: number;
  equippedGearMask: number;
  arenaWins: number;
  arenaGames: number;
  bestArenaScore: number;
  onchainXp: number;
}

export function createDevnetConnection(): Connection {
  return new Connection(SOLANA_RPC_URL, 'confirmed');
}

export function createMagicBlockErConnection(): Connection {
  return new Connection(MAGICBLOCK_ER_RPC_URL, 'confirmed');
}

export function derivePlayerProfilePda(authority: PublicKey): PublicKey {
  const [pda] = PublicKey.findProgramAddressSync(
    [PLAYER_SEED, authority.toBuffer()],
    CRYPTOVERSE_PROGRAM_ID
  );
  return pda;
}

export function hexToFixedBytes(hex: string, len: number): Uint8Array {
  const clean = hex.replace(/^0x/, '');
  const out = new Uint8Array(len);
  for (let i = 0; i < len && i * 2 + 1 < clean.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function deriveArenaMatchPda(matchIdHex: string): PublicKey {
  const matchIdBytes = hexToFixedBytes(matchIdHex, 8);
  const [pda] = PublicKey.findProgramAddressSync(
    [MATCH_SEED, matchIdBytes],
    CRYPTOVERSE_PROGRAM_ID
  );
  return pda;
}

async function anchorDiscriminator(ixName: string): Promise<Uint8Array> {
  const preimage = new TextEncoder().encode(`global:${ixName}`);
  const digest = await crypto.subtle.digest('SHA-256', preimage);
  return new Uint8Array(digest).slice(0, 8);
}

function concatBytes(...parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((sum, p) => sum + p.length, 0);
  const res = new Uint8Array(total);
  let offset = 0;
  for (const p of parts) {
    res.set(p, offset);
    offset += p.length;
  }
  return res;
}

/**
 * Reads and deserializes a PlayerProfile PDA from Solana Devnet L1.
 */
export async function fetchPlayerProfile(
  authority: PublicKey
): Promise<OnChainPlayerProfile | null> {
  const conn = createDevnetConnection();
  const pda = derivePlayerProfilePda(authority);
  const info = await conn.getAccountInfo(pda);
  if (!info || info.data.length < 8 + 32 + 2 + 2 + 4 + 4 + 4 + 8) {
    return null;
  }

  const view = new DataView(info.data.buffer, info.data.byteOffset, info.data.byteLength);
  let offset = 8; // skip 8-byte Anchor discriminator
  const authPubkey = new PublicKey(info.data.subarray(offset, offset + 32));
  offset += 32;
  const completedWorldsMask = view.getUint16(offset, true);
  offset += 2;
  const equippedGearMask = view.getUint16(offset, true);
  offset += 2;
  const arenaWins = view.getUint32(offset, true);
  offset += 4;
  const arenaGames = view.getUint32(offset, true);
  offset += 4;
  const bestArenaScore = view.getUint32(offset, true);
  offset += 4;
  const onchainXp = Number(view.getBigUint64(offset, true));

  return {
    authority: authPubkey.toBase58(),
    completedWorldsMask,
    equippedGearMask,
    arenaWins,
    arenaGames,
    bestArenaScore,
    onchainXp,
  };
}

export async function buildInitializePlayerIx(authority: PublicKey): Promise<TransactionInstruction> {
  const disc = await anchorDiscriminator('initialize_player');
  const playerProfile = derivePlayerProfilePda(authority);
  return new TransactionInstruction({
    programId: CRYPTOVERSE_PROGRAM_ID,
    keys: [
      { pubkey: authority, isSigner: true, isWritable: true },
      { pubkey: playerProfile, isSigner: false, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data: Buffer.from(disc),
  });
}

export async function buildRecordWorldClearIx(
  authority: PublicKey,
  worldId: number
): Promise<TransactionInstruction> {
  const disc = await anchorDiscriminator('record_world_clear');
  const playerProfile = derivePlayerProfilePda(authority);
  return new TransactionInstruction({
    programId: CRYPTOVERSE_PROGRAM_ID,
    keys: [
      { pubkey: authority, isSigner: true, isWritable: true },
      { pubkey: playerProfile, isSigner: false, isWritable: true },
    ],
    data: Buffer.from(concatBytes(disc, new Uint8Array([worldId]))),
  });
}

export async function buildCreateArenaMatchIx(params: {
  playerOne: PublicKey;
  matchIdHex: string;
  mode: 'SoloBlitz' | 'PvpDuel';
  snapshotHashHex: string;
  sessionKey: PublicKey;
}): Promise<TransactionInstruction> {
  const disc = await anchorDiscriminator('create_arena_match');
  const matchIdBytes = hexToFixedBytes(params.matchIdHex, 8);
  const modeByte = new Uint8Array([params.mode === 'SoloBlitz' ? 0 : 1]);
  const snapBytes = hexToFixedBytes(params.snapshotHashHex, 32);
  const arenaMatch = deriveArenaMatchPda(params.matchIdHex);

  return new TransactionInstruction({
    programId: CRYPTOVERSE_PROGRAM_ID,
    keys: [
      { pubkey: params.playerOne, isSigner: true, isWritable: true },
      { pubkey: arenaMatch, isSigner: false, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data: Buffer.from(
      concatBytes(disc, matchIdBytes, modeByte, snapBytes, params.sessionKey.toBytes())
    ),
  });
}

export async function buildDelegateArenaMatchIx(params: {
  payer: PublicKey;
  matchIdHex: string;
}): Promise<TransactionInstruction> {
  const disc = await anchorDiscriminator('delegate_arena_match');
  const matchIdBytes = hexToFixedBytes(params.matchIdHex, 8);
  const arenaMatch = deriveArenaMatchPda(params.matchIdHex);

  const [bufferPda] = PublicKey.findProgramAddressSync(
    [BUFFER_SEED, arenaMatch.toBuffer()],
    CRYPTOVERSE_PROGRAM_ID
  );
  const [delegationRecord] = PublicKey.findProgramAddressSync(
    [DELEGATION_SEED, arenaMatch.toBuffer()],
    DELEGATION_PROGRAM_ID
  );
  const [delegationMetadata] = PublicKey.findProgramAddressSync(
    [DELEGATION_METADATA_SEED, arenaMatch.toBuffer()],
    DELEGATION_PROGRAM_ID
  );

  return new TransactionInstruction({
    programId: CRYPTOVERSE_PROGRAM_ID,
    keys: [
      { pubkey: params.payer, isSigner: true, isWritable: true },
      { pubkey: bufferPda, isSigner: false, isWritable: true },
      { pubkey: delegationRecord, isSigner: false, isWritable: true },
      { pubkey: delegationMetadata, isSigner: false, isWritable: true },
      { pubkey: arenaMatch, isSigner: false, isWritable: true },
      { pubkey: CRYPTOVERSE_PROGRAM_ID, isSigner: false, isWritable: false },
      { pubkey: DELEGATION_PROGRAM_ID, isSigner: false, isWritable: false },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
      { pubkey: MAGICBLOCK_ER_VALIDATOR, isSigner: false, isWritable: false },
    ],
    data: Buffer.from(concatBytes(disc, matchIdBytes)),
  });
}

/**
 * Executes a rapid-fire Arena round answer directly on MagicBlock Ephemeral Rollups
 * signed by the browser-ephemeral Session Keypair (~10-50ms, zero gas, zero wallet popups).
 */
export async function submitArenaAnswerOnEr(params: {
  sessionKeypair: Keypair;
  matchIdHex: string;
  roundIndex: number;
  isCorrect: boolean;
  responseMs: number;
}): Promise<{ signature: string; latencyMs: number }> {
  const erConn = createMagicBlockErConnection();
  const disc = await anchorDiscriminator('submit_arena_answer');
  const arenaMatch = deriveArenaMatchPda(params.matchIdHex);

  const payload = new Uint8Array(4);
  payload[0] = params.roundIndex;
  payload[1] = params.isCorrect ? 1 : 0;
  const clampedMs = Math.min(65_535, Math.max(0, Math.round(params.responseMs)));
  payload[2] = clampedMs & 0xff;
  payload[3] = (clampedMs >> 8) & 0xff;

  const ix = new TransactionInstruction({
    programId: CRYPTOVERSE_PROGRAM_ID,
    keys: [
      { pubkey: params.sessionKeypair.publicKey, isSigner: true, isWritable: false },
      { pubkey: arenaMatch, isSigner: false, isWritable: true },
    ],
    data: Buffer.from(concatBytes(disc, payload)),
  });

  const t0 = performance.now();
  const { blockhash } = await erConn.getLatestBlockhash('confirmed');
  const tx = new Transaction({
    feePayer: params.sessionKeypair.publicKey,
    recentBlockhash: blockhash,
  }).add(ix);
  tx.sign(params.sessionKeypair);

  const signature = await erConn.sendRawTransaction(tx.serialize(), {
    skipPreflight: true,
    maxRetries: 2,
  });
  await erConn.confirmTransaction(signature, 'confirmed');
  const latencyMs = Math.round(performance.now() - t0);

  return { signature, latencyMs };
}

/**
 * Finalizes & commits + undelegates the ArenaMatch PDA from MagicBlock ER back to Solana Devnet L1.
 */
export async function finalizeArenaMatchOnEr(params: {
  sessionKeypair: Keypair;
  matchIdHex: string;
}): Promise<string> {
  const erConn = createMagicBlockErConnection();
  const disc = await anchorDiscriminator('finalize_arena_match');
  const arenaMatch = deriveArenaMatchPda(params.matchIdHex);

  const ix = new TransactionInstruction({
    programId: CRYPTOVERSE_PROGRAM_ID,
    keys: [
      { pubkey: params.sessionKeypair.publicKey, isSigner: true, isWritable: true },
      { pubkey: arenaMatch, isSigner: false, isWritable: true },
      { pubkey: MAGIC_PROGRAM_ID, isSigner: false, isWritable: false },
      { pubkey: MAGIC_CONTEXT_ID, isSigner: false, isWritable: true },
    ],
    data: Buffer.from(disc),
  });

  const { blockhash } = await erConn.getLatestBlockhash('confirmed');
  const tx = new Transaction({
    feePayer: params.sessionKeypair.publicKey,
    recentBlockhash: blockhash,
  }).add(ix);
  tx.sign(params.sessionKeypair);

  const signature = await erConn.sendRawTransaction(tx.serialize(), {
    skipPreflight: true,
    maxRetries: 2,
  });
  await erConn.confirmTransaction(signature, 'confirmed');
  return signature;
}

export async function buildSettlePlayerArenaIx(params: {
  authority: PublicKey;
  matchIdHex: string;
}): Promise<TransactionInstruction> {
  const disc = await anchorDiscriminator('settle_player_arena');
  const playerProfile = derivePlayerProfilePda(params.authority);
  const arenaMatch = deriveArenaMatchPda(params.matchIdHex);

  return new TransactionInstruction({
    programId: CRYPTOVERSE_PROGRAM_ID,
    keys: [
      { pubkey: params.authority, isSigner: true, isWritable: true },
      { pubkey: playerProfile, isSigner: false, isWritable: true },
      { pubkey: arenaMatch, isSigner: false, isWritable: true },
    ],
    data: Buffer.from(disc),
  });
}
