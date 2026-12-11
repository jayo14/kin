//! Exports real program data for the backend's decoder tests.
//!
//! Runs a full flow and records the Plan account bytes and each
//! transaction's logs. With `KIN_WRITE_FIXTURES=1` it (re)writes
//! `backend/tests/fixtures/program.json`; otherwise it only checks the flow.

use base64::Engine;
use kin_tests::*;
use serde_json::{json, Value};
use solana_signer::Signer;

fn snapshot(w: &World, label: &str) -> Value {
    let account = w.svm.get_account(&w.plan_key()).unwrap();
    json!({
        "label": label,
        "now": w.now(),
        "lamports": account.lamports,
        "data": base64::engine::general_purpose::STANDARD.encode(&account.data),
    })
}

#[test]
fn export_fixtures() {
    let mut w = World::new();
    let mut logs: Vec<Value> = vec![];
    let mut snapshots: Vec<Value> = vec![];
    let record = |name: &str, result: litesvm::types::TransactionResult, logs: &mut Vec<Value>| {
        let meta = result.expect(name);
        logs.push(json!({ "instruction": name, "logs": meta.logs }));
    };

    let r = w.create_demo_plan(true);
    record("create_plan", r, &mut logs);
    let r = w.deposit(2 * SOL);
    record("deposit", r, &mut logs);
    snapshots.push(snapshot(&w, "active"));

    w.advance(60);
    let r = w.request_claim();
    record("request_claim", r, &mut logs);
    let r = w.confirm(1, 1);
    record("confirm", r, &mut logs);
    snapshots.push(snapshot(&w, "claim_pending"));

    let r = w.check_in();
    record("check_in", r, &mut logs);
    let r = w.withdraw(SOL / 2);
    record("withdraw", r, &mut logs);
    let owner = w.owner.insecure_clone();
    let ix = World::update_people_ix(&owner.pubkey(), w.heir.pubkey(), w.verifier_keys());
    let r = w.send(ix, &owner);
    record("update_people", r, &mut logs);

    w.advance(60);
    let r = w.request_claim();
    record("request_claim", r, &mut logs);
    let r = w.confirm(0, 3);
    record("confirm", r, &mut logs);
    let r = w.confirm(2, 3);
    record("confirm", r, &mut logs);
    w.advance(60);
    snapshots.push(snapshot(&w, "claim_ready"));
    let r = w.finalize();
    record("finalize_claim", r, &mut logs);

    let fixture = json!({
        "program_id": PROGRAM_ID.to_string(),
        "owner": w.owner.pubkey().to_string(),
        "heir": w.heir.pubkey().to_string(),
        "verifiers": w.verifier_keys().map(|k| k.to_string()),
        "plan_address": w.plan_key().to_string(),
        "rent_reserve": w.svm.minimum_balance_for_rent_exemption(PLAN_SIZE),
        "snapshots": snapshots,
        "transactions": logs,
    });

    if std::env::var("KIN_WRITE_FIXTURES").is_ok() {
        let path = concat!(
            env!("CARGO_MANIFEST_DIR"),
            "/../../backend/tests/fixtures/program.json"
        );
        std::fs::create_dir_all(std::path::Path::new(path).parent().unwrap()).unwrap();
        std::fs::write(path, serde_json::to_string_pretty(&fixture).unwrap()).unwrap();
    }
}
