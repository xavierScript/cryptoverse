import type { QuestDefinition } from '@/engine/types';

export const QUESTS: QuestDefinition[] = [
  // ── WORLD 1 ───────────────────────────────────────────────────────────────
  {
    id: 'w1-q1',
    worldId: 1,
    order: 1,
    title: 'Pulse of the Market',
    chapter: 'Chapter 1 · Global Signals',
    isBoss: false,
    xpReward: 75,
    estimatedMinutes: 2,
    activityType: 'global_pulse_check',
    objective: 'Read live CoinGecko global market cap and Bitcoin dominance.',
    conceptBrief:
      'The entire crypto economy moves 24/7 across thousands of assets. Market Cap measures total value (Price × Circulating Supply), while Dominance shows what percentage one coin controls.',
    dialogue: {
      mood: 'excited',
      speaker: 'Cyber-Gecko',
      text: 'Welcome to The Genesis Outpost, Explorer! Before we touch a single wallet, let’s tap into CoinGecko’s live global radar and see how big the crypto universe really is today.',
    },
    coingeckoEndpoints: ['GET /global', 'GET /coins/categories'],
  },
  {
    id: 'w1-q2',
    worldId: 1,
    order: 2,
    title: 'Coin vs. Token Classifier',
    chapter: 'Chapter 2 · Digital Assets',
    isBoss: false,
    xpReward: 90,
    estimatedMinutes: 2,
    activityType: 'coin_vs_token_sort',
    objective: 'Classify 4 live assets into Native Coins, SPL Tokens, and Stablecoins.',
    conceptBrief:
      'A Native Coin (like SOL or BTC) powers its own blockchain and pays network fees. A Token (like JUP) is built on top of an existing blockchain. A Stablecoin (like USDC) tracks a real-world dollar.',
    dialogue: {
      mood: 'curious',
      speaker: 'Cyber-Gecko',
      text: 'Newcomers mix up coins, tokens, and stablecoins all the time! Inspect these 4 live CoinGecko assets and tag each one accurately.',
    },
    coingeckoEndpoints: ['GET /coins/markets'],
  },
  {
    id: 'w1-boss',
    worldId: 1,
    order: 3,
    title: 'Boss Trial: The Fiat Fog',
    chapter: 'Boss Encounter · Genesis Outpost',
    isBoss: true,
    xpReward: 150,
    estimatedMinutes: 2,
    activityType: 'market_rank_battle',
    objective: 'Compare live Market Cap vs. 24h Trading Volume to clear the Fiat Fog.',
    conceptBrief:
      'Market Cap tells you how big an asset is; 24h Trading Volume tells you how much money actually changed hands today. Dividing Volume by Market Cap shows real trading velocity.',
    dialogue: {
      mood: 'alert',
      speaker: 'Cyber-Gecko',
      text: 'The Fiat Fog is trying to blind our scanners! Compare the live Volume-to-Market-Cap ratios below and strike the right asset to earn your Genesis Compass!',
    },
    coingeckoEndpoints: ['GET /coins/markets'],
  },

  // ── WORLD 2 ───────────────────────────────────────────────────────────────
  {
    id: 'w2-q1',
    worldId: 2,
    order: 1,
    title: 'Meet Your Multi-Fiat Wallet',
    chapter: 'Chapter 1 · Addresses & Live Value',
    isBoss: false,
    xpReward: 85,
    estimatedMinutes: 2,
    activityType: 'fiat_wallet_lab',
    objective: 'Inspect live SOL & USDC valuations in USD, EUR, GBP & NGN.',
    conceptBrief:
      'A crypto wallet doesn’t store coins inside your phone — it holds cryptographic keys that control your address on Solana. Apps fetch live CoinGecko exchange rates to show your balance in your local currency.',
    dialogue: {
      mood: 'excited',
      speaker: 'Cyber-Gecko',
      text: 'Cool secret: when you sign in with Privy, you automatically get a real Solana Devnet wallet — no scary seed-phrase popups! Let’s price SOL across USD, EUR, GBP, and NGN using live CoinGecko rates.',
    },
    coingeckoEndpoints: ['GET /simple/price?vs_currencies=usd,eur,gbp,ngn'],
  },
  {
    id: 'w2-q2',
    worldId: 2,
    order: 2,
    title: 'Seed Phrase Defense',
    chapter: 'Chapter 2 · Key Safety',
    isBoss: false,
    xpReward: 95,
    estimatedMinutes: 2,
    activityType: 'phishing_defense',
    objective: 'Identify the only safe wallet interaction among realistic phishing traps.',
    conceptBrief:
      'Your Public Address is safe to share (it’s how friends pay you). Your Seed Phrase / Private Key is the master key to your vault — no legitimate support agent, website, or airdrop will EVER ask for it.',
    dialogue: {
      mood: 'alert',
      speaker: 'Cyber-Gecko',
      text: 'Incoming messages at the Vault Citadel! Two of these are classic wallet traps and only ONE is safe. Spot the legitimate request!',
    },
    coingeckoEndpoints: ['GET /simple/price'],
  },
  {
    id: 'w2-boss',
    worldId: 2,
    order: 3,
    title: 'Boss Trial: The Phishing Phantom',
    chapter: 'Boss Encounter · Vault Citadel',
    isBoss: true,
    xpReward: 150,
    estimatedMinutes: 2,
    activityType: 'signing_inspector',
    objective: 'Audit 3 wallet signing popups and approve only the safe Devnet action.',
    conceptBrief:
      'Before approving any wallet popup, inspect three fields: the Network (Devnet vs. Mainnet), exact Asset Transfers, and the Network Fee (~0.000005 SOL on Solana).',
    dialogue: {
      mood: 'alert',
      speaker: 'Cyber-Gecko',
      text: 'The Phishing Phantom is disguising a wallet drainer as a free mint! Inspect every signing prompt carefully to unlock your Keystone Shield!',
    },
    coingeckoEndpoints: ['GET /simple/price'],
  },

  // ── WORLD 3 ───────────────────────────────────────────────────────────────
  {
    id: 'w3-q1',
    worldId: 3,
    order: 1,
    title: 'The Valuation Trap',
    chapter: 'Chapter 1 · Supply & Market Cap',
    isBoss: false,
    xpReward: 100,
    estimatedMinutes: 2,
    activityType: 'valuation_trap',
    objective: 'Use live CoinGecko supply data to beat the low-unit-price illusion.',
    conceptBrief:
      'Beginners often think a $0.00002 token is "cheap" and can easily hit $1. In reality, Market Cap = Price × Circulating Supply — a token with trillions of coins can already be worth billions!',
    dialogue: {
      mood: 'curious',
      speaker: 'Cyber-Gecko',
      text: 'Don’t let tiny decimal prices fool you! Check both the unit price AND circulating supply from CoinGecko to spot which token is truly bigger.',
    },
    coingeckoEndpoints: ['GET /coins/markets'],
  },
  {
    id: 'w3-q2',
    worldId: 3,
    order: 2,
    title: 'Live Candle Reader',
    chapter: 'Chapter 2 · OHLC Charts',
    isBoss: false,
    xpReward: 100,
    estimatedMinutes: 3,
    activityType: 'candle_reader',
    objective: 'Inspect live 7-day Solana (SOL) OHLC candlesticks and read the trend.',
    conceptBrief:
      'Each candlestick summarizes 4 prices: Open, High (top wick), Low (bottom wick), and Close. Green candles closed higher than they opened; red candles closed lower.',
    dialogue: {
      mood: 'excited',
      speaker: 'Cyber-Gecko',
      text: 'Charts look intimidating until you know the 4 numbers inside every candle! Hover over these live 7-day SOL candles from CoinGecko and call the overall trend.',
    },
    coingeckoEndpoints: ['GET /coins/solana/ohlc?days=7'],
  },
  {
    id: 'w3-boss',
    worldId: 3,
    order: 3,
    title: 'Boss Trial: The Unit-Price Mirage',
    chapter: 'Boss Encounter · Valuation Peaks',
    isBoss: true,
    xpReward: 160,
    estimatedMinutes: 2,
    activityType: 'dilution_boss',
    objective: 'Compare Market Cap vs. Fully Diluted Valuation (FDV) on live Solana tokens.',
    conceptBrief:
      'FDV (Fully Diluted Valuation) shows what a token’s market cap would be if EVERY locked/future token entered circulation today. A giant gap between FDV and Market Cap warns of future token unlocks.',
    dialogue: {
      mood: 'alert',
      speaker: 'Cyber-Gecko',
      text: 'The Unit-Price Mirage hides locked supply behind shiny prices! Spot the live token with the biggest FDV-to-Market-Cap gap to unlock your Chart Visor!',
    },
    coingeckoEndpoints: ['GET /coins/markets'],
  },

  // ── WORLD 4 ───────────────────────────────────────────────────────────────
  {
    id: 'w4-q1',
    worldId: 4,
    order: 1,
    title: 'The Liquidity Detective',
    chapter: 'Chapter 1 · DEX Pools',
    isBoss: false,
    xpReward: 110,
    estimatedMinutes: 2,
    activityType: 'pool_detective',
    objective: 'Compare two live Solana DEX pools pulled via CoinGecko Megafilter.',
    conceptBrief:
      'On a Decentralized Exchange (DEX), you trade against a Liquidity Pool funded by liquidity providers. Deeper reserves mean smoother swaps; shallow pools cause painful price jumps.',
    dialogue: {
      mood: 'excited',
      speaker: 'Cyber-Gecko',
      text: 'We just fired CoinGecko’s Analyst-exclusive Onchain Megafilter on Solana! Two real DEX pools appeared — pick the one that can handle a $25,000 swap safely.',
    },
    coingeckoEndpoints: ['GET /onchain/pools/megafilter?networks=solana'],
  },
  {
    id: 'w4-q2',
    worldId: 4,
    order: 2,
    title: 'Swap & Slippage Simulator',
    chapter: 'Chapter 2 · Price Impact Lab',
    isBoss: false,
    xpReward: 110,
    estimatedMinutes: 2,
    activityType: 'slippage_simulator',
    objective: 'Size a simulated swap against live pool reserves to keep slippage under 2%.',
    conceptBrief:
      'Slippage (price impact) happens when your trade is large compared to the pool’s available liquidity. Practicing in a simulator powered by real reserves saves beginners from costly real-world surprises.',
    dialogue: {
      mood: 'curious',
      speaker: 'Cyber-Gecko',
      text: 'Zero real money at risk here! Drag the swap slider against this live shallow Solana pool and watch how quickly slippage spikes — then dial in a safe trade under 2%.',
    },
    coingeckoEndpoints: ['GET /onchain/pools/megafilter?networks=solana'],
  },
  {
    id: 'w4-boss',
    worldId: 4,
    order: 3,
    title: 'Boss Trial: The Slippage Leviathan',
    chapter: 'Boss Encounter · Pool Rapids',
    isBoss: true,
    xpReward: 175,
    estimatedMinutes: 2,
    activityType: 'sell_pressure_boss',
    objective: 'Analyze live Solana DEX trades to identify real-time buy vs. sell pressure.',
    conceptBrief:
      'Before entering a pool, inspecting recent on-chain trades shows whether traders are actively accumulating (buys) or rushing for the exits (heavy consecutive sells).',
    dialogue: {
      mood: 'alert',
      speaker: 'Cyber-Gecko',
      text: 'The Slippage Leviathan is churning the rapids! Read the live CoinGecko DEX trade tape and call whether buyers or sellers are leading right now to earn your Liquidity Thrusters!',
    },
    coingeckoEndpoints: ['GET /onchain/networks/solana/pools/{pool}/trades'],
  },

  // ── WORLD 5 ───────────────────────────────────────────────────────────────
  {
    id: 'w5-q1',
    worldId: 5,
    order: 1,
    title: 'Authority Detective',
    chapter: 'Chapter 1 · Mint & Freeze Flags',
    isBoss: false,
    xpReward: 120,
    estimatedMinutes: 2,
    activityType: 'authority_detective',
    objective: 'Inspect live Solana Mint & Freeze authority flags on JUP and USDC.',
    conceptBrief:
      'On Solana, Mint Authority lets an owner print unlimited new tokens; Freeze Authority lets them freeze token accounts. Context matters: regulated stablecoins keep these for compliance, while community tokens should revoke them.',
    dialogue: {
      mood: 'alert',
      speaker: 'Cyber-Gecko',
      text: 'Welcome to the Sentinel Fortress — the most important skill in crypto! Let’s inspect live CoinGecko security metadata on JUP and USDC side-by-side.',
    },
    coingeckoEndpoints: ['GET /onchain/networks/solana/tokens/{addr}/info'],
  },
  {
    id: 'w5-q2',
    worldId: 5,
    order: 2,
    title: 'Whale Watcher',
    chapter: 'Chapter 2 · Holder Distribution',
    isBoss: false,
    xpReward: 120,
    estimatedMinutes: 2,
    activityType: 'whale_watcher',
    objective: 'Examine live Solana Top-10 holder concentration and individual top wallets.',
    conceptBrief:
      'If a handful of private wallets own 70%+ of a token’s supply, just two people selling can crash the chart. Always check whether top holders are locked treasuries/exchanges or anonymous whales.',
    dialogue: {
      mood: 'curious',
      speaker: 'Cyber-Gecko',
      text: 'CoinGecko’s Analyst Top Holders feed reveals the biggest wallets holding a Solana token. Let’s examine how ownership concentration works!',
    },
    coingeckoEndpoints: [
      'GET /onchain/networks/solana/tokens/{addr}/info',
      'GET /onchain/networks/solana/tokens/{addr}/top_holders',
    ],
  },
  {
    id: 'w5-boss',
    worldId: 5,
    order: 3,
    title: 'Boss Trial: The Rug-Pull Golem',
    chapter: 'Boss Encounter · Sentinel Fortress',
    isBoss: true,
    xpReward: 200,
    estimatedMinutes: 3,
    activityType: 'rugpull_boss',
    objective: 'Complete a live 4-endpoint Solana token audit to unlock Free-Play Token Scout.',
    conceptBrief:
      'Never judge a token by one metric alone. Combine Pool Liquidity, Pool Age, Mint/Freeze Authorities, Holder Concentration, and Recent Trades — and remember no indicator guarantees profit.',
    dialogue: {
      mood: 'alert',
      speaker: 'Cyber-Gecko',
      text: 'The Rug-Pull Golem blocks the gate! Run a complete 4-endpoint CoinGecko audit on BONK and verify every true statement to shatter it and claim your Sentinel Scanner!',
    },
    coingeckoEndpoints: [
      'GET /onchain/networks/solana/tokens/{addr}/info',
      'GET /onchain/networks/solana/tokens/{addr}/top_holders',
      'GET /onchain/networks/solana/tokens/{addr}/pools',
      'GET /onchain/networks/solana/pools/{pool}/trades',
    ],
  },

  // ── WORLD 6 ───────────────────────────────────────────────────────────────
  {
    id: 'w6-q1',
    worldId: 6,
    order: 1,
    title: 'Solana Trending Radar',
    chapter: 'Chapter 1 · Live Ecosystem Pulse',
    isBoss: false,
    xpReward: 120,
    estimatedMinutes: 2,
    activityType: 'trending_solana_scan',
    objective: 'Scan live trending Solana DEX pools and identify the 24h volume leader.',
    conceptBrief:
      'Solana settles thousands of DEX swaps every minute with near-instant finality. CoinGecko’s Trending Pools feed highlights where real on-chain volume is moving right now.',
    dialogue: {
      mood: 'excited',
      speaker: 'Cyber-Gecko',
      text: 'You’ve reached The Warp Nexus! First, scan live trending Solana pools from CoinGecko to spot the volume leader.',
    },
    coingeckoEndpoints: ['GET /onchain/networks/solana/trending_pools'],
  },
  {
    id: 'w6-q2',
    worldId: 6,
    order: 2,
    title: 'Solana Devnet Practice Lab',
    chapter: 'Chapter 2 · Fees & On-Chain Profile',
    isBoss: false,
    xpReward: 130,
    estimatedMinutes: 2,
    activityType: 'devnet_tx_lab',
    objective: 'Inspect Devnet SOL, calculate sub-cent fees live, and initialize your on-chain Profile.',
    conceptBrief:
      'A standard Solana transaction costs ~0.000005 SOL — a fraction of a penny! Devnet lets you test real wallet signatures, request free test SOL, and create your verifiable Cryptoverse on-chain PlayerProfile PDA.',
    dialogue: {
      mood: 'excited',
      speaker: 'Cyber-Gecko',
      text: 'Time to go on-chain safely on Solana Devnet! Grab free test SOL if you need it, inspect live sub-cent fee math, and stamp your explorer profile onto Solana.',
    },
    coingeckoEndpoints: ['GET /simple/price'],
  },
  {
    id: 'w6-boss',
    worldId: 6,
    order: 3,
    title: 'Boss Trial: The MagicBlock Warp Gate',
    chapter: 'Final Boss · Warp Nexus',
    isBoss: true,
    xpReward: 200,
    estimatedMinutes: 2,
    activityType: 'arena_gateway_boss',
    objective: 'Unlock the live MagicBlock Ephemeral Rollups Arena and earn your Solana Warp Aura.',
    conceptBrief:
      'Standard blockchains add latency and wallet popups to rapid gameplay. MagicBlock Ephemeral Rollups temporarily delegate your ArenaMatch PDA for ~30ms gasless session-key moves, then commit & undelegate final results back to Solana Devnet L1!',
    dialogue: {
      mood: 'proud',
      speaker: 'Cyber-Gecko',
      text: 'One final verification before the Warp Gate opens into the live MagicBlock Ephemeral Rollups Arena. Let’s claim your Solana Warp Aura!',
    },
    coingeckoEndpoints: ['GET /onchain/networks/solana/trending_pools', 'GET /onchain/pools/megafilter'],
  },
];

export function getQuestsForWorld(worldId: number): QuestDefinition[] {
  return QUESTS.filter((q) => q.worldId === worldId).sort((a, b) => a.order - b.order);
}

export function getQuestById(questId: string): QuestDefinition | undefined {
  return QUESTS.find((q) => q.id === questId);
}
