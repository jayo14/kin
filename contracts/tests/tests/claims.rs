//! The release rule: claim requests, owner cancels, verifier confirmations
//! and finalising. Maps to the PRD acceptance tests.

use kin_tests::*;
use solana_signer::Signer;

fn funded(with_verifiers: bool) -> World {
    let mut w = World::new();
    assert_ok(w.create_demo_plan(with_verifiers));
    assert_ok(w.deposit(2 * SOL));
    w
}

/// Acceptance: a claim before the check-in period ends is rejected.
#[test]
fn early_claim_is_rejected() {
    let mut w = funded(true);
    w.advance(59);
    assert_kin_err(w.request_claim(), KinError::CheckInPeriodNotOver);
    w.advance(1);
    assert_ok(w.request_claim());
    let plan = w.plan().unwrap();
    assert_eq!(plan.claim_requested_at, w.now());
    assert_eq!(plan.claim_id, 1);
}

#[test]
fn only_the_heir_can_request() {
    let mut w = funded(true);
    w.advance(60);
    let stranger = w.stranger.insecure_clone();
    let plan = w.plan_key();
    let ix = World::request_claim_ix(&stranger.pubkey(), plan);
    assert_kin_err(w.send(ix, &stranger), KinError::NotHeir);
}

#[test]
fn claim_needs_money_saved() {
    let mut w = World::new();
    assert_ok(w.create_demo_plan(false));
    w.advance(60);
    assert_kin_err(w.request_claim(), KinError::NothingSaved);
}

#[test]
fn second_request_while_pending_is_rejected() {
    let mut w = funded(true);
    w.advance(60);
    assert_ok(w.request_claim());
    assert_kin_err(w.request_claim(), KinError::ClaimAlreadyPending);
}

/// Acceptance: check-in cancels a pending claim and old confirmations.
#[test]
fn check_in_cancels_claim_and_confirmations() {
    let mut w = funded(true);
    w.advance(60);
    assert_ok(w.request_claim());
    assert_ok(w.confirm(0, 1));
    assert_ok(w.confirm(1, 1));
    assert_eq!(w.plan().unwrap().confirmed, [true, true, false]);

    assert_ok(w.check_in());
    let plan = w.plan().unwrap();
    assert_eq!(plan.claim_requested_at, 0);
    assert_eq!(plan.confirmed, [false; 3]);
    assert_eq!(plan.claim_id, 2);

    // The old claim can no longer be finalised or confirmed.
    w.advance(500);
    assert_kin_err(w.finalize(), KinError::NoClaimPending);
    assert_kin_err(w.confirm(2, 1), KinError::NoClaimPending);

    // A new request gets a new ID, and stale confirmations are refused.
    assert_ok(w.request_claim());
    assert_eq!(w.plan().unwrap().claim_id, 3);
    assert_kin_err(w.confirm(0, 1), KinError::ClaimIdMismatch);
    assert_ok(w.confirm(0, 3));
}

#[test]
fn every_owner_action_cancels_a_claim() {
    let owner_actions: Vec<fn(&mut World)> = vec![
        |w| assert_ok(w.deposit(1)),
        |w| assert_ok(w.withdraw(1)),
        |w| assert_ok(w.check_in()),
        |w| {
            let owner = w.owner.insecure_clone();
            let ix = World::update_people_ix(&owner.pubkey(), w.heir.pubkey(), w.verifier_keys());
            assert_ok(w.send(ix, &owner));
        },
    ];
    for action in owner_actions {
        let mut w = funded(true);
        w.advance(60);
        assert_ok(w.request_claim());
        action(&mut w);
        assert_eq!(w.plan().unwrap().claim_requested_at, 0);
        w.advance(1_000);
        assert_kin_err(w.finalize(), KinError::NoClaimPending);
    }
}

#[test]
fn owner_can_close_during_a_claim() {
    let mut w = funded(true);
    w.advance(60);
    assert_ok(w.request_claim());
    let owner = w.owner.insecure_clone();
    assert_ok(w.send(World::close_plan_ix(&owner.pubkey()), &owner));
    assert!(w.plan().is_none());
}

/// Acceptance: one confirmation is not enough before the fallback wait.
#[test]
fn one_confirmation_is_not_enough() {
    let mut w = funded(true);
    w.advance(60);
    assert_ok(w.request_claim());
    assert_ok(w.confirm(0, 1));
    w.advance(60);
    assert_kin_err(w.finalize(), KinError::NotEnoughConfirmations);
    w.advance(119); // 179 s after the request
    assert_kin_err(w.finalize(), KinError::NotEnoughConfirmations);
}

/// Acceptance: two confirmations still wait for the waiting period.
#[test]
fn two_confirmations_still_wait() {
    let mut w = funded(true);
    w.advance(60);
    assert_ok(w.request_claim());
    assert_ok(w.confirm(0, 1));
    assert_ok(w.confirm(2, 1));
    w.advance(59);
    assert_kin_err(w.finalize(), KinError::WaitingPeriodNotOver);
    w.advance(1);
    let heir_before = w.balance(&w.heir.pubkey());
    let total = w.balance(&w.plan_key());
    assert_ok(w.finalize());
    assert_eq!(w.balance(&w.heir.pubkey()), heir_before + total - 5_000);
    assert!(w.plan().is_none());
}

/// Acceptance: fallback releases with no confirmations.
#[test]
fn fallback_releases_without_confirmations() {
    let mut w = funded(true);
    w.advance(60);
    assert_ok(w.request_claim());
    w.advance(179);
    assert_kin_err(w.finalize(), KinError::NotEnoughConfirmations);
    w.advance(1);
    assert_ok(w.finalize());
}

#[test]
fn no_verifiers_releases_after_waiting_period() {
    let mut w = funded(false);
    w.advance(60);
    assert_ok(w.request_claim());
    w.advance(59);
    assert_kin_err(w.finalize(), KinError::WaitingPeriodNotOver);
    w.advance(1);
    assert_ok(w.finalize());
}

/// Acceptance: only the heir can finalise, and only once.
#[test]
fn only_heir_finalises_once() {
    let mut w = funded(false);
    w.advance(60);
    assert_ok(w.request_claim());
    w.advance(60);

    let plan = w.plan_key();
    for kp in [w.owner.insecure_clone(), w.stranger.insecure_clone()] {
        let ix = World::finalize_claim_ix(&kp.pubkey(), plan);
        assert_kin_err(w.send(ix, &kp), KinError::NotHeir);
    }

    assert_ok(w.finalize());
    let second = w.finalize();
    assert_eq!(error_code(&second), Some(ANCHOR_ACCOUNT_NOT_INITIALIZED));
}

#[test]
fn verifier_rules() {
    let mut w = funded(true);
    // Nothing to confirm yet.
    assert_kin_err(w.confirm(0, 0), KinError::NoClaimPending);
    w.advance(60);
    assert_ok(w.request_claim());
    // Strangers, the heir and the owner are not verifiers.
    let plan = w.plan_key();
    for kp in [
        w.stranger.insecure_clone(),
        w.heir.insecure_clone(),
        w.owner.insecure_clone(),
    ] {
        let ix = World::confirm_ix(&kp.pubkey(), plan, 1);
        assert_kin_err(w.send(ix, &kp), KinError::NotVerifier);
    }
    // One confirmation each.
    assert_ok(w.confirm(1, 1));
    assert_kin_err(w.confirm(1, 1), KinError::AlreadyConfirmed);
    // Confirming moves no money.
    let v = w.verifiers[1].pubkey();
    let before = w.balance(&v);
    assert_ok(w.confirm(2, 1));
    assert_eq!(w.balance(&v), before);
    assert_eq!(w.plan().unwrap().confirmed, [false, true, true]);
}

#[test]
fn no_verifier_plan_has_no_verifiers() {
    let mut w = funded(false);
    w.advance(60);
    assert_ok(w.request_claim());
    // The default (empty) key cannot sign, but any real key is refused.
    assert_kin_err(w.confirm(0, 1), KinError::NotVerifier);
}

#[test]
fn changing_people_resets_confirmations() {
    let mut w = funded(true);
    w.advance(60);
    assert_ok(w.request_claim());
    assert_ok(w.confirm(0, 1));
    let owner = w.owner.insecure_clone();
    let ix = World::update_people_ix(&owner.pubkey(), w.stranger.pubkey(), w.verifier_keys());
    assert_ok(w.send(ix, &owner));
    let plan = w.plan().unwrap();
    assert_eq!(plan.confirmed, [false; 3]);
    assert_eq!(plan.claim_requested_at, 0);
    // The old heir can no longer request.
    w.advance(60);
    assert_kin_err(w.request_claim(), KinError::NotHeir);
}

/// The demo: a full claim with two verifiers, as in the PRD script.
#[test]
fn full_demo_flow() {
    let mut w = funded(true);
    // Judge tries early: refused.
    assert_kin_err(w.request_claim(), KinError::CheckInPeriodNotOver);
    // Owner goes quiet; judge requests.
    w.advance(60);
    assert_ok(w.request_claim());
    // Owner checks in: claim cancelled.
    assert_ok(w.check_in());
    // Owner goes quiet again; judge requests; 2 verifiers confirm.
    w.advance(60);
    assert_ok(w.request_claim());
    let id = w.plan().unwrap().claim_id;
    assert_ok(w.confirm(0, id));
    assert_ok(w.confirm(1, id));
    w.advance(60);
    let total = w.balance(&w.plan_key());
    let before = w.balance(&w.heir.pubkey());
    assert_ok(w.finalize());
    assert_eq!(w.balance(&w.heir.pubkey()), before + total - 5_000);
}
