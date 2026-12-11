use anchor_lang::prelude::*;

/// A plan was created.
#[event]
pub struct PlanCreated {
    pub owner: Pubkey,
    pub plan: Pubkey,
    pub heir: Pubkey,
    pub verifiers: [Pubkey; 3],
    pub check_in_period: i64,
    pub grace_period: i64,
    pub fallback_wait: i64,
    pub timestamp: i64,
}

/// SOL was saved into a plan. Counts as a check-in.
#[event]
pub struct Deposited {
    pub owner: Pubkey,
    pub amount: u64,
    pub balance: u64,
    pub cancelled_claim: bool,
    pub timestamp: i64,
}

/// SOL was taken back out of a plan. Counts as a check-in.
#[event]
pub struct Withdrawn {
    pub owner: Pubkey,
    pub amount: u64,
    pub balance: u64,
    pub cancelled_claim: bool,
    pub timestamp: i64,
}

/// The owner checked in, resetting the timer.
#[event]
pub struct CheckedIn {
    pub owner: Pubkey,
    pub cancelled_claim: bool,
    pub next_deadline: i64,
    pub timestamp: i64,
}

/// The heir and verifiers were replaced. Counts as a check-in.
#[event]
pub struct PeopleUpdated {
    pub owner: Pubkey,
    pub heir: Pubkey,
    pub verifiers: [Pubkey; 3],
    pub cancelled_claim: bool,
    pub timestamp: i64,
}

/// A pending claim was cancelled by an owner action.
#[event]
pub struct ClaimCancelled {
    pub owner: Pubkey,
    pub claim_id: u32,
    pub timestamp: i64,
}

/// The heir requested the money, starting the waiting period.
#[event]
pub struct ClaimRequested {
    pub owner: Pubkey,
    pub heir: Pubkey,
    pub claim_id: u32,
    pub release_at: i64,
    pub fallback_at: i64,
    pub timestamp: i64,
}

/// A verifier confirmed the pending claim.
#[event]
pub struct ClaimConfirmed {
    pub owner: Pubkey,
    pub verifier: Pubkey,
    pub claim_id: u32,
    pub confirmations: u8,
    pub timestamp: i64,
}

/// The heir completed the claim and received everything.
#[event]
pub struct Claimed {
    pub owner: Pubkey,
    pub heir: Pubkey,
    pub claim_id: u32,
    pub amount: u64,
    pub timestamp: i64,
}

/// The owner closed the plan and took everything back.
#[event]
pub struct PlanClosed {
    pub owner: Pubkey,
    pub amount: u64,
    pub timestamp: i64,
}
