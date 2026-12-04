use anchor_lang::prelude::*;

#[error_code]
pub enum CryptoverseError {
    #[msg("World ID must be between 1 and 12")]
    InvalidWorldId,
    #[msg("Arena match is not waiting for a second player")]
    MatchNotWaiting,
    #[msg("Arena match is not currently active")]
    MatchNotActive,
    #[msg("Arena match has not finished yet")]
    MatchNotFinished,
    #[msg("Arena result has already been settled for this player")]
    MatchAlreadySettled,
    #[msg("Signer is not an authorized player or session key for this match")]
    UnauthorizedPlayer,
    #[msg("Player cannot join their own PvP arena match")]
    CannotJoinOwnMatch,
    #[msg("Submitted round does not match player's next expected round")]
    InvalidRound,
    #[msg("Player has already completed all rounds in this match")]
    AlreadyCompletedAllRounds,
    #[msg("Only the match creator can delegate or finalize before completion")]
    UnauthorizedMatchCreator,
    #[msg("Arithmetic overflow")]
    MathOverflow,
}
