import { NextResponse } from 'next/server';
import { Connection, LAMPORTS_PER_SOL, PublicKey } from '@solana/web3.js';
import { z } from 'zod';

const AirdropSchema = z.object({
  address: z.string().min(32).max(44),
});

export async function POST(req: Request) {
  try {
    const json = await req.json();
    const parsed = AirdropSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid Solana wallet address' }, { status: 400 });
    }

    const rpcUrl = process.env.NEXT_PUBLIC_SOLANA_RPC_URL || 'https://api.devnet.solana.com';
    const connection = new Connection(rpcUrl, 'confirmed');
    const pubkey = new PublicKey(parsed.data.address);
    const sig = await connection.requestAirdrop(pubkey, 0.5 * LAMPORTS_PER_SOL);

    return NextResponse.json({
      signature: sig,
      amountSol: 0.5,
      explorerUrl: `https://explorer.solana.com/tx/${sig}?cluster=devnet`,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? `Devnet faucet rate-limited (${err.message}). You can also grab free Devnet SOL at https://faucet.solana.com`
            : 'Devnet airdrop unavailable right now — visit https://faucet.solana.com',
      },
      { status: 429 }
    );
  }
}
