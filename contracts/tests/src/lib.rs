//! A tiny test client for the `kin` program, built on LiteSVM.
//!
//! It loads the compiled `target/deploy/kin.so`, so run `cargo build-sbf`
//! (or `anchor build`) before `cargo test`.
#![allow(clippy::result_large_err)]

use borsh::{BorshDeserialize, BorshSerialize};
use litesvm::{types::TransactionResult, LiteSVM};
use sha2::{Digest, Sha256};
use solana_address::Address;
use solana_clock::Clock;
use solana_instruction::{AccountMeta, Instruction};
use solana_instruction_error::InstructionError;
use solana_keypair::Keypair;
use solana_message::Message;
use solana_signer::Signer;
use solana_transaction::Transaction;
use solana_transaction_error::TransactionError;

pub use solana_keypair::Keypair as Kp;

#[rustfmt::skip]
pub const PROGRAM_ID: Address = Address::from_str_const("DL58Scv5cihNwNV5CM9UqRVEoTpokPkZ1pEBM9NTHBPd");
pub const SYSTEM_PROGRAM_ID: Address = Address::from_str_const("11111111111111111111111111111111");
pub const SOL: u64 = 1_000_000_000;
pub const PLAN_SIZE: usize = 8 + 208;

/// Program error codes (Anchor custom errors start at 6000).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
#[repr(u32)]
pub enum KinError {
    InvalidHeir = 6000,
    InvalidVerifiers,
    PeriodTooShort,
    FallbackTooShort,
    ZeroAmount,
    InsufficientFunds,
    NotOwner,
    NotHeir,
    NotVerifier,
    CheckInPeriodNotOver,
    NothingSaved,
    ClaimAlreadyPending,
    NoClaimPending,
    ClaimIdMismatch,
    AlreadyConfirmed,
    WaitingPeriodNotOver,
    NotEnoughConfirmations,
    Overflow,
}

/// Anchor framework error codes used in the tests.
pub const ANCHOR_CONSTRAINT_SEEDS: u32 = 2006;
pub const ANCHOR_ACCOUNT_NOT_INITIALIZED: u32 = 3012;

/// Mirror of the onchain `Plan` account (after the 8-byte discriminator).
#[derive(BorshDeserialize, Debug, Clone, PartialEq)]
pub struct Plan {
    pub owner: [u8; 32],
    pub heir: [u8; 32],
    pub verifiers: [[u8; 32]; 3],
    pub check_in_period: i64,
    pub grace_period: i64,
    pub fallback_wait: i64,
    pub last_check_in: i64,
    pub claim_requested_at: i64,
    pub claim_id: u32,
    pub confirmed: [bool; 3],
    pub bump: u8,
}

pub fn discriminator(namespace: &str, name: &str) -> [u8; 8] {
    let hash = Sha256::digest(format!("{namespace}:{name}").as_bytes());
    hash[..8].try_into().unwrap()
}

fn ix_data(name: &str, args: impl BorshSerialize) -> Vec<u8> {
    let mut data = discriminator("global", name).to_vec();
    args.serialize(&mut data).unwrap();
    data
}

pub fn plan_address(owner: &Address) -> Address {
    Address::find_program_address(&[b"plan", owner.as_ref()], &PROGRAM_ID).0
}

pub fn no_verifiers() -> [Address; 3] {
    [Address::default(); 3]
}

/// The test world: an SVM with the program loaded and funded wallets.
pub struct World {
    pub svm: LiteSVM,
    pub owner: Keypair,
    pub heir: Keypair,
    pub verifiers: [Keypair; 3],
    pub stranger: Keypair,
}

impl Default for World {
    fn default() -> Self {
        Self::new()
    }
}

impl World {
    pub fn new() -> Self {
        let mut svm = LiteSVM::new();
        let so = concat!(env!("CARGO_MANIFEST_DIR"), "/../target/deploy/kin.so");
        svm.add_program_from_file(PROGRAM_ID, so).expect(
            "build the program first: cargo build-sbf --manifest-path programs/kin/Cargo.toml",
        );
        let world = Self {
            svm,
            owner: Keypair::new(),
            heir: Keypair::new(),
            verifiers: [Keypair::new(), Keypair::new(), Keypair::new()],
            stranger: Keypair::new(),
        };
        let mut world = world;
        world.set_time(1_000_000);
        for kp in [&world.owner, &world.heir, &world.stranger] {
            world.svm.airdrop(&kp.pubkey(), 100 * SOL).unwrap();
        }
        for kp in &world.verifiers {
            world.svm.airdrop(&kp.pubkey(), SOL).unwrap();
        }
        world
    }

    pub fn verifier_keys(&self) -> [Address; 3] {
        [
            self.verifiers[0].pubkey(),
            self.verifiers[1].pubkey(),
            self.verifiers[2].pubkey(),
        ]
    }

    pub fn plan_key(&self) -> Address {
        plan_address(&self.owner.pubkey())
    }

    pub fn now(&self) -> i64 {
        self.svm.get_sysvar::<Clock>().unix_timestamp
    }

    pub fn set_time(&mut self, unix_timestamp: i64) {
        let mut clock = self.svm.get_sysvar::<Clock>();
        clock.unix_timestamp = unix_timestamp;
        self.svm.set_sysvar(&clock);
    }

    pub fn advance(&mut self, seconds: i64) {
        let now = self.now();
        self.set_time(now + seconds);
    }

    pub fn balance(&self, key: &Address) -> u64 {
        self.svm.get_balance(key).unwrap_or(0)
    }

    pub fn plan(&self) -> Option<Plan> {
        let account = self.svm.get_account(&self.plan_key())?;
        if account.data.is_empty() {
            return None;
        }
        assert_eq!(&account.data[..8], &discriminator("account", "Plan"));
        Some(Plan::deserialize(&mut &account.data[8..]).unwrap())
    }

    pub fn send(&mut self, ix: Instruction, signer: &Keypair) -> TransactionResult {
        self.svm.expire_blockhash();
        let msg = Message::new(&[ix], Some(&signer.pubkey()));
        let tx = Transaction::new(&[signer], msg, self.svm.latest_blockhash());
        self.svm.send_transaction(tx)
    }

    // ---- instruction builders ----

    pub fn create_plan_ix(
        &self,
        owner: &Address,
        heir: Address,
        verifiers: [Address; 3],
        timers: (i64, i64, i64),
    ) -> Instruction {
        let v: [[u8; 32]; 3] = verifiers.map(|a| a.to_bytes());
        Instruction {
            program_id: PROGRAM_ID,
            accounts: vec![
                AccountMeta::new(*owner, true),
                AccountMeta::new(plan_address(owner), false),
                AccountMeta::new_readonly(SYSTEM_PROGRAM_ID, false),
            ],
            data: ix_data(
                "create_plan",
                (heir.to_bytes(), v, timers.0, timers.1, timers.2),
            ),
        }
    }

    fn owner_transfer_ix(name: &str, owner: &Address, amount: u64) -> Instruction {
        Instruction {
            program_id: PROGRAM_ID,
            accounts: vec![
                AccountMeta::new(*owner, true),
                AccountMeta::new(plan_address(owner), false),
                AccountMeta::new_readonly(SYSTEM_PROGRAM_ID, false),
            ],
            data: ix_data(name, amount),
        }
    }

    pub fn deposit_ix(owner: &Address, amount: u64) -> Instruction {
        Self::owner_transfer_ix("deposit", owner, amount)
    }

    pub fn withdraw_ix(owner: &Address, amount: u64) -> Instruction {
        Self::owner_transfer_ix("withdraw", owner, amount)
    }

    /// Withdraw signed by `signer` but pointed at someone else's plan.
    pub fn withdraw_from_ix(signer: &Address, plan: Address, amount: u64) -> Instruction {
        Instruction {
            program_id: PROGRAM_ID,
            accounts: vec![
                AccountMeta::new(*signer, true),
                AccountMeta::new(plan, false),
                AccountMeta::new_readonly(SYSTEM_PROGRAM_ID, false),
            ],
            data: ix_data("withdraw", amount),
        }
    }

    pub fn check_in_ix(owner: &Address) -> Instruction {
        Instruction {
            program_id: PROGRAM_ID,
            accounts: vec![
                AccountMeta::new_readonly(*owner, true),
                AccountMeta::new(plan_address(owner), false),
            ],
            data: ix_data("check_in", ()),
        }
    }

    pub fn update_people_ix(
        owner: &Address,
        heir: Address,
        verifiers: [Address; 3],
    ) -> Instruction {
        let v: [[u8; 32]; 3] = verifiers.map(|a| a.to_bytes());
        Instruction {
            program_id: PROGRAM_ID,
            accounts: vec![
                AccountMeta::new_readonly(*owner, true),
                AccountMeta::new(plan_address(owner), false),
            ],
            data: ix_data("update_people", (heir.to_bytes(), v)),
        }
    }

    pub fn close_plan_ix(owner: &Address) -> Instruction {
        Instruction {
            program_id: PROGRAM_ID,
            accounts: vec![
                AccountMeta::new(*owner, true),
                AccountMeta::new(plan_address(owner), false),
            ],
            data: ix_data("close_plan", ()),
        }
    }

    pub fn request_claim_ix(heir: &Address, plan: Address) -> Instruction {
        Instruction {
            program_id: PROGRAM_ID,
            accounts: vec![
                AccountMeta::new_readonly(*heir, true),
                AccountMeta::new(plan, false),
            ],
            data: ix_data("request_claim", ()),
        }
    }

    pub fn confirm_ix(verifier: &Address, plan: Address, claim_id: u32) -> Instruction {
        Instruction {
            program_id: PROGRAM_ID,
            accounts: vec![
                AccountMeta::new_readonly(*verifier, true),
                AccountMeta::new(plan, false),
            ],
            data: ix_data("confirm", claim_id),
        }
    }

    pub fn finalize_claim_ix(heir: &Address, plan: Address) -> Instruction {
        Instruction {
            program_id: PROGRAM_ID,
            accounts: vec![AccountMeta::new(*heir, true), AccountMeta::new(plan, false)],
            data: ix_data("finalize_claim", ()),
        }
    }

    // ---- high-level actions ----

    pub fn create_demo_plan(&mut self, with_verifiers: bool) -> TransactionResult {
        let verifiers = if with_verifiers {
            self.verifier_keys()
        } else {
            no_verifiers()
        };
        let ix = self.create_plan_ix(
            &self.owner.pubkey(),
            self.heir.pubkey(),
            verifiers,
            (60, 60, 180),
        );
        let owner = self.owner.insecure_clone();
        self.send(ix, &owner)
    }

    pub fn deposit(&mut self, amount: u64) -> TransactionResult {
        let owner = self.owner.insecure_clone();
        self.send(Self::deposit_ix(&owner.pubkey(), amount), &owner)
    }

    pub fn withdraw(&mut self, amount: u64) -> TransactionResult {
        let owner = self.owner.insecure_clone();
        self.send(Self::withdraw_ix(&owner.pubkey(), amount), &owner)
    }

    pub fn check_in(&mut self) -> TransactionResult {
        let owner = self.owner.insecure_clone();
        self.send(Self::check_in_ix(&owner.pubkey()), &owner)
    }

    pub fn request_claim(&mut self) -> TransactionResult {
        let heir = self.heir.insecure_clone();
        let plan = self.plan_key();
        self.send(Self::request_claim_ix(&heir.pubkey(), plan), &heir)
    }

    pub fn confirm(&mut self, index: usize, claim_id: u32) -> TransactionResult {
        let verifier = self.verifiers[index].insecure_clone();
        let plan = self.plan_key();
        self.send(
            Self::confirm_ix(&verifier.pubkey(), plan, claim_id),
            &verifier,
        )
    }

    pub fn finalize(&mut self) -> TransactionResult {
        let heir = self.heir.insecure_clone();
        let plan = self.plan_key();
        self.send(Self::finalize_claim_ix(&heir.pubkey(), plan), &heir)
    }
}

/// The custom error code of a failed transaction, if any.
pub fn error_code(result: &TransactionResult) -> Option<u32> {
    match result {
        Err(failed) => match &failed.err {
            TransactionError::InstructionError(_, InstructionError::Custom(code)) => Some(*code),
            _ => None,
        },
        Ok(_) => None,
    }
}

/// Asserts the transaction failed with the given Kin error.
#[track_caller]
pub fn assert_kin_err(result: TransactionResult, expected: KinError) {
    assert_eq!(
        error_code(&result),
        Some(expected as u32),
        "expected {expected:?}, got {:?}",
        result.map(|m| m.logs).map_err(|e| (e.err, e.meta.logs))
    );
}

/// Asserts the transaction succeeded, printing logs otherwise.
#[track_caller]
pub fn assert_ok(result: TransactionResult) {
    if let Err(e) = result {
        panic!(
            "transaction failed: {:?}\n{}",
            e.err,
            e.meta.logs.join("\n")
        );
    }
}
