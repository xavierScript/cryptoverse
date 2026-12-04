use anchor_lang::prelude::*;

use crate::constants::{ARENA_PARTICIPATION_XP, ARENA_WIN_XP, MATCH_SEED, PLAYER_SEED};
use crate::error::CryptoverseError;
use crate::state::{ArenaMatch, MatchStatus, PlayerProfile};

/// Runs on Solana Devnet L1 after the ArenaMatch has been committed & undelegated from ER.
/// Permanently updates the player's on-chain `PlayerProfile` with wins, best score, and XP.
#[derive(Accounts)]
pub struct SettlePlayerArena<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,

    #[account(
        mut,
        seeds = [PLAYER_SEED, authority.key().as_ref()],
        bump = player_profile.bump,
        has_one = authority
    )]
    pub player_profile: Account<'info, PlayerProfile>,

    #[account(
        mut,
        seeds = [MATCH_SEED, arena_match.match_id.as_ref()],
        bump = arena_match.bump
    )]
    pub arena_match: Account<'info, ArenaMatch>,
}

pub fn handle_settle_player_arena(ctx: Context<SettlePlayerArena>) -> Result<()> {
    let authority_key = ctx.accounts.authority.key();
    let arena_match = &mut ctx.accounts.arena_match;

    require!(
        arena_match.status == MatchStatus::Finished,
        CryptoverseError::MatchNotFinished
    );

    let player_score: u32;
    if authority_key == arena_match.player_one {
        require!(!arena_match.p1_settled, CryptoverseError::MatchAlreadySettled);
        arena_match.p1_settled = true;
        player_score = arena_match.p1_score;
    } else if authority_key == arena_match.player_two {
        require!(!arena_match.p2_settled, CryptoverseError::MatchAlreadySettled);
        arena_match.p2_settled = true;
        player_score = arena_match.p2_score;
    } else {
        return err!(CryptoverseError::UnauthorizedPlayer);
    }

    let profile = &mut ctx.accounts.player_profile;
    let is_winner = arena_match.winner == authority_key;

    profile.arena_games = profile
        .arena_games
        .checked_add(1)
        .ok_or(CryptoverseError::MathOverflow)?;

    if is_winner {
        profile.arena_wins = profile
            .arena_wins
            .checked_add(1)
            .ok_or(CryptoverseError::MathOverflow)?;
    }

    if player_score > profile.best_arena_score {
        profile.best_arena_score = player_score;
    }

    let xp_reward = if is_winner {
        ARENA_WIN_XP
    } else {
        ARENA_PARTICIPATION_XP
    };
    profile.onchain_xp = profile
        .onchain_xp
        .checked_add(xp_reward)
        .ok_or(CryptoverseError::MathOverflow)?;
    profile.last_updated = Clock::get()?.unix_timestamp;

    msg!(
        "Settled ArenaMatch for {} (winner={}, score={}, total_xp={})",
        authority_key,
        is_winner,
        player_score,
        profile.onchain_xp
    );
    Ok(())
}
