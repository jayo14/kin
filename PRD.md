# Kin: product requirements

Dec 11, 2026 · @John Samuel

## Problem and product

Kin lets you save test SOL in a Solana program that passes it to someone you choose if you go quiet. It is a testnet prototype built for Lagos Hackathon: Build and ship onchain apps on 11 December 2026.

**Problem:** families can be locked out of a loved one's money. One published account describes [more than three years of trying to access a late aunt's pension](https://www.zikoko.com/life/its-taken-us-three-years-and-counting-to-access-my-late-aunts-pension/). Kin does not recover bank or pension money. It covers only what is saved in Kin.

**Promise:** silence starts a warning, not an instant transfer.

| Person | What they do | What they can never do |
| --- | --- | --- |
| Owner | Saves, checks in, withdraws, chooses the heir and verifiers | Recover money after a completed claim |
| Heir | Requests and completes a claim | Take money while the owner is active |
| Verifier (3 people) | Confirms that something has happened; 2 are needed | Move or receive money |

**Success today**

1. A full claim runs live on Solana devnet in under 4 minutes.
2. An early claim visibly fails.
3. An owner check-in cancels a pending claim.
4. A judge completes a claim from a phone using a family card.

## Scope and rules

Build in priority order and finish each level before starting the next.

| Priority | Feature |
| --- | --- |
| P0 | Create plan, deposit, withdraw, check in |
| P0 | Request claim, owner cancel, finalise claim |
| P0 | Three verifiers, 2 confirmations |
| P1 | Family card (QR wallet for the heir) |
| P1 | Calendar reminder file, "not a will" notice |
| P1 | FastAPI service: plan status and deadlines |
| P2 | Activity history from past transactions |
| P2 | Split between several heirs |
| Out | Mainnet, naira cash-out, email or SMS, death certificates, legal wills, hidden balances |

### Release rule

1. The owner misses the check-in period.
2. The heir requests the money, which starts the waiting period.
3. The owner can cancel at any time before completion by doing any owner action.
4. After the waiting period, the heir completes the claim if 2 of 3 verifiers have confirmed.
5. Without 2 confirmations, the heir can complete it only after the longer fallback wait.

A plan with no verifiers releases after the waiting period alone. All waits are counted in seconds.

| Timer | Demo value | Suggested real value | Counted from |
| --- | --- | --- | --- |
| Check-in period | 60 s | 180 days | Last owner action |
| Waiting period | 60 s | 30 days | Claim request |
| Fallback wait | 180 s | 365 days | Claim request |

## User flows

Every screen answers one question first: who gets the money, and what happens next, by when.

### Owner sets up

1. Reads the notice: testnet only, not a will, addresses and balance are public.
2. Switches their Solana wallet to devnet (the app shows how), then connects it.
3. Chooses the heir: creates a family card or pastes an address.
4. Adds 3 verifier addresses, or skips with a clear warning.
5. Picks timers. A "Demo mode" choice fills 60 s, 60 s, 180 s.
6. Reviews a plain sentence of the rule, then creates the plan.
7. Deposits devnet SOL. There is no separate approval step.
8. Downloads a calendar reminder.

### Owner stays in control

- **Check in:** one action, then show the new deadline.
- **Cancel a claim:** a pending claim is the first thing shown, with "I'm here".
- **Withdraw:** any amount, at any time before a claim completes.
- **Change heir or verifiers:** cancels pending claims and old confirmations.

### Heir claims

1. Scans the family card. No wallet install is needed.
2. Sees the balance and the earliest date they can act.
3. Too early: the app says why and shows the countdown, with no raw error.
4. Requests the claim, then waits.
5. Sees how many verifiers have confirmed.
6. Completes the claim and gets a block explorer link.
7. Sends the money to a wallet of their own, if they have one.

### Verifier confirms

1. Opens the link the owner shared and connects the named wallet.
2. Reads what confirming means: "I believe this person cannot respond."
3. Confirms. The app states that this moves no money to them.

### When things go wrong

| Case | What the user is told or offered |
| --- | --- |
| Wallet not on devnet | Show how to switch the wallet to devnet |
| No SOL for fees (owner, heir or verifier) | Show the faucet link and the address to fund |
| Wallet request rejected | Nothing changed; try again |
| Slow transaction | Show pending with an explorer link; block double taps |
| No internet | Say the check-in was not sent; never show it as done |
| Card lost | Owner replaces the heir |

## Architecture

Transactions are signed in the browser and sent straight to the program, so money actions still work if the backend is down. FastAPI only reads.

&#91;embedded content: Kin system architecture on Solana\]

### Tech stack

| Layer | Choice |
| --- | --- |
| Program | Rust with Anchor 1.2; Solana Playground (beta.solpg.io) as fallback if local tools fail |
| Chain | Solana devnet |
| Money | Devnet SOL from the faucet |
| Web | Next.js, TypeScript, Solana wallet adapter, `@anchor-lang/core` |
| Family card | A Solana keypair made in the browser, and a QR code library |
| Backend | Python, FastAPI, solders; no database |
| Hosting | Vercel (web), Render (API) |

### Repository structure

```
kin/
  programs/kin/src/lib.rs   the program and its rule tests
  idl/kin.json              interface the web app imports
  api/main.py               FastAPI service
  web/
    app/                    setup, owner, claim, verify
    lib/                    program calls, family card
  Anchor.toml
  README.md                 rule, setup, program ID, libraries used
```

## Program specification

The `kin` program keeps one `Plan` account per owner, at an address derived from `plan` and the owner's wallet. The account holds the saved SOL itself. Agree these names before anyone writes the web app.

```rust
#[account]
pub struct Plan {
    pub owner: Pubkey,
    pub heir: Pubkey,
    pub verifiers: [Pubkey; 3],  // all default = none
    pub check_in_period: i64,
    pub grace_period: i64,
    pub fallback_wait: i64,
    pub last_check_in: i64,
    pub claim_requested_at: i64, // 0 = no claim
    pub claim_id: u32,           // increases on every request and cancel
    pub confirmed: [bool; 3],
    pub bump: u8,
}
```

| Instruction | Signer | Conditions and effect |
| --- | --- | --- |
| `create_plan(heir, verifiers, check_in, grace, fallback)` | Owner | Creates the account; sets `last_check_in` |
| `deposit(amount)` | Owner | Moves SOL into the account; counts as check-in |
| `withdraw(amount)` | Owner | Cannot go below the rent reserve; counts as check-in |
| `check_in()` | Owner | Resets timer; cancels any claim |
| `update_people(heir, verifiers)` | Owner | Counts as check-in |
| `close_plan()` | Owner | Returns everything, rent included, and closes the plan |
| `request_claim()` | Heir | Check-in period passed, money saved, no claim pending |
| `confirm(claim_id)` | Verifier | Claim pending, ID matches, one confirmation each |
| `finalize_claim()` | Heir | Release rule met; sends everything to the heir and closes the plan |

**Release condition**, with `t` as the request time:

- Verifiers set: (`now >= t + grace_period` and confirmations >= 2) or `now >= t + fallback_wait`
- No verifiers: `now >= t + grace_period`

**Validation:** heir is not empty or the owner. Verifiers are 3 distinct wallets, none the owner or heir, or all empty. `fallback_wait` is greater than `grace_period`. Check-in and waiting periods are at least 30 s.

**Events:** `PlanCreated`, `Deposited`, `Withdrawn`, `CheckedIn`, `PeopleUpdated`, `ClaimRequested`, `ClaimConfirmed`, `Claimed`. Each carries the owner.

## Backend and data model

There is no database: the `Plan` account is the data. A small FastAPI service reads it from a devnet RPC and turns it into a status and deadlines. It holds no keys and signs nothing.

&#91;embedded content: Kin entity relationships\]

Only the Plan account is stored onchain; owner, heir and verifiers are wallet addresses inside it. No names, private keys or family card contents are stored.

| Endpoint | Purpose |
| --- | --- |
| `GET /health` | Service is up and which program ID it reads |
| `GET /plans/{owner}` | Status, balance, deadlines and who can act next |
| `GET /plans/{owner}/reminder.ics` | Calendar reminder before the check-in deadline |

The web app can read the account directly too, so the demo does not depend on the service. Activity history (P2) would come from the account's past transactions.

## Family card, security and limits

The family card is a new wallet made in the owner's browser for an heir who has none.

1. The browser generates a key. It is never sent to a server or stored by Kin.
2. The card's QR holds a claim link with the key after `#`, which browsers do not send to servers.
3. The owner prints or saves it and sends about 0.01 devnet SOL to the card for claim fees.
4. The claim page loads no analytics or third-party scripts and clears the key from the address bar.

| Risk | Mitigation | What remains |
| --- | --- | --- |
| Owner offline or ill, not dead | Waiting period, owner cancel, 2 verifiers | The fallback wait can still release the money |
| Verifiers collude with the heir | They cannot skip the check-in or waiting periods | A silent owner can still lose the money |
| Verifiers never respond | Fallback wait | The heir waits much longer |
| Card stolen | Claim still needs silence and waits; owner can replace the heir | After owner death, the holder may claim |
| Card lost after owner death | Keep a second copy | Money is stuck |
| Owner loses wallet | Restore from recovery phrase | Without it, only the heir path remains |
| Program bug | Rule tests, Anchor signer and account checks, overflow checks | Unaudited; testnet only |
| Public data | Fresh wallet, no names onchain | Balance and addresses are visible |

**Always say:** Kin is not a legal will, relatives may dispute it, and a blockchain cannot know that someone has died.

## Build plan, tests, demo and submission

Two people: you take the program and backend, and she takes the frontend. Get devnet SOL early, because the faucet is rate-limited, and check that Anchor builds on your laptop before you rely on it. Freeze features at 15:30 and submit by 16:15; the hard stop is 17:00.

| By | You: program and backend | Her: frontend |
| --- | --- | --- |
| 12:30 | Repo, instruction names and IDL agreed | App shell, wallet on devnet |
| 13:30 | Program tested and on devnet; wallets funded | Owner flow |
| 14:30 | FastAPI status and reminder, family card logic | Heir and verifier flows |
| 15:30 | Verify on explorer, README | Full flow on a phone, error states |
| 16:15 | Backup video, submit | Final deploy, rehearse together |

### Acceptance tests

- [ ] A claim before the check-in period ends is rejected
- [ ] Check-in cancels a pending claim and old confirmations
- [ ] One confirmation is not enough before the fallback wait
- [ ] Two confirmations still wait for the waiting period
- [ ] Fallback releases with no confirmations
- [ ] Only the heir can finalise, and only once
- [ ] A non-owner cannot withdraw
- [ ] Family card claim works on a real phone

### Demo, about 3 minutes

1. Tell the pension story and say it is a published account.
2. Show a funded plan and hand a judge the family card.
3. The judge tries to claim early and is refused.
4. Stop checking in. The judge requests the claim.
5. Check in to cancel it, showing the owner stays in control.
6. Run a second, prepared plan: 2 verifiers confirm and the judge completes the claim.
7. Close: "Silence starts a warning. It does not hand over the money at once."

### How it meets the rubric

| Criterion | Weight | Our proof |
| --- | --- | --- |
| Build and execution | 30% | Live claim on phones, tests, repo written today |
| Theme fit | 25% | The program holds the money and enforces the waits |
| Creativity | 20% | Family card plus warning-before-release |
| Demo and clarity | 15% | One story, one rule, one judge as heir |
| Community and fun | 10% | Volunteers act as verifiers; help another team |

### Submission checklist

- [ ] Public repo link that judges can open
- [ ] Short description with chain (Solana devnet), program ID and explorer link
- [ ] Libraries, templates and AI assistants listed
- [ ] No private keys or recovery phrases in the repo
- [ ] Team of 4 at most, each able to explain the code
