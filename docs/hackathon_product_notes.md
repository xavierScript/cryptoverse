# Cryptoverse — Hackathon Strategy, Product Notes & Guardrails

**Hackathon:** CoinGecko × Superteam — *Long Tail: Consumer Apps with CoinGecko Data*  
**Track:** Consumer  
**Product:** **Cryptoverse** — Story-driven, learn-by-doing crypto adventure (inspired by CryptoZombies & Rust Undead) powered by live CoinGecko data, Solana, and MagicBlock Ephemeral Rollups.

---

## 1. Non-Negotiable Rules & Key Dates

- **Complimentary CoinGecko Analyst API Key:** Claim by **12 Dec 2026, 23:59 UTC** (500k calls, 500 RPM, REST + WebSocket, exclusive endpoints like `megafilter`; valid until 31 Dec 2026).
- **Winner Announcement:** 22 Dec 2026 (API plan prizes activated by 15 Jan 2027).
- **Disqualification Traps to Avoid:**
  - Never commit or expose API keys in frontend code or Git history (backend proxy only + `.env.example`).
  - Never fabricate token prices, liquidity, holder data, or security results. Clearly separate **live CoinGecko data** from **simulated exercises**.
  - Must be built during the hackathon (from 1 Dec onwards); one project per track.
  - Must use **CoinGecko API** as a core product driver (not a decorative ticker) and **attribute CoinGecko** wherever data is shown.
  - Must include **meaningful Solana integration**.
  - Must work end-to-end and be runnable by a judge from the README.

### Judging Criteria & Consumer Track Lens
1. **Usefulness:** Real problem for a specific user — *would someone use it next week?*
2. **CoinGecko Data at Work:** Live market, historical, DEX pool, trade, and security/holder data drives gameplay and evaluation.
3. **Execution:** Works end-to-end; runnable from README.
4. **Solana Integration:** Meaningful use of Solana (wallets, RPC, custom Anchor program, MagicBlock Ephemeral Rollups).
5. **Design & Demo:** Clear UX and a clear 3-minute story.
6. **Consumer Track Lens:** *Could someone new to crypto use it without help?* People mainly use it to **do** something, not just read a 10-tab dashboard.

---

## 2. Finalized Product & Architecture Decisions

- **Mascot:** **Cyber-Gecko** (original sci-fi explorer mascot — playful nod to CoinGecko) that **visually evolves & equips new gear** as you clear each world (World 1: Genesis Compass → World 2: Keystone Shield → World 3: Chart Visor → World 4: Liquidity Thrusters → World 5: Sentinel Scanner → World 6: Solana Warp Aura).
- **Landing Page:** High-impact, CryptoZombies-inspired dark midnight-indigo landing page featuring Cyber-Gecko in a cosmic dungeon/citadel scene, live CoinGecko pulse bar, 12-world teaser, and 1-click **"Start Adventure (Guest)"** + **"Sign in with Privy"** CTAs.
- **Dashboard / Overworld Map:** Interactive 2D Galaxy/Territory Map displaying **Worlds 1–6** as playable glowing islands connected by a star-path (with progress stars, boss gates, and Cyber-Gecko avatar) + **Worlds 7–12** shrouded in mist as **"Coming Soon"** teaser islands.
- **Onboarding & Wallets:** **Privy** (`@privy-io/react-auth` + `@solana/kit`) configured for `solana:devnet` with auto-created embedded Solana wallets on Google/Email login + Phantom/Solflare external wallet support, paired with immediate Guest play for World 1.
- **Web Stack:** Next.js (App Router, TypeScript, Tailwind CSS, Framer Motion) in `app/`, with Next.js API Route handlers acting as the secure server-side CoinGecko Analyst API proxy & snapshot cache.
- **Lean Anchor Program + MagicBlock Ephemeral Rollups (`programs/cryptoverse`):**
  - Only **2 core PDAs**: `PlayerProfile` (12-world `u16` completion bitmask, equipped gear mask, arena wins/best score) and `ArenaMatch` (5-round live CoinGecko speed duel).
  - **Justified MagicBlock ER Usage:** `ArenaMatch` delegates to MagicBlock ER (`#[delegate]`) with ephemeral Session Keys so players submit rapid-fire round answers in ~10–50ms with zero gas and zero wallet popups; `finalize_match` commits & undelegates (`#[commit]`) back to Solana Devnet L1 and updates `PlayerProfile`.
  - **Dual Arena Mode:** Supports **1v1 Live PvP (Room Code)** AND **Solo Blitz (vs. Bot Ghost)** on the exact same ER flow so a solo judge can test it end-to-end in 45 seconds.
- **Game Framing:** Worlds → Territories, Modules → Chapters, Missions → Quests, Lessons → Story Encounters, Final Assessments → Boss Trials (with HP bars), Leaderboard → Arena.
- **12 Worlds Roadmap:**
  - **MVP Playable (Worlds 1–6 — every world powered by live CoinGecko API):**
    1. *Crypto Foundations* (`/global`, `/coins/markets`, `/coins/categories`) — Boss: *The Fiat Fog*.
    2. *Wallets & Digital Ownership* (`/simple/price` multi-fiat USD/EUR/GBP/NGN, `/coins/solana` + Privy Devnet wallet reveal) — Boss: *The Phishing Phantom*.
    3. *The Token Market* (`/coins/{id}`, `/market_chart`, `/ohlc`) — Boss: *The Unit-Price Mirage*.
    4. *DEX & Liquidity Arena* (`/onchain/pools/megafilter`, `/pools/{pool}`, `/trades`, `/ohlcv/{tf}`) — Boss: *The Slippage Leviathan*.
    5. *Token Investigation & Security Citadel* (**Signature Experience** — `/onchain/networks/solana/tokens/{addr}/info`, `/top_holders`, `/pools`, `/trades`) — Boss: *The Rug-Pull Golem* → unlocks Free-Play **Token Scout**.
    6. *The Solana Frontier & Arena* (`/onchain/networks/solana/trending_pools` + Devnet tx + MagicBlock ER Arena) — Boss: *The MagicBlock Speed Trial*.
  - **Visible Future Territories (Worlds 7–12 — Coming Soon):**
    7. *DeFi Kingdom* · 8. *Stablecoin City* · 9. *NFT Universe* · 10. *The Derivatives Zone* · 11. *The RWA Frontier* · 12. *The Crypto Intelligence Academy*.

---

## 3. Five Critical Guardrails & Recommendations

### Guardrail 1 — Cut Depth, Not Ambition (12-Day Scope)
- Do **not** try to build 150+ missions or heavy Web2 boilerplate (email verification, friend lists, complex quest schedulers).
- Ship **6 playable territories**, each with **1–2 focused chapters → 2–3 high-impact interactive quests + 1 Boss Trial** (~15–18 killer quests total).
- Every quest should feel hands-on and driven by real data or simulation, not filler quizzes.

### Guardrail 2 — Zero Friction for Judges (No Login Wall, No Hard Locks)
- **Immediate Guest Play:** Let anyone click *"Start Adventure"* with zero signup and zero wallet popup (persist progress in guest session/`localStorage`, with optional wallet link to sync/mint on-chain records).
- **No Grind-Wall Blocking Best Features:** Do not lock World 5 (Token Investigator) or World 6 (Solana + MagicBlock Arena) behind 20 minutes of prerequisite grinding. Allow jumping into any of Worlds 1–6 (with a recommended beginner path) or provide a clear **"Explorer / Judge Unlock"** toggle.

### Guardrail 3 — Make Anchor + MagicBlock Demoable by a *Single* Judge
- **Never require 2 live human players** to experience MagicBlock.
- Design the **Arena / Boss Trial** to support **both Solo Timed Speed-Runs and 1v1 Live Matches** over the same MagicBlock Ephemeral Rollups (ER) lifecycle:
  1. Player enters a timed Boss Trial → `TrialSession` PDA is **delegated to MagicBlock ER** (paired with a **session key** so there is only 1 initial wallet approval).
  2. Player submits rapid-fire investigation answers against a frozen CoinGecko snapshot → **sub-second, zero-popup on-chain updates** on ER.
  3. Trial finishes → state **commits & undelegates back to Solana Devnet**, updating the player's persistent `PlayerProfile` PDA (completed worlds bitmask, rank, verifiable badges).
- **Keep On-Chain State Lean:** Keep ordinary lessons, content, and routine XP off-chain. Put `PlayerProfile`, `TrialSession` (ER-delegated), and verifiable achievements/match results in the Anchor program.

### Guardrail 4 — Bridge "Learning Game" → "Tool I'd Use Next Week"
- Pair the 6 story territories with a **Free-Play "Token Scout" Playground** accessible from the main nav.
- Users paste *any* real Solana token mint address and walk through the exact plain-English safety & liquidity checklist taught in Worlds 3–5 (liquidity, pool age, mint/freeze authority, holder concentration, recent buy/sell pressure).
- Reuses the exact same CoinGecko backend services and UI components built for Worlds 4 & 5 while delivering ongoing everyday utility.

### Guardrail 5 — Day-1 CoinGecko Technical Hygiene
- **Verify Solana endpoints early** (`network = solana`) with the Analyst key:
  - `/onchain/networks/solana/tokens/{address}/info` (metadata, mint/freeze authority, GT score)
  - `/onchain/networks/solana/tokens/{address}/top_holders` (verify Analyst plan access & beta coverage; handle missing fields gracefully)
  - `/onchain/networks/solana/tokens/{address}/pools`, `/pools/{pool}/trades`, `/pools/{pool}/ohlcv/{timeframe}`
  - `/onchain/pools/megafilter` (Analyst-exclusive — dynamically pull contrasting high- vs. low-liquidity Solana pools for World 4)
  - `/coins/markets`, `/coins/{id}`, `/coins/{id}/market_chart`, `/global`
- **Freeze Snapshots per Attempt:** Cache/snapshot the exact CoinGecko payload when a quest starts (with timestamp) so grading matches the exact figures shown to the user and protects rate limits.
- **Risk Disclaimer & Attribution:** Present token indicators as investigative signals (never a single "guaranteed safe" score), label unavailable fields explicitly, and render a reusable `<CoinGeckoAttribution />` component ("Data provided by CoinGecko") on every market-data view.

---

## 4. Submission & Demo Checklist

- [ ] Live deployed app link (guest-playable in <10 seconds)
- [ ] Public GitHub repo (zero committed secrets/keys)
- [ ] `.env.example` + step-by-step local setup instructions in `README.md`
- [ ] `README.md` includes: *"How CoinGecko API is used"*, *"How Solana is used"*, architecture overview, and 2–4 screenshots/GIFs
- [ ] Visible CoinGecko attribution wherever CoinGecko data is rendered
- [ ] Demo video (≤3 minutes, publicly viewable on YouTube/Loom/X):
  - `0:00–0:25` Problem & beginner barrier
  - `0:25–0:55` Enter Cryptoverse map & play interactive quest (zero wallet friction)
  - `0:55–1:35` Live CoinGecko data powering World 4/5 Token Investigation & Token Scout
  - `1:35–2:30` Solana wallet + Anchor program + MagicBlock ER timed Boss Trial committing to Devnet
  - `2:30–3:00` Earned XP, on-chain badge, 12-world vision & wrap-up
- [ ] Build-in-public posts on X tagging `@coingecko_api` and `@superteam`
