//! Creating plans, depositing, withdrawing, checking in, updating people
//! and closing plans.

use kin_tests::*;
use solana_address::Address;
use solana_signer::Signer;

#[test]
fn create_plan_stores_people_and_timers() {
    let mut w = World::new();
    assert_ok(w.create_demo_plan(true));
    let plan = w.plan().expect("plan exists");
    assert_eq!(plan.owner, w.owner.pubkey().to_bytes());
    assert_eq!(plan.heir, w.heir.pubkey().to_bytes());
    assert_eq!(plan.verifiers, w.verifier_keys().map(|k| k.to_bytes()));
    assert_eq!(
        (plan.check_in_period, plan.grace_period, plan.fallback_wait),
        (60, 60, 180)
    );
    assert_eq!(plan.last_check_in, w.now());
    assert_eq!(plan.claim_requested_at, 0);
    assert_eq!(plan.claim_id, 0);
    assert_eq!(plan.confirmed, [false; 3]);
    let account = w.svm.get_account(&w.plan_key()).unwrap();
    assert_eq!(account.data.len(), PLAN_SIZE);
    assert_eq!(account.owner, PROGRAM_ID);
}

#[test]
fn create_plan_twice_fails() {
    let mut w = World::new();
    assert_ok(w.create_demo_plan(false));
    assert!(w.create_demo_plan(false).is_err());
}

#[test]
fn create_plan_validates_people() {
    let mut w = World::new();
    let owner = w.owner.insecure_clone();
    let o = owner.pubkey();
    let h = w.heir.pubkey();
    let [a, b, _] = w.verifier_keys();
    let cases: Vec<(Address, [Address; 3], KinError)> = vec![
        (Address::default(), no_verifiers(), KinError::InvalidHeir),
        (o, no_verifiers(), KinError::InvalidHeir),
        (h, [a, b, Address::default()], KinError::InvalidVerifiers),
        (h, [a, a, b], KinError::InvalidVerifiers),
        (h, [a, b, o], KinError::InvalidVerifiers),
        (h, [a, b, h], KinError::InvalidVerifiers),
    ];
    for (heir, verifiers, expected) in cases {
        let ix = w.create_plan_ix(&o, heir, verifiers, (60, 60, 180));
        assert_kin_err(w.send(ix, &owner), expected);
    }
}

#[test]
fn create_plan_validates_timers() {
    let mut w = World::new();
    let owner = w.owner.insecure_clone();
    let o = owner.pubkey();
    let h = w.heir.pubkey();
    for (timers, expected) in [
        ((29, 60, 180), KinError::PeriodTooShort),
        ((60, 29, 180), KinError::PeriodTooShort),
        ((60, 60, 60), KinError::FallbackTooShort),
    ] {
        let ix = w.create_plan_ix(&o, h, no_verifiers(), timers);
        assert_kin_err(w.send(ix, &owner), expected);
    }
}

#[test]
fn deposit_and_withdraw_move_sol() {
    let mut w = World::new();
    assert_ok(w.create_demo_plan(false));
    let rent = w.svm.minimum_balance_for_rent_exemption(PLAN_SIZE);
    assert_eq!(w.balance(&w.plan_key()), rent);

    assert_ok(w.deposit(2 * SOL));
    assert_eq!(w.balance(&w.plan_key()), rent + 2 * SOL);

    let before = w.balance(&w.owner.pubkey());
    assert_ok(w.withdraw(SOL / 2));
    assert_eq!(w.balance(&w.plan_key()), rent + 3 * SOL / 2);
    // Owner gets the SOL back, minus the 5000-lamport fee.
    assert_eq!(w.balance(&w.owner.pubkey()), before + SOL / 2 - 5_000);
}

#[test]
fn zero_amounts_are_rejected() {
    let mut w = World::new();
    assert_ok(w.create_demo_plan(false));
    assert_kin_err(w.deposit(0), KinError::ZeroAmount);
    assert_kin_err(w.withdraw(0), KinError::ZeroAmount);
}

#[test]
fn withdraw_cannot_touch_rent_reserve() {
    let mut w = World::new();
    assert_ok(w.create_demo_plan(false));
    assert_ok(w.deposit(SOL));
    assert_kin_err(w.withdraw(SOL + 1), KinError::InsufficientFunds);
    assert_ok(w.withdraw(SOL));
    let rent = w.svm.minimum_balance_for_rent_exemption(PLAN_SIZE);
    assert_eq!(w.balance(&w.plan_key()), rent);
}

#[test]
fn non_owner_cannot_withdraw() {
    let mut w = World::new();
    assert_ok(w.create_demo_plan(false));
    assert_ok(w.deposit(SOL));
    let plan = w.plan_key();
    for kp in [w.heir.insecure_clone(), w.stranger.insecure_clone()] {
        let ix = World::withdraw_from_ix(&kp.pubkey(), plan, SOL);
        let result = w.send(ix, &kp);
        assert_eq!(error_code(&result), Some(ANCHOR_CONSTRAINT_SEEDS));
    }
    let rent = w.svm.minimum_balance_for_rent_exemption(PLAN_SIZE);
    assert_eq!(w.balance(&plan), rent + SOL);
}

#[test]
fn owner_actions_count_as_check_in() {
    let mut w = World::new();
    assert_ok(w.create_demo_plan(false));
    w.advance(50);
    assert_ok(w.deposit(SOL));
    assert_eq!(w.plan().unwrap().last_check_in, w.now());
    w.advance(50);
    assert_ok(w.withdraw(1));
    assert_eq!(w.plan().unwrap().last_check_in, w.now());
    w.advance(50);
    assert_ok(w.check_in());
    assert_eq!(w.plan().unwrap().last_check_in, w.now());
    w.advance(50);
    let owner = w.owner.insecure_clone();
    let ix = World::update_people_ix(&owner.pubkey(), w.heir.pubkey(), no_verifiers());
    assert_ok(w.send(ix, &owner));
    assert_eq!(w.plan().unwrap().last_check_in, w.now());
}

#[test]
fn update_people_replaces_heir_and_verifiers() {
    let mut w = World::new();
    assert_ok(w.create_demo_plan(false));
    let owner = w.owner.insecure_clone();
    let new_heir = w.stranger.pubkey();
    let ix = World::update_people_ix(&owner.pubkey(), new_heir, w.verifier_keys());
    assert_ok(w.send(ix, &owner));
    let plan = w.plan().unwrap();
    assert_eq!(plan.heir, new_heir.to_bytes());
    assert_eq!(plan.verifiers, w.verifier_keys().map(|k| k.to_bytes()));

    let ix = World::update_people_ix(&owner.pubkey(), owner.pubkey(), no_verifiers());
    assert_kin_err(w.send(ix, &owner), KinError::InvalidHeir);
}

#[test]
fn close_plan_returns_everything() {
    let mut w = World::new();
    assert_ok(w.create_demo_plan(false));
    assert_ok(w.deposit(3 * SOL));
    let total = w.balance(&w.plan_key());
    let before = w.balance(&w.owner.pubkey());
    let owner = w.owner.insecure_clone();
    assert_ok(w.send(World::close_plan_ix(&owner.pubkey()), &owner));
    assert_eq!(w.balance(&w.plan_key()), 0);
    assert!(w.plan().is_none());
    assert_eq!(w.balance(&owner.pubkey()), before + total - 5_000);
    // The owner can start over with a new plan.
    assert_ok(w.create_demo_plan(true));
}
