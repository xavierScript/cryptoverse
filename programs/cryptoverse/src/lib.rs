pub mod constants;
pub mod error;
pub mod instructions;
pub mod state;

use anchor_lang::prelude::*;
use ephemeral_rollups_sdk::anchor::ephemeral;

pub use constants::*;
pub use error::*;
pub use instructions::*;
pub use state::*;

declare_id!("ArWct4kyAHkPgt9G97QLEQg9wj6YJ1p4ByvVDonkq7hp");

#[ephemeral]
#[program]
pub mod cryptoverse {
    use super::*;

    /// Creates a persistent on-chain mastery profile for an explorer.
    pub fn initialize_player(ctx: Context<InitializePlayer>) -> Result<()> {
        crate::instructions::initialize_player::handle_initialize_player(ctx)
    }

    /// Records completion of any Cryptoverse world (1..=12), unlocking Cyber-Gecko gear & XP.
    pub fn record_world_clear(ctx: Context<RecordWorldClear>, world_id: u8) -> Result<()> {
        crate::instructions::record_world_clear::handle_record_world_clear(ctx, world_id)
    }

    /// Initializes a Solo Blitz or 1v1 PvP Arena duel bound to a live CoinGecko snapshot hash.
    pub fn create_arena_match(
        ctx: Context<CreateArenaMatch>,
        match_id: [u8; 8],
        mode: MatchMode,
        snapshot_hash: [u8; 32],
        session_key: Pubkey,
    ) -> Result<()> {
        crate::instructions::create_arena_match::handle_create_arena_match(
            ctx,
            match_id,
            mode,
            snapshot_hash,
            session_key,
        )
    }

    /// Allows a second player to join an open 1v1 PvP Arena duel with their session key.
    pub fn join_arena_match(ctx: Context<JoinArenaMatch>, session_key: Pubkey) -> Result<()> {
        crate::instructions::join_arena_match::handle_join_arena_match(ctx, session_key)
    }

    /// Delegates the ArenaMatch PDA to MagicBlock Ephemeral Rollups for sub-second gameplay.
    pub fn delegate_arena_match(
        ctx: Context<DelegateArenaMatch>,
        match_id: [u8; 8],
    ) -> Result<()> {
        crate::instructions::delegate_arena_match::handle_delegate_arena_match(ctx, match_id)
    }

    /// Submits a rapid-fire Arena answer on MagicBlock ER using the player's ephemeral session key.
    pub fn submit_arena_answer(
        ctx: Context<SubmitArenaAnswer>,
        round_index: u8,
        is_correct: bool,
        response_ms: u16,
    ) -> Result<()> {
        crate::instructions::submit_arena_answer::handle_submit_arena_answer(
            ctx,
            round_index,
            is_correct,
            response_ms,
        )
    }

    /// Finalizes the match inside MagicBlock ER and commits + undelegates state back to Solana L1.
    pub fn finalize_arena_match(ctx: Context<FinalizeArenaMatch>) -> Result<()> {
        crate::instructions::finalize_arena_match::handle_finalize_arena_match(ctx)
    }

    /// Settles a finished ArenaMatch into the player's permanent Solana L1 PlayerProfile.
    pub fn settle_player_arena(ctx: Context<SettlePlayerArena>) -> Result<()> {
        crate::instructions::settle_player_arena::handle_settle_player_arena(ctx)
    }
}
