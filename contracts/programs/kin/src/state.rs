use anchor_lang::prelude::*;

use crate::errors::KinError;

/// Seed prefix for the plan PDA: `["plan", owner]`.
pub const PLAN_SEED: &[u8] = b"plan";
/// Shortest allowed check-in and waiting period, in seconds.
pub const MIN_PERIOD: i64 = 30;
/// Verifier confirmations needed before the waiting period can release.
pub const REQUIRED_CONFIRMATIONS: u8 = 2;

/// One plan per owner. The account itself holds the saved SOL.
///
/// A verifier slot equal to `Pubkey::default()` means "none".
#[account]
#[derive(InitSpace, Debug, PartialEq)]
pub struct Plan {
    pub owner: Pubkey,
    pub heir: Pubkey,
    /// All default = no verifiers.
    pub verifiers: [Pubkey; 3],
    pub check_in_period: i64,
    pub grace_period: i64,
    pub fallback_wait: i64,
    pub last_check_in: i64,
    /// 0 = no claim.
    pub claim_requested_at: i64,
    /// Increases on every request and cancel.
    pub claim_id: u32,
    pub confirmed: [bool; 3],
    pub bump: u8,
}

impl Plan {
    pub fn has_verifiers(&self) -> bool {
        self.verifiers.iter().any(|v| *v != Pubkey::default())
    }

    pub fn claim_pending(&self) -> bool {
        self.claim_requested_at != 0
    }

    pub fn confirmations(&self) -> u8 {
        self.confirmed.iter().filter(|c| **c).count() as u8
    }

    pub fn verifier_index(&self, key: &Pubkey) -> Option<usize> {
        if *key == Pubkey::default() {
            return None;
        }
        self.verifiers.iter().position(|v| v == key)
    }

    /// When the heir may first request a claim.
    pub fn claim_opens_at(&self) -> Result<i64> {
        checked(self.last_check_in, self.check_in_period)
    }

    /// When a pending claim can complete with enough confirmations
    /// (or on its own, for a plan with no verifiers).
    pub fn release_at(&self) -> Result<i64> {
        checked(self.claim_requested_at, self.grace_period)
    }

    /// When a pending claim can complete with no confirmations.
    pub fn fallback_at(&self) -> Result<i64> {
        checked(self.claim_requested_at, self.fallback_wait)
    }

    /// Records any owner action: resets the check-in timer and cancels a
    /// pending claim together with its confirmations.
    /// Returns `Some(cancelled_claim_id)` when a claim was cancelled.
    pub fn record_owner_action(&mut self, now: i64) -> Result<Option<u32>> {
        self.last_check_in = now;
        if !self.claim_pending() {
            return Ok(None);
        }
        let cancelled = self.claim_id;
        self.claim_requested_at = 0;
        self.confirmed = [false; 3];
        self.claim_id = self.claim_id.checked_add(1).ok_or(KinError::Overflow)?;
        Ok(Some(cancelled))
    }

    /// The heir may request a claim: owner silent, money saved, none pending.
    pub fn check_can_request(&self, now: i64, saved_lamports: u64) -> Result<()> {
        require!(!self.claim_pending(), KinError::ClaimAlreadyPending);
        require!(
            now >= self.claim_opens_at()?,
            KinError::CheckInPeriodNotOver
        );
        require!(saved_lamports > 0, KinError::NothingSaved);
        Ok(())
    }

    /// The release rule.
    ///
    /// * Verifiers set: (`now >= t + grace` and confirmations >= 2) or `now >= t + fallback`.
    /// * No verifiers: `now >= t + grace`.
    pub fn check_can_release(&self, now: i64) -> Result<()> {
        require!(self.claim_pending(), KinError::NoClaimPending);
        require!(now >= self.release_at()?, KinError::WaitingPeriodNotOver);
        if !self.has_verifiers() {
            return Ok(());
        }
        if self.confirmations() >= REQUIRED_CONFIRMATIONS || now >= self.fallback_at()? {
            return Ok(());
        }
        err!(KinError::NotEnoughConfirmations)
    }
}

fn checked(a: i64, b: i64) -> Result<i64> {
    a.checked_add(b).ok_or_else(|| error!(KinError::Overflow))
}

/// Heir is set and not the owner. Verifiers are 3 distinct wallets, none the
/// owner or heir, or all empty.
pub fn validate_people(owner: &Pubkey, heir: &Pubkey, verifiers: &[Pubkey; 3]) -> Result<()> {
    require!(
        *heir != Pubkey::default() && heir != owner,
        KinError::InvalidHeir
    );
    let empty = verifiers
        .iter()
        .filter(|v| **v == Pubkey::default())
        .count();
    if empty == 3 {
        return Ok(());
    }
    require!(empty == 0, KinError::InvalidVerifiers);
    for (i, v) in verifiers.iter().enumerate() {
        require!(v != owner && v != heir, KinError::InvalidVerifiers);
        require!(!verifiers[i + 1..].contains(v), KinError::InvalidVerifiers);
    }
    Ok(())
}

/// Check-in and waiting periods are at least 30 s; fallback is longer than
/// the waiting period.
pub fn validate_timers(check_in: i64, grace: i64, fallback: i64) -> Result<()> {
    require!(
        check_in >= MIN_PERIOD && grace >= MIN_PERIOD,
        KinError::PeriodTooShort
    );
    require!(fallback > grace, KinError::FallbackTooShort);
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::errors::KinError;

    fn key(n: u8) -> Pubkey {
        Pubkey::new_from_array([n; 32])
    }

    fn plan(verifiers: [Pubkey; 3]) -> Plan {
        Plan {
            owner: key(1),
            heir: key(2),
            verifiers,
            check_in_period: 60,
            grace_period: 60,
            fallback_wait: 180,
            last_check_in: 1_000,
            claim_requested_at: 0,
            claim_id: 0,
            confirmed: [false; 3],
            bump: 255,
        }
    }

    fn with_verifiers() -> Plan {
        plan([key(3), key(4), key(5)])
    }

    fn none() -> [Pubkey; 3] {
        [Pubkey::default(); 3]
    }

    fn is(err: Error, expected: KinError) -> bool {
        err == expected.into()
    }

    #[test]
    fn people_validation() {
        let (o, h) = (key(1), key(2));
        assert!(validate_people(&o, &h, &none()).is_ok());
        assert!(validate_people(&o, &h, &[key(3), key(4), key(5)]).is_ok());
        assert!(is(
            validate_people(&o, &Pubkey::default(), &none()).unwrap_err(),
            KinError::InvalidHeir
        ));
        assert!(is(
            validate_people(&o, &o, &none()).unwrap_err(),
            KinError::InvalidHeir
        ));
        for bad in [
            [key(3), key(4), Pubkey::default()],
            [key(3), key(3), key(5)],
            [key(3), key(4), key(3)],
            [o, key(4), key(5)],
            [key(3), h, key(5)],
        ] {
            assert!(is(
                validate_people(&o, &h, &bad).unwrap_err(),
                KinError::InvalidVerifiers
            ));
        }
    }

    #[test]
    fn timer_validation() {
        assert!(validate_timers(60, 60, 180).is_ok());
        assert!(validate_timers(30, 30, 31).is_ok());
        assert!(is(
            validate_timers(29, 60, 180).unwrap_err(),
            KinError::PeriodTooShort
        ));
        assert!(is(
            validate_timers(60, 29, 180).unwrap_err(),
            KinError::PeriodTooShort
        ));
        assert!(is(
            validate_timers(60, 60, 60).unwrap_err(),
            KinError::FallbackTooShort
        ));
        assert!(is(
            validate_timers(60, 60, 59).unwrap_err(),
            KinError::FallbackTooShort
        ));
    }

    #[test]
    fn early_request_is_rejected() {
        let p = with_verifiers();
        assert!(is(
            p.check_can_request(1_059, 1).unwrap_err(),
            KinError::CheckInPeriodNotOver
        ));
        assert!(p.check_can_request(1_060, 1).is_ok());
        assert!(is(
            p.check_can_request(1_060, 0).unwrap_err(),
            KinError::NothingSaved
        ));
    }

    #[test]
    fn request_while_pending_is_rejected() {
        let mut p = with_verifiers();
        p.claim_requested_at = 1_100;
        assert!(is(
            p.check_can_request(2_000, 1).unwrap_err(),
            KinError::ClaimAlreadyPending
        ));
    }

    #[test]
    fn owner_action_cancels_claim_and_confirmations() {
        let mut p = with_verifiers();
        assert_eq!(p.record_owner_action(1_010).unwrap(), None);
        assert_eq!(p.claim_id, 0);
        p.claim_requested_at = 1_100;
        p.claim_id = 1;
        p.confirmed = [true, true, false];
        assert_eq!(p.record_owner_action(1_200).unwrap(), Some(1));
        assert_eq!(p.claim_requested_at, 0);
        assert_eq!(p.confirmed, [false; 3]);
        assert_eq!(p.claim_id, 2);
        assert_eq!(p.last_check_in, 1_200);
    }

    #[test]
    fn release_rule_with_verifiers() {
        let mut p = with_verifiers();
        assert!(is(
            p.check_can_release(5_000).unwrap_err(),
            KinError::NoClaimPending
        ));
        p.claim_requested_at = 2_000;
        // Two confirmations still wait for the waiting period.
        p.confirmed = [true, true, false];
        assert!(is(
            p.check_can_release(2_059).unwrap_err(),
            KinError::WaitingPeriodNotOver
        ));
        assert!(p.check_can_release(2_060).is_ok());
        // One confirmation is not enough before the fallback wait.
        p.confirmed = [true, false, false];
        assert!(is(
            p.check_can_release(2_060).unwrap_err(),
            KinError::NotEnoughConfirmations
        ));
        assert!(is(
            p.check_can_release(2_179).unwrap_err(),
            KinError::NotEnoughConfirmations
        ));
        // Fallback releases with no confirmations.
        p.confirmed = [false; 3];
        assert!(p.check_can_release(2_180).is_ok());
    }

    #[test]
    fn release_rule_without_verifiers() {
        let mut p = plan(none());
        p.claim_requested_at = 2_000;
        assert!(is(
            p.check_can_release(2_059).unwrap_err(),
            KinError::WaitingPeriodNotOver
        ));
        assert!(p.check_can_release(2_060).is_ok());
    }

    #[test]
    fn verifier_lookup_ignores_empty_slots() {
        let p = plan(none());
        assert_eq!(p.verifier_index(&Pubkey::default()), None);
        let p = with_verifiers();
        assert_eq!(p.verifier_index(&key(4)), Some(1));
        assert_eq!(p.verifier_index(&key(9)), None);
    }

    #[test]
    fn deadlines_overflow_safely() {
        let mut p = with_verifiers();
        p.last_check_in = i64::MAX;
        assert!(is(p.claim_opens_at().unwrap_err(), KinError::Overflow));
    }

    #[test]
    fn space_matches_spec() {
        assert_eq!(Plan::INIT_SPACE, 32 + 32 + 96 + 8 * 5 + 4 + 3 + 1);
    }
}
