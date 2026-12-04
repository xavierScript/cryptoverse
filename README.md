# Cryptoverse — Master Crypto & Solana by Playing With Live Markets

> **CoinGecko × Superteam — Long Tail Hackathon (Consumer Track)**  
> A story-driven, CryptoZombies-inspired crypto learning adventure starring **Cyber-Gecko**, powered end-to-end by **live CoinGecko Analyst API data**, **Privy Solana Devnet onboarding**, and **MagicBlock Ephemeral Rollups**.

![Cyber-Gecko Hero](app/public/art/cyber-gecko-hero.jpg)

---

## Why Cryptoverse?

Millions of people are curious about crypto and Solana, yet passive articles and 10-tab pro dashboards leave beginners overwhelmed — or worse, vulnerable to shallow liquidity traps and rug pulls.

**Cryptoverse** flips crypto education into a hands-on adventure where **real CoinGecko market & on-chain data is the gameplay itself**:
- **Zero-friction start:** Play immediately as a Guest (zero wallet required), or sign in with Email/Google via **Privy** to receive an automatic non-custodial Solana Devnet wallet.
- **12-World Expandable Galaxy Map:** **Worlds 1–6** are fully playable today with live CoinGecko data, Boss Battles (with HP bars), and **evolving Cyber-Gecko gear**; **Worlds 7–12** are architecturally wired and visible on the map as *Coming Soon* expansion territories.
- **Everyday Consumer Utility (`Token Scout`):** Paste *any* Solana token mint address before swapping to get a plain-English audit of liquidity, pool age, mint/freeze authorities, top-10 holder concentration, and live 24h trade pressure.
- **Real-Time On-Chain Arena (`MagicBlock ER`):** Race **Solo Blitz** or **1v1 Live PvP** on a 5-round live CoinGecko snapshot — delegating your `ArenaMatch` PDA to **MagicBlock Ephemeral Rollups** for sub-second, zero-popup session-key moves before settling permanently back to **Solana Devnet L1**.

---

## Architecture Overview

```mermaid
flowchart TB
    subgraph Client["Next.js 15 App Router Frontend (app/src)"]
        LP["Landing Page (Cyber-Gecko Hero + Live Pulse)"]
        MAP["Interactive 12-World Overworld Map (6 Playable + 6 Coming Soon)"]
        ENG["Reusable Quest & Boss Battle Engine"]
        SCOUT["Free-Play Token Scout (Any Solana Mint)"]
        ARENA["MagicBlock ER Arena (Solo Blitz & 1v1 PvP)"]
        PRIVY["Privy Auth (Embedded Solana Devnet + Phantom/Solflare)"]
    end

    subgraph Server["Server-Side Next.js API Layer (app/src/server)"]
        CG_SVC["Modular CoinGecko Service (@coingecko/coingecko-typescript)"]
        SNAP["Versioned Snapshot Store + SHA-256 Hash + Grader"]
        ROOM["Arena Room Coordinator"]
    end

    subgraph Infra["External Data & On-Chain Layer"]
        CG["CoinGecko Analyst API (14 Live Endpoints)"]
        SOL["Solana Devnet L1 (Anchor 1.1: PlayerProfile + ArenaMatch)"]
        MB["MagicBlock Ephemeral Rollup (devnet-us.magicblock.app)"]
    end

    Client --> Server
    CG_SVC --> CG
    SNAP --> CG_SVC
    PRIVY --> SOL
    ARENA -->|"1. Create & Delegate PDA"| SOL
    ARENA -->|"2. Rapid Session-Key Answers (~30ms)"| MB
    MB -->|"3. Commit & Undelegate Final State"| SOL
```

---

## How CoinGecko API Is Used

CoinGecko API is the **core engine** of Cryptoverse — never a decorative price ticker. Every call runs **strictly server-side** via `@coingecko/coingecko-typescript` (`app/src/server/coingecko/`) with TTL caching, snapshot-locked grading, visible **Data provided by CoinGecko** attribution, and a collapsible **"Inspect API"** provenance drawer on every quest & audit card.

| World / Feature | CoinGecko Endpoints Used | Role in the Product |
|---|---|---|
| **Landing Pulse & World 1** *(Crypto Foundations)* | `GET /global`, `GET /coins/markets`, `GET /coins/categories` | Live global market cap, BTC dominance, Coin vs. Token classifier, and Boss Trial volume-to-market-cap battle. |
| **World 2** *(Wallets & Digital Ownership)* | `GET /simple/price?vs_currencies=usd,eur,gbp,ngn` | Prices SOL/USDC live across USD, EUR, GBP, and NGN alongside the user's Privy Devnet wallet. |
| **World 3** *(The Token Market)* | `GET /coins/markets`, `GET /coins/{id}/ohlc` | Beats the low-unit-price illusion using real circulating supply & FDV; renders interactive live 7-day SOL OHLC candlesticks. |
| **World 4** *(DEX & Liquidity Arena)* | `GET /onchain/pools/megafilter` *(Analyst exclusive)*, `GET /onchain/networks/solana/pools/{pool}/trades`, `GET /onchain/networks/solana/trending_pools` | Dynamically pulls contrasting deep vs. shallow real Solana pools, drives a safe simulated slippage lab, and tests live DEX buy/sell trade reading. |
| **World 5** *(Token Security Citadel)* | `GET /onchain/networks/solana/tokens/{addr}/info`, `GET .../top_holders` *(Analyst)*, `GET .../pools`, `GET .../pools/{pool}/trades` | Inspects real Solana mint/freeze authorities, GeckoTerminal scores, top-10 wallet concentration, and powers the 4-signal *Rug-Pull Golem* Boss Trial. |
| **World 6 & MagicBlock Arena** | `GET /onchain/networks/solana/trending_pools`, `GET /onchain/pools/megafilter`, `GET /onchain/networks/solana/tokens/{addr}/info`, `GET /coins/markets`, `GET /global` | Forges live 5-round speed duels whose SHA-256 `snapshot_hash` is committed directly into Solana's `ArenaMatch` PDA. |
| **Free-Play Token Scout** (`/scout`) | `tokens/{addr}/info` + `top_holders` + `tokens/{addr}/pools` + `pools/{pool}/trades` | Lets any user paste *any* Solana mint address for an instant plain-English pre-swap safety briefing. |

> **Data Integrity & Attribution:** Simulated practice swaps are explicitly labeled `SIMULATED PRACTICE`. Missing or beta Solana holder fields are labeled `"Unavailable (Beta)"` rather than interpreted as safe. CoinGecko API attribution is displayed on every market-data view following the CoinGecko Attribution Guide.

---

## How Solana & MagicBlock Are Used

Cryptoverse avoids on-chain bloat: ordinary lessons and guest progress remain off-chain, while **Solana + MagicBlock** power the two workflows where verifiability and sub-second on-chain speed genuinely shine:

1. **Beginner-Friendly Onboarding via Privy (`solana:devnet`):**
   - Users log in with Google or Email and automatically receive a non-custodial Solana Devnet embedded wallet (or connect Phantom/Solflare).
2. **Lean Anchor 1.1 Program (`programs/cryptoverse` — Deployed Live on Solana Devnet):**
   - **Devnet Program ID:** [`ArWct4kyAHkPgt9G97QLEQg9wj6YJ1p4ByvVDonkq7hp`](https://explorer.solana.com/address/ArWct4kyAHkPgt9G97QLEQg9wj6YJ1p4ByvVDonkq7hp?cluster=devnet)
   - **`PlayerProfile` PDA** (`["player", authority]`): Verifiable on-chain mastery record with a 12-world `u16` completion bitmask (`completed_worlds_mask`), unlocked Cyber-Gecko gear bitmask, arena wins, best score, and on-chain XP.
   - **`ArenaMatch` PDA** (`["match", match_id]`): Stores a live 5-round Solo Blitz or 1v1 PvP duel bound to the live CoinGecko `snapshot_hash` and player ephemeral session keys (`p1_session_key`, `p2_session_key`).
3. **MagicBlock Ephemeral Rollups (`ephemeral-rollups-sdk` 0.20):**
   - On Arena launch, `delegate_arena_match` (`#[delegate]`) delegates `ArenaMatch` from Solana Devnet L1 to MagicBlock ER (`https://devnet-us.magicblock.app`).
   - During the 5-round duel, `submit_arena_answer` executes directly on MagicBlock ER (~10–50ms, gasless, zero wallet popups) signed by the match-scoped ephemeral session key.
   - On completion, `finalize_arena_match` (`#[commit]` + `MagicIntentBundleBuilder::commit_and_undelegate`) commits & undelegates the final score back to Solana Devnet L1, and `settle_player_arena` permanently updates `PlayerProfile`.

---

## Quick Start (Run Locally)

### Prerequisites
- **Node.js 20+** and `npm`
- **CoinGecko Analyst / Pro API Key** (free for hackathon builders)
- *(Optional for Privy Email/Google embedded wallets)* **Privy App ID**
- *(Optional for building/testing the Rust program)* **Rust 1.89**, **Solana CLI**, **Anchor CLI 1.x**

### 1. Clone & Configure Environment
```bash
git clone <your-repo-url>
cd cryptoverse
cp app/.env.example app/.env.local
```

Open `app/.env.local` and set your keys (**never commit `.env.local`**):
```env
COINGECKO_PRO_API_KEY=your_actual_coingecko_analyst_key
NEXT_PUBLIC_PRIVY_APP_ID=your_actual_privy_app_id
```

### 2. Install & Run the Web Application
```bash
cd app
npm install
npm run dev
```
Visit **`http://localhost:3000`**:
- Click **Start Adventure Free** to jump straight into the 12-World Map as a Guest.
- Toggle **Explorer / Judge Unlock** on `/map` to jump directly into World 4, World 5 (*Rug-Pull Golem*), or World 6 without grinding.
- Visit `/scout` to audit any live Solana token mint address.
- Visit `/arena` to launch a **Solo Blitz** or **1v1 Live PvP** duel on live CoinGecko data + MagicBlock ER.

### 3. Build & Test the Anchor + MagicBlock Program
```bash
# From repo root
NO_DNA=1 anchor build
cargo test
```

---

## Visual Highlights

| Cyber-Gecko Explorer | The Slippage Leviathan (World 4 Boss) | The Rug-Pull Golem (World 5 Boss) |
|---|---|---|
| ![Cyber-Gecko](app/public/art/cyber-gecko-avatar.jpg) | ![Slippage Leviathan](app/public/art/boss-slippage-leviathan.jpg) | ![Rug-Pull Golem](app/public/art/boss-rugpull-golem.jpg) |

---

## Repository Structure

```text
cryptoverse/
├── programs/cryptoverse/        # Lean Anchor 1.1 + MagicBlock ER Rust program & LiteSVM tests
│   ├── src/state/               # PlayerProfile & ArenaMatch PDAs
│   ├── src/instructions/        # 8 modular instructions (init, world clear, arena, delegate, ER answer, commit, settle)
│   └── tests/test_cryptoverse.rs# LiteSVM unit & security tests
├── app/                         # Next.js 15 App Router full-stack application
│   ├── .env.example             # Documented env vars (zero secrets)
│   ├── public/art/              # Custom Cyber-Gecko & Boss illustrations
│   └── src/
│       ├── server/coingecko/    # Server-only CoinGecko SDK client, TTL cache, SHA-256 snapshots & services
│       ├── server/evaluation/   # Snapshot-consistent quest generator & grader
│       ├── server/arena/        # Solo Blitz & 1v1 PvP room coordinator
│       ├── content/             # Declarative 12-world registry & Worlds 1-6 quests
│       ├── solana/              # Devnet & MagicBlock ER client + Session Key signer
│       └── components/          # Landing, 12-World Map, Quest Engine, Token Scout, MagicBlock Arena
└── docs/                        # Product & hackathon strategy notes
```

---

## Disclaimers & Known Limitations
- **Educational Purpose Only:** Cryptoverse does not provide financial advice. Token Scout indicators explain individual on-chain signals and never claim any token is guaranteed safe.
- **Devnet Environment:** All wallet practice and MagicBlock Ephemeral Rollup Arena settlements operate on **Solana Devnet** using free test SOL.
- **Holder Data Coverage:** CoinGecko's Solana top-holder endpoint is in beta; missing holder rows are explicitly labeled unavailable.

---

*Built with live market & Solana on-chain intelligence — **Data provided by [CoinGecko API](https://www.coingecko.com/en/api)**.*

