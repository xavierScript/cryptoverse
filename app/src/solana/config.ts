import { PublicKey } from '@solana/web3.js';

export const SOLANA_RPC_URL =
  process.env.NEXT_PUBLIC_SOLANA_RPC_URL || 'https://api.devnet.solana.com';

export const SOLANA_WS_URL =
  process.env.NEXT_PUBLIC_SOLANA_WS_URL || 'wss://api.devnet.solana.com';

export const MAGICBLOCK_ER_RPC_URL =
  process.env.NEXT_PUBLIC_MAGICBLOCK_ER_RPC_URL || 'https://devnet-us.magicblock.app';

export const MAGICBLOCK_ER_WS_URL =
  process.env.NEXT_PUBLIC_MAGICBLOCK_ER_WS_URL || 'wss://devnet-us.magicblock.app';

export const MAGICBLOCK_ER_VALIDATOR = new PublicKey(
  process.env.NEXT_PUBLIC_MAGICBLOCK_ER_VALIDATOR ||
    'MUS3hc9TCw4cGC12vHNoYcCGzJG1txjgQLZWVoeNHNd'
);

export const CRYPTOVERSE_PROGRAM_ID = new PublicKey(
  process.env.NEXT_PUBLIC_CRYPTOVERSE_PROGRAM_ID ||
    'ArWct4kyAHkPgt9G97QLEQg9wj6YJ1p4ByvVDonkq7hp'
);

export const DELEGATION_PROGRAM_ID = new PublicKey(
  'DELeGGvXpWV2fqJUhqcF5ZSYMS4JTLjteaAMARRSaeSh'
);

export const MAGIC_PROGRAM_ID = new PublicKey(
  'Magic11111111111111111111111111111111111111'
);

export const MAGIC_CONTEXT_ID = new PublicKey(
  'MagicContext1111111111111111111111111111111'
);

export function explorerTxUrl(signature: string, cluster: 'devnet' | 'er' = 'devnet'): string {
  if (cluster === 'er') {
    return `https://explorer.solana.com/tx/${signature}?cluster=custom&customUrl=${encodeURIComponent(MAGICBLOCK_ER_RPC_URL)}`;
  }
  return `https://explorer.solana.com/tx/${signature}?cluster=devnet`;
}

export function explorerAddressUrl(address: string): string {
  return `https://explorer.solana.com/address/${address}?cluster=devnet`;
}
