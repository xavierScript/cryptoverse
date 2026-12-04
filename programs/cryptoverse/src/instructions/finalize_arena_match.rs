use anchor_lang::prelude::*;
use ephemeral_rollups_sdk::anchor::commit;
use ephemeral_rollups_sdk::ephem::{FoldableIntentBuilder, MagicIntentBundleBuilder};

use crate::constants::MATCH_SEED;
use crate::error::CryptoverseError;
use crate::instructions::submit_arena_answer::resolve_winner;
use crate::state::{ArenaMatch, MatchStatus};

/// Finalizes the ArenaMatch inside MagicBlock ER, flushes account mutations,
/// and commits + undelegates the account back to Solana Devnet L1.
#[commit]
#[derive(Accounts)]
pub struct FinalizeArenaMatch<'info> {
    #[account(mut)]
    pub payer: Signer<'info>,

    #[account(
        mut,
        seeds = [MATCH_SEED, arena_match.match_id.as_ref()],
        bump = arena_match.bump
    )]
    pub arena_match: Account<'info, ArenaMatch>,
}

pub fn handle_finalize_arena_match(ctx: Context<FinalizeArenaMatch>) -> Result<()> {
    let payer_key = ctx.accounts.payer.key();
    let arena_match = &mut ctx.accounts.arena_match;

    let is_authorized = payer_key == arena_match.player_one
        || (arena_match.p1_session_key != Pubkey::default()
            && payer_key == arena_match.p1_session_key)
        || (arena_match.player_two != Pubkey::default()
            && (payer_key == arena_match.player_two
                || (arena_match.p2_session_key != Pubkey::default()
                    && payer_key == arena_match.p2_session_key)));

    require!(is_authorized, CryptoverseError::UnauthorizedPlayer);

    if arena_match.status != MatchStatus::Finished {
        arena_match.status = MatchStatus::Finished;
        arena_match.finished_at = Clock::get()?.unix_timestamp;
        arena_match.winner = resolve_winner(arena_match);
    }

    // Flush Anchor mutations into the raw account data buffer prior to ER commit & undelegate
    ctx.accounts.arena_match.exit(&crate::ID)?;

    MagicIntentBundleBuilder::new(
        ctx.accounts.payer.to_account_info(),
        ctx.accounts.magic_context.to_account_info(),
        ctx.accounts.magic_program.to_account_info(),
    )
    .commit_and_undelegate(&[ctx.accounts.arena_match.to_account_info()])
    .build_and_invoke()?;

    msg!("ArenaMatch finalized, committed, and undelegated back to Solana L1");
    Ok(())
}
