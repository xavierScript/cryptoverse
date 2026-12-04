use anchor_lang::prelude::*;

use crate::constants::PLAYER_SEED;
use crate::state::PlayerProfile;

#[derive(Accounts)]
pub struct InitializePlayer<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,

    #[account(
        init,
        payer = authority,
        space = 8 + PlayerProfile::INIT_SPACE,
        seeds = [PLAYER_SEED, authority.key().as_ref()],
        bump
    )]
    pub player_profile: Account<'info, PlayerProfile>,

    pub system_program: Program<'info, System>,
}

pub fn handle_initialize_player(ctx: Context<InitializePlayer>) -> Result<()> {
    let profile = &mut ctx.accounts.player_profile;
    profile.authority = ctx.accounts.authority.key();
    profile.completed_worlds_mask = 0;
    profile.equipped_gear_mask = 0;
    profile.arena_wins = 0;
    profile.arena_games = 0;
    profile.best_arena_score = 0;
    profile.onchain_xp = 0;
    profile.last_updated = Clock::get()?.unix_timestamp;
    profile.bump = ctx.bumps.player_profile;

    msg!("Cryptoverse player profile initialized for {}", profile.authority);
    Ok(())
}
