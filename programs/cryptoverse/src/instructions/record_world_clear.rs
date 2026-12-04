use anchor_lang::prelude::*;

use crate::constants::{MAX_WORLDS, PLAYER_SEED, WORLD_CLEAR_XP};
use crate::error::CryptoverseError;
use crate::state::PlayerProfile;

#[derive(Accounts)]
pub struct RecordWorldClear<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,

    #[account(
        mut,
        seeds = [PLAYER_SEED, authority.key().as_ref()],
        bump = player_profile.bump,
        has_one = authority
    )]
    pub player_profile: Account<'info, PlayerProfile>,
}

pub fn handle_record_world_clear(
    ctx: Context<RecordWorldClear>,
    world_id: u8,
) -> Result<()> {
    require!(
        (1..=MAX_WORLDS).contains(&world_id),
        CryptoverseError::InvalidWorldId
    );

    let profile = &mut ctx.accounts.player_profile;
    let bit = PlayerProfile::world_bit(world_id);
    let already_cleared = (profile.completed_worlds_mask & bit) != 0;

    if !already_cleared {
        profile.completed_worlds_mask |= bit;
        profile.equipped_gear_mask |= bit;
        profile.onchain_xp = profile
            .onchain_xp
            .checked_add(WORLD_CLEAR_XP)
            .ok_or(CryptoverseError::MathOverflow)?;
    }

    profile.last_updated = Clock::get()?.unix_timestamp;

    msg!(
        "Recorded world {} mastery for {} (mask={:#06x}, xp={})",
        world_id,
        profile.authority,
        profile.completed_worlds_mask,
        profile.onchain_xp
    );
    Ok(())
}
