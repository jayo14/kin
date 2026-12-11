use anchor_lang::prelude::*;

/// Every way a Kin instruction can be refused.
///
/// Messages are written for people, so the web app can show them as-is
/// instead of a raw program error.
#[error_code]
pub enum KinError {
    #[msg("The heir must be a real wallet and cannot be the owner.")]
    InvalidHeir,
    #[msg("Verifiers must be 3 different wallets (none the owner or heir), or all empty.")]
    InvalidVerifiers,
    #[msg("Check-in and waiting periods must each be at least 30 seconds.")]
    PeriodTooShort,
    #[msg("The fallback wait must be longer than the waiting period.")]
    FallbackTooShort,
    #[msg("The amount must be greater than zero.")]
    ZeroAmount,
    #[msg("That would take the plan below its rent reserve.")]
    InsufficientFunds,
    #[msg("Only the plan's owner can do this.")]
    NotOwner,
    #[msg("Only the plan's heir can do this.")]
    NotHeir,
    #[msg("Only one of the plan's verifiers can do this.")]
    NotVerifier,
    #[msg("The owner has checked in recently; the check-in period has not passed yet.")]
    CheckInPeriodNotOver,
    #[msg("There is no money saved in this plan.")]
    NothingSaved,
    #[msg("A claim is already pending.")]
    ClaimAlreadyPending,
    #[msg("There is no pending claim.")]
    NoClaimPending,
    #[msg("This claim was cancelled or replaced; refresh and try again.")]
    ClaimIdMismatch,
    #[msg("This verifier has already confirmed the claim.")]
    AlreadyConfirmed,
    #[msg("The waiting period after the claim request has not passed yet.")]
    WaitingPeriodNotOver,
    #[msg("Two verifier confirmations are needed, or the heir must wait for the fallback period.")]
    NotEnoughConfirmations,
    #[msg("A number overflowed.")]
    Overflow,
}
