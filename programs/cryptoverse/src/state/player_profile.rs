use anchor_lang::prelude::*;

/// Persistent on-chain mastery record for a Cryptoverse explorer on Solana.
/// Supports all 12 planned learning territories via `completed_worlds_mask` (bits 0..11).
#[account]
#[derive(InitSpace)]
pub struct PlayerProfile {
    pub authority: Pubkey,
    pub completed_worlds_mask: u16,
    pub equipped_gear_mask: u16,
    pub arena_wins: u32,
    pub arena_games: u32,
    pub best_arena_score: u32,
    pub onchain_xp: u64,
    pub last_updated: i64,
    pub bump: u8,
}

impl PlayerProfile {
    pub fn world_bit(world_id: u8) -> u16 {
        1u16 << (world_id - 1)
    }

    pub fn has_cleared_world(&self, world_id: u8) -> bool {
        (self.completed_worlds_mask & Self::world_bit(world_id)) != 0
    }
}
