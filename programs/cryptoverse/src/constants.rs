use anchor_lang::prelude::*;

#[constant]
pub const PLAYER_SEED: &[u8] = b"player";

#[constant]
pub const MATCH_SEED: &[u8] = b"match";

#[constant]
pub const MAX_WORLDS: u8 = 12;

#[constant]
pub const ARENA_ROUNDS: u8 = 5;

#[constant]
pub const BASE_HP: u8 = 100;

#[constant]
pub const DAMAGE_PER_HIT: u8 = 20;

#[constant]
pub const WORLD_CLEAR_XP: u64 = 250;

#[constant]
pub const ARENA_WIN_XP: u64 = 150;

#[constant]
pub const ARENA_PARTICIPATION_XP: u64 = 50;
