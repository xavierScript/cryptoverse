use anchor_lang::prelude::*;

use crate::constants::{BASE_HP, MATCH_SEED};
use crate::state::{ArenaMatch, MatchMode, MatchStatus};

#[derive(Accounts)]
#[instruction(match_id: [u8; 8])]
pub struct CreateArenaMatch<'info> {
    #[account(mut)]
    pub player_one: Signer<'info>,

    #[account(
        init,
        payer = player_one,
        space = 8 + ArenaMatch::INIT_SPACE,
        seeds = [MATCH_SEED, match_id.as_ref()],
        bump
    )]
    pub arena_match: Account<'info, ArenaMatch>,

    pub system_program: Program<'info, System>,
}

pub fn handle_create_arena_match(
    ctx: Context<CreateArenaMatch>,
    match_id: [u8; 8],
    mode: MatchMode,
    snapshot_hash: [u8; 32],
    session_key: Pubkey,
) -> Result<()> {
    let now = Clock::get()?.unix_timestamp;
    let arena_match = &mut ctx.accounts.arena_match;

    arena_match.match_id = match_id;
    arena_match.mode = mode;
    arena_match.status = match mode {
        MatchMode::SoloBlitz => MatchStatus::Active,
        MatchMode::PvpDuel => MatchStatus::Waiting,
    };
    arena_match.snapshot_hash = snapshot_hash;
    arena_match.player_one = ctx.accounts.player_one.key();
    arena_match.player_two = Pubkey::default();
    arena_match.p1_session_key = session_key;
    arena_match.p2_session_key = Pubkey::default();
    arena_match.p1_score = 0;
    arena_match.p2_score = 0;
    arena_match.p1_round = 0;
    arena_match.p2_round = 0;
    arena_match.p1_hp = BASE_HP;
    arena_match.p2_hp = BASE_HP;
    arena_match.p1_streak = 0;
    arena_match.p2_streak = 0;
    arena_match.p1_settled = false;
    arena_match.p2_settled = false;
    arena_match.winner = Pubkey::default();
    arena_match.started_at = now;
    arena_match.finished_at = 0;
    arena_match.bump = ctx.bumps.arena_match;

    msg!(
        "Created Cryptoverse ArenaMatch ({:?}) by {}",
        mode,
        arena_match.player_one
    );
    Ok(())
}
