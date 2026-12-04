use anchor_lang::prelude::*;

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, InitSpace, Debug)]
pub enum MatchMode {
    SoloBlitz,
    PvpDuel,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, InitSpace, Debug)]
pub enum MatchStatus {
    Waiting,
    Active,
    Finished,
}

/// Live on-chain Arena duel state delegated to MagicBlock Ephemeral Rollups during gameplay,
/// then committed & undelegated back to Solana Devnet L1 upon completion.
#[account]
#[derive(InitSpace)]
pub struct ArenaMatch {
    pub match_id: [u8; 8],
    pub mode: MatchMode,
    pub status: MatchStatus,
    /// SHA-256 hash of the live CoinGecko snapshot powering all 5 rounds of this duel
    pub snapshot_hash: [u8; 32],
    pub player_one: Pubkey,
    pub player_two: Pubkey,
    /// Scoped ephemeral session keys authorized to sign rapid ER submissions with zero wallet popups
    pub p1_session_key: Pubkey,
    pub p2_session_key: Pubkey,
    pub p1_score: u32,
    pub p2_score: u32,
    pub p1_round: u8,
    pub p2_round: u8,
    pub p1_hp: u8,
    /// Represents Boss HP in SoloBlitz, or Player 2 HP in PvpDuel
    pub p2_hp: u8,
    pub p1_streak: u8,
    pub p2_streak: u8,
    pub p1_settled: bool,
    pub p2_settled: bool,
    pub winner: Pubkey,
    pub started_at: i64,
    pub finished_at: i64,
    pub bump: u8,
}
