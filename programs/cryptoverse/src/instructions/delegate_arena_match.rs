use anchor_lang::prelude::*;
use ephemeral_rollups_sdk::anchor::delegate;
use ephemeral_rollups_sdk::cpi::DelegateConfig;

use crate::constants::MATCH_SEED;

/// Delegates an ArenaMatch PDA to MagicBlock Ephemeral Rollups so rapid
/// round submissions execute in ~10-50ms with zero wallet popups.
#[delegate]
#[derive(Accounts)]
pub struct DelegateArenaMatch<'info> {
    #[account(mut)]
    pub payer: Signer<'info>,

    /// CHECK: Validated via PDA seeds during delegation CPI
    #[account(mut, del)]
    pub arena_match: UncheckedAccount<'info>,
}

pub fn handle_delegate_arena_match(
    ctx: Context<DelegateArenaMatch>,
    match_id: [u8; 8],
) -> Result<()> {
    ctx.accounts.delegate_arena_match(
        &ctx.accounts.payer,
        &[MATCH_SEED, match_id.as_ref()],
        DelegateConfig {
            validator: ctx.remaining_accounts.first().map(|acc| acc.key()),
            ..Default::default()
        },
    )?;

    msg!("ArenaMatch PDA delegated to MagicBlock Ephemeral Rollup");
    Ok(())
}
