use anchor_lang::prelude::*;

use crate::constants::MATCH_SEED;
use crate::error::CryptoverseError;
use crate::state::{ArenaMatch, MatchMode, MatchStatus};

#[derive(Accounts)]
pub struct JoinArenaMatch<'info> {
    #[account(mut)]
    pub player_two: Signer<'info>,

    #[account(
        mut,
        seeds = [MATCH_SEED, arena_match.match_id.as_ref()],
        bump = arena_match.bump
    )]
    pub arena_match: Account<'info, ArenaMatch>,
}

pub fn handle_join_arena_match(
    ctx: Context<JoinArenaMatch>,
    session_key: Pubkey,
) -> Result<()> {
    let arena_match = &mut ctx.accounts.arena_match;

    require!(
        arena_match.mode == MatchMode::PvpDuel && arena_match.status == MatchStatus::Waiting,
        CryptoverseError::MatchNotWaiting
    );
    require!(
        ctx.accounts.player_two.key() != arena_match.player_one,
        CryptoverseError::CannotJoinOwnMatch
    );

    arena_match.player_two = ctx.accounts.player_two.key();
    arena_match.p2_session_key = session_key;
    arena_match.status = MatchStatus::Active;
    arena_match.started_at = Clock::get()?.unix_timestamp;

    msg!(
        "Player two {} joined PvP ArenaMatch",
        arena_match.player_two
    );
    Ok(())
}
