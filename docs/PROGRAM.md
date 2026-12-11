# Kin program reference

The `kin` Anchor program (Anchor 1.2.2) keeps one `Plan` account per owner.
The account holds the saved SOL itself. Source: `contracts/programs/kin/src/`.

- **Program ID:** `DL58Scv5cihNwNV5CM9UqRVEoTpokPkZ1pEBM9NTHBPd` (see
  [Program ID and keys](#program-id-and-keys) before deploying)
- **IDL:** [`idl/kin.json`](../idl/kin.json), TypeScript types in [`idl/kin.ts`](../idl/kin.ts)
- **Cluster:** Solana devnet

## The rule

1. The owner misses the check-in period.
2. The heir requests the money, which starts the waiting period.
3. The owner can cancel at any time before completion by doing **any** owner
   action (check in, deposit, withdraw, update people, close).
4. After the waiting period, the heir completes the claim if 2 of 3 verifiers
   have confirmed.
5. Without 2 confirmations, the heir can complete it only after the longer
   fallback wait.

A plan with no verifiers releases after the waiting period alone. All waits
are in seconds and are measured by the cluster clock (`Clock::unix_timestamp`).

**Release condition**, with `t` = `claim_requested_at`:

| Plan | Heir can finalise when |
| --- | --- |
| Verifiers set | (`now >= t + grace_period` and confirmations >= 2) or `now >= t + fallback_wait` |
| No verifiers | `now >= t + grace_period` |

## Plan account

PDA seeds: `["plan", owner]`. Size: 216 bytes (8-byte discriminator + 208).

| Offset | Field | Type | Meaning |
| --- | --- | --- | --- |
| 0 | discriminator | `[u8; 8]` | `sha256("account:Plan")[..8]` |
| 8 | `owner` | `Pubkey` | Saves, checks in, withdraws |
| 40 | `heir` | `Pubkey` | Requests and completes a claim |
| 72 | `verifiers` | `[Pubkey; 3]` | All `11111111111111111111111111111111` (default) = none |
| 168 | `check_in_period` | `i64` | Seconds of silence before a request is allowed |
| 176 | `grace_period` | `i64` | Waiting period after a request |
| 184 | `fallback_wait` | `i64` | Release without confirmations after this long |
| 192 | `last_check_in` | `i64` | Unix time of the last owner action |
| 200 | `claim_requested_at` | `i64` | `0` = no claim pending |
| 208 | `claim_id` | `u32` | Increases on every request and every cancel |
| 212 | `confirmed` | `[bool; 3]` | Confirmations for the current claim, by verifier slot |
| 215 | `bump` | `u8` | PDA bump |

The saved balance is `lamports - rent_reserve`, where the rent reserve is
`getMinimumBalanceForRentExemption(216)`. Withdrawals cannot touch the
reserve; a completed claim or `close_plan` pays out everything, reserve
included.

Useful `getProgramAccounts` filters: `dataSize = 216` with `memcmp` at offset
40 (heir) or 72 / 104 / 136 (verifier slots).

## Instructions

Accounts are listed in order. `mut` = writable, `signer` = must sign.

| Instruction | Args | Accounts | Effect |
| --- | --- | --- | --- |
| `create_plan` | `heir: Pubkey, verifiers: [Pubkey; 3], check_in_period: i64, grace_period: i64, fallback_wait: i64` | owner (mut, signer), plan (mut, PDA), system_program | Creates the plan; owner pays rent; sets `last_check_in = now` |
| `deposit` | `amount: u64` | owner (mut, signer), plan (mut), system_program | Moves SOL in. Owner action |
| `withdraw` | `amount: u64` | owner (mut, signer), plan (mut), system_program | Moves saved SOL out; never below the rent reserve. Owner action |
| `check_in` | – | owner (signer), plan (mut) | Resets the timer. Owner action |
| `update_people` | `heir: Pubkey, verifiers: [Pubkey; 3]` | owner (signer), plan (mut) | Replaces heir and verifiers; clears confirmations. Owner action |
| `close_plan` | – | owner (mut, signer), plan (mut) | Returns everything to the owner and closes the account |
| `request_claim` | – | heir (signer), plan (mut) | Check-in period passed, money saved, no claim pending. Sets `claim_requested_at = now`, `claim_id += 1`, clears confirmations |
| `confirm` | `claim_id: u32` | verifier (signer), plan (mut) | Claim pending, ID matches, one confirmation per verifier. Moves no money |
| `finalize_claim` | – | heir (mut, signer), plan (mut) | Release condition met. Sends everything to the heir and closes the plan |

An **owner action** sets `last_check_in = now` and, if a claim is pending,
cancels it: `claim_requested_at = 0`, confirmations cleared, `claim_id += 1`,
and a `ClaimCancelled` event is emitted.

### Validation

- The heir is not the default key and not the owner.
- Verifiers are 3 distinct wallets, none the owner or heir, **or** all empty.
- `check_in_period >= 30` and `grace_period >= 30`.
- `fallback_wait > grace_period`.
- Amounts are greater than zero. All time arithmetic is overflow-checked.

## Errors

Anchor custom errors start at 6000. Messages are written to be shown to people.

| Code | Name | Message |
| --- | --- | --- |
| 6000 | `InvalidHeir` | The heir must be a real wallet and cannot be the owner. |
| 6001 | `InvalidVerifiers` | Verifiers must be 3 different wallets (none the owner or heir), or all empty. |
| 6002 | `PeriodTooShort` | Check-in and waiting periods must each be at least 30 seconds. |
| 6003 | `FallbackTooShort` | The fallback wait must be longer than the waiting period. |
| 6004 | `ZeroAmount` | The amount must be greater than zero. |
| 6005 | `InsufficientFunds` | That would take the plan below its rent reserve. |
| 6006 | `NotOwner` | Only the plan's owner can do this. |
| 6007 | `NotHeir` | Only the plan's heir can do this. |
| 6008 | `NotVerifier` | Only one of the plan's verifiers can do this. |
| 6009 | `CheckInPeriodNotOver` | The owner has checked in recently; the check-in period has not passed yet. |
| 6010 | `NothingSaved` | There is no money saved in this plan. |
| 6011 | `ClaimAlreadyPending` | A claim is already pending. |
| 6012 | `NoClaimPending` | There is no pending claim. |
| 6013 | `ClaimIdMismatch` | This claim was cancelled or replaced; refresh and try again. |
| 6014 | `AlreadyConfirmed` | This verifier has already confirmed the claim. |
| 6015 | `WaitingPeriodNotOver` | The waiting period after the claim request has not passed yet. |
| 6016 | `NotEnoughConfirmations` | Two verifier confirmations are needed, or the heir must wait for the fallback period. |
| 6017 | `Overflow` | A number overflowed. |

Framework errors you may also see: `2006 ConstraintSeeds` (a wallet signed
for a plan it does not own) and `3012 AccountNotInitialized` (no plan, or it
was already claimed or closed).

## Events

Every event carries `owner`. Anchor writes them as `Program data: <base64>`
log lines; the backend's `/plans/{owner}/activity` decodes them.

| Event | Fields |
| --- | --- |
| `PlanCreated` | owner, plan, heir, verifiers, check_in_period, grace_period, fallback_wait, timestamp |
| `Deposited` | owner, amount, balance, cancelled_claim, timestamp |
| `Withdrawn` | owner, amount, balance, cancelled_claim, timestamp |
| `CheckedIn` | owner, cancelled_claim, next_deadline, timestamp |
| `PeopleUpdated` | owner, heir, verifiers, cancelled_claim, timestamp |
| `ClaimCancelled` | owner, claim_id, timestamp |
| `ClaimRequested` | owner, heir, claim_id, release_at, fallback_at, timestamp |
| `ClaimConfirmed` | owner, verifier, claim_id, confirmations, timestamp |
| `Claimed` | owner, heir, claim_id, amount, timestamp |
| `PlanClosed` | owner, amount, timestamp |

`ClaimCancelled` and `PlanClosed` are additions to the PRD's list; they make
the activity history complete.

## Timers

| Timer | Demo value | Suggested real value | Counted from |
| --- | --- | --- | --- |
| Check-in period | 60 s | 180 days | Last owner action |
| Waiting period (`grace_period`) | 60 s | 30 days | Claim request |
| Fallback wait | 180 s | 365 days | Claim request |

## Tests

| Suite | Where | What |
| --- | --- | --- |
| Rule unit tests (10) | `programs/kin/src/state.rs` | Validation, release rule, cancel, overflow |
| LiteSVM integration (27) | `contracts/tests/tests/` | The compiled `kin.so`, every instruction and the PRD acceptance tests |
| Live e2e | `contracts/sdk/scripts/e2e.ts` | A real validator, the TypeScript SDK and the API |

PRD acceptance tests and where they are covered (`contracts/tests/tests/claims.rs`
unless noted):

- [x] A claim before the check-in period ends is rejected: `early_claim_is_rejected`
- [x] Check-in cancels a pending claim and old confirmations: `check_in_cancels_claim_and_confirmations`
- [x] One confirmation is not enough before the fallback wait: `one_confirmation_is_not_enough`
- [x] Two confirmations still wait for the waiting period: `two_confirmations_still_wait`
- [x] Fallback releases with no confirmations: `fallback_releases_without_confirmations`
- [x] Only the heir can finalise, and only once: `only_heir_finalises_once`
- [x] A non-owner cannot withdraw: `setup.rs` → `non_owner_cannot_withdraw`
- [ ] Family card claim works on a real phone: manual, with the web app

## Program ID and keys

The program keypair (`contracts/target/deploy/kin-keypair.json`) is never
committed. To deploy your own copy:

```bash
cd contracts
solana-keygen new -o target/deploy/kin-keypair.json
anchor keys sync          # writes the new ID into lib.rs and Anchor.toml
../scripts/sync.sh        # rebuilds and updates the IDL, SDK, backend and tests
anchor deploy --provider.cluster devnet
```
