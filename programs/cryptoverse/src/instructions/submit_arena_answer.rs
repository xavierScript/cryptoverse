use anchor_lang::prelude::*;

use crate::constants::{ARENA_ROUNDS, DAMAGE_PER_HIT, MATCH_SEED};
use crate::error::CryptoverseError;
use crate::state::{ArenaMatch, MatchMode, MatchStatus};

/// Executed directly on MagicBlock Ephemeral Rollups (~10-50ms, gasless).
/// Accepts either the player's main wallet or their match-scoped ephemeral `session_key`.
#[derive(Accounts)]
pub struct SubmitArenaAnswer<'info> {
    pub signer: Signer<'info>,

    #[account(
        mut,
        seeds = [MATCH_SEED, arena_match.match_id.as_ref()],
        bump = arena_match.bump
    )]
    pub arena_match: Account<'info, ArenaMatch>,
}

pub fn handle_submit_arena_answer(
    ctx: Context<SubmitArenaAnswer>,
    round_index: u8,
    is_correct: bool,
    response_ms: u16,
) -> Result<()> {
    let arena_match = &mut ctx.accounts.arena_match;

    require!(
        arena_match.status == MatchStatus::Active,
        CryptoverseError::MatchNotActive
    );

    let signer_key = ctx.accounts.signer.key();
    let is_p1 = signer_key == arena_match.player_one
        || (arena_match.p1_session_key != Pubkey::default()
            && signer_key == arena_match.p1_session_key);
    let is_p2 = arena_match.mode == MatchMode::PvpDuel
        && (signer_key == arena_match.player_two
            || (arena_match.p2_session_key != Pubkey::default()
                && signer_key == arena_match.p2_session_key));

    require!(is_p1 || is_p2, CryptoverseError::UnauthorizedPlayer);

    // Compute deterministic speed + streak score for correct answers
    let speed_bonus: u32 = if is_correct {
        let clamped_ms = response_ms.min(10_000) as u32;
        (10_000 - clamped_ms) / 100 // up to +100 speed bonus
    } else {
        0
    };

    if is_p1 {
        require!(
            arena_match.p1_round < ARENA_ROUNDS,
            CryptoverseError::AlreadyCompletedAllRounds
        );
        require!(
            round_index == arena_match.p1_round,
            CryptoverseError::InvalidRound
        );

        if is_correct {
            arena_match.p1_streak = arena_match.p1_streak.saturating_add(1);
            let streak_bonus = (arena_match.p1_streak as u32).saturating_mul(25);
            let gained = 100u32
                .checked_add(speed_bonus)
                .and_then(|v| v.checked_add(streak_bonus))
                .ok_or(CryptoverseError::MathOverflow)?;
            arena_match.p1_score = arena_match
                .p1_score
                .checked_add(gained)
                .ok_or(CryptoverseError::MathOverflow)?;
            arena_match.p2_hp = arena_match.p2_hp.saturating_sub(DAMAGE_PER_HIT);
        } else {
            arena_match.p1_streak = 0;
            arena_match.p1_hp = arena_match.p1_hp.saturating_sub(DAMAGE_PER_HIT);
        }

        arena_match.p1_round = arena_match.p1_round.saturating_add(1);
    } else {
        require!(
            arena_match.p2_round < ARENA_ROUNDS,
            CryptoverseError::AlreadyCompletedAllRounds
        );
        require!(
            round_index == arena_match.p2_round,
            CryptoverseError::InvalidRound
        );

        if is_correct {
            arena_match.p2_streak = arena_match.p2_streak.saturating_add(1);
            let streak_bonus = (arena_match.p2_streak as u32).saturating_mul(25);
            let gained = 100u32
                .checked_add(speed_bonus)
                .and_then(|v| v.checked_add(streak_bonus))
                .ok_or(CryptoverseError::MathOverflow)?;
            arena_match.p2_score = arena_match
                .p2_score
                .checked_add(gained)
                .ok_or(CryptoverseError::MathOverflow)?;
            arena_match.p1_hp = arena_match.p1_hp.saturating_sub(DAMAGE_PER_HIT);
        } else {
            arena_match.p2_streak = 0;
            arena_match.p2_hp = arena_match.p2_hp.saturating_sub(DAMAGE_PER_HIT);
        }

        arena_match.p2_round = arena_match.p2_round.saturating_add(1);
    }

    // Check if the match has reached a natural finish condition
    let should_finish = match arena_match.mode {
        MatchMode::SoloBlitz => {
            arena_match.p1_round >= ARENA_ROUNDS
                || arena_match.p1_hp == 0
                || arena_match.p2_hp == 0
        }
        MatchMode::PvpDuel => {
            (arena_match.p1_round >= ARENA_ROUNDS && arena_match.p2_round >= ARENA_ROUNDS)
                || arena_match.p1_hp == 0
                || arena_match.p2_hp == 0
        }
    };

    if should_finish {
        arena_match.status = MatchStatus::Finished;
        arena_match.finished_at = Clock::get()?.unix_timestamp;
        arena_match.winner = resolve_winner(arena_match);
    }

    msg!(
        "Arena round {} submitted (p1_score={}, p2_score={}, p1_hp={}, p2_hp={})",
        round_index,
        arena_match.p1_score,
        arena_match.p2_score,
        arena_match.p1_hp,
        arena_match.p2_hp
    );
    Ok(())
}

pub fn resolve_winner(arena_match: &ArenaMatch) -> Pubkey {
    match arena_match.mode {
        MatchMode::SoloBlitz => {
            if arena_match.p1_hp > 0 && arena_match.p1_score >= 300 {
                arena_match.player_one
            } else {
                Pubkey::default()
            }
        }
        MatchMode::PvpDuel => {
            if arena_match.p1_hp == 0 && arena_match.p2_hp > 0 {
                arena_match.player_two
            } else if arena_match.p2_hp == 0 && arena_match.p1_hp > 0 {
                arena_match.player_one
            } else if arena_match.p1_score > arena_match.p2_score {
                arena_match.player_one
            } else if arena_match.p2_score > arena_match.p1_score {
                arena_match.player_two
            } else {
                Pubkey::default() // tie
            }
        }
    }
}
