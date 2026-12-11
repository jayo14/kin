# Kin: product requirements

Dec 11, 2026 · @John Samuel

## Problem and product

Kin lets you save test USDC in a smart contract that passes it to someone you choose if you go quiet. It is a testnet prototype built for Lagos Hackathon: Build and ship onchain apps on 11 December 2026.

**Problem:** families can be locked out of a loved one's money. One published account describes [more than three years of trying to access a late aunt's pension](https://www.zikoko.com/life/its-taken-us-three-years-and-counting-to-access-my-late-aunts-pension/). Kin does not recover bank or pension money. It covers only what is saved in Kin.

**Promise:** silence starts a warning, not an instant transfer.

| Person | What they do | What they can never do |
| --- | --- | --- |
| Owner | Saves, checks in, withdraws, chooses the heir and verifiers | Recover money after a completed claim |
| Heir | Requests and completes a claim | Take money while the owner is active |
| Verifier (3 people) | Confirms that something has happened; 2 are needed | Move or receive money |

**Success today**

1. A full claim runs live on Base Sepolia in under 4 minutes.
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
| P2 | Backend mirror and activity history |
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
2. Connects a wallet. The app switches it to Base Sepolia.
3. Chooses the heir: creates a family card or pastes an address.
4. Adds 3 verifier addresses, or skips with a clear warning.
5. Picks timers. A "Demo mode" choice fills 60 s, 60 s, 180 s.
6. Reviews a plain sentence of the rule, then creates the plan.
7. Approves USDC and deposits.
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
| Wrong network | Offer to switch |
| No gas | Show the faucet link and the address to fund |
| Wallet request rejected | Nothing changed; try again |
| Slow transaction | Show pending with an explorer link; block double taps |
| No internet | Say the check-in was not sent; never show it as done |
| Card lost | Owner replaces the heir |

## Architecture

The app must work even if the backend is down, so the core flow reads and writes the contract directly.

&#91;embedded content: Kin system architecture\]

### Tech stack

| Layer | Choice |
| --- | --- |
| Contract | Solidity, OpenZeppelin (SafeERC20, ReentrancyGuard), Foundry; Remix as fallback |
| Chain | Base Sepolia (chain ID 84532) |
| Token | Test USDC `0x036CbD53842c5426634e7929541eC2318f3dCF7e` |
| Web | Next.js, TypeScript, wagmi, viem |
| Family card | viem key generation and a QR code library |
| Backend (P2) | Next.js API routes, Supabase Postgres |
| Hosting | Vercel |

### Repository structure

```
kin/
  contracts/
    src/KinVault.sol
    test/KinVault.t.sol
    script/Deploy.s.sol
  web/
    app/            setup, owner, claim, verify
    lib/            chain config, ABI, contract calls, family card
    app/api/        events, history (P2)
  supabase/schema.sql
  README.md         rule, setup, contract address, libraries used
```

## Contract specification

`KinVault` keeps one plan per owner address. Agree these names before anyone writes the web app.

```solidity
struct Plan {
  address heir;
  address[3] verifiers;   // all zero = none
  uint256 balance;
  uint64 checkInPeriod;
  uint64 gracePeriod;
  uint64 fallbackWait;
  uint64 lastCheckIn;
  uint64 claimRequestedAt; // 0 = no claim
  uint32 claimId;          // increases on every request and cancel
  bool active;
}
```

| Function | Caller | Conditions and effect |
| --- | --- | --- |
| `createPlan(heir, verifiers, checkIn, grace, fallback)` | Owner | No active plan; sets `lastCheckIn` |
| `deposit(amount)` | Owner | Pulls USDC; counts as check-in |
| `withdraw(amount)` | Owner | Amount within balance; counts as check-in |
| `checkIn()` | Owner | Resets timer; cancels any claim |
| `updatePeople(heir, verifiers)` | Owner | Counts as check-in |
| `requestClaim(owner)` | Heir | Check-in period passed, balance above 0, no claim pending |
| `confirm(owner, claimId)` | Verifier | Claim pending, ID matches, one confirmation each |
| `finalizeClaim(owner)` | Heir | Release rule met; sends all USDC to heir and closes plan |
| `getPlan(owner)`, `confirmations(owner)` | Anyone | Read only |

**Release condition**, with `t` as the request time:

- Verifiers set: (`now >= t + gracePeriod` and confirmations >= 2) or `now >= t + fallbackWait`
- No verifiers: `now >= t + gracePeriod`

**Validation:** heir is not zero or the owner. Verifiers are 3 distinct addresses, none the owner or heir, or all zero. `fallbackWait` is greater than `gracePeriod`. Each timer is at least 30 s.

**Events:** `PlanCreated`, `Deposited`, `Withdrawn`, `CheckedIn`, `PeopleUpdated`, `ClaimRequested`, `ClaimCancelled`, `ClaimConfirmed`, `Claimed`. Each indexes the owner.

## Backend and data model

The database is a readable copy of the chain, never the authority on money. It is P2, so skip it if the core flow is late.

&#91;embedded content: Kin backend entity relationships\]

Arrows point from one record to its many. No names, private keys or family card contents are stored.

| Endpoint | Purpose |
| --- | --- |
| `POST /api/events` with a transaction hash | Server fetches the receipt from the chain, checks the contract address, then writes events and updates the plan |
| `GET /api/plans/:owner/history` | Activity list for a plan |

The server trusts only data it reads from the chain. Repeating a request changes nothing, because `tx_hash` and `log_index` are unique together. Enable row-level security and let only the server write.

## Family card, security and limits

The family card is a new wallet made in the owner's browser for an heir who has none.

1. The browser generates a key. It is never sent to a server or stored by Kin.
2. The card's QR holds a claim link with the key after `#`, which browsers do not send to servers.
3. The owner prints or saves it and sends a little test ETH to the card for claim fees.
4. The claim page loads no analytics or third-party scripts and clears the key from the address bar.

| Risk | Mitigation | What remains |
| --- | --- | --- |
| Owner offline or ill, not dead | Waiting period, owner cancel, 2 verifiers | The fallback wait can still release the money |
| Verifiers collude with the heir | They cannot skip the check-in or waiting periods | A silent owner can still lose the money |
| Verifiers never respond | Fallback wait | The heir waits much longer |
| Card stolen | Claim still needs silence and waits; owner can replace the heir | After owner death, the holder may claim |
| Card lost after owner death | Keep a second copy | Money is stuck |
| Owner loses wallet | Restore from recovery phrase | Without it, only the heir path remains |
| Contract bug | Tests, ReentrancyGuard, update state before transfer | Unaudited; testnet only |
| Public data | Fresh wallet, no names onchain | Balance and addresses are visible |

**Always say:** Kin is not a legal will, relatives may dispute it, and a blockchain cannot know that someone has died.

## Build plan, tests, demo and submission

Freeze features at 15:30 and submit by 16:15; the hard stop is 17:00.

| By | Contract engineer | Web engineer | Third engineer | Lead |
| --- | --- | --- | --- | --- |
| 12:30 | Interface and ABI agreed | App shell, wallet, chain | Wallets funded | Repo, roles |
| 13:30 | Tested and deployed | Owner flow | Heir and verifier flows | README draft |
| 14:30 | Fixes | Full flow on phones | Family card | Test script |
| 15:30 | Verify on explorer | Error states | Reminder file; backend only if free | Rehearse |
| 16:15 | Support | Deploy final | Backup video | Submit |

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
| Theme fit | 25% | The contract holds the money and enforces the waits |
| Creativity | 20% | Family card plus warning-before-release |
| Demo and clarity | 15% | One story, one rule, one judge as heir |
| Community and fun | 10% | Volunteers act as verifiers; help another team |

### Submission checklist

- [ ] Public repo link that judges can open
- [ ] Short description with chain, contract address and explorer link
- [ ] Libraries, templates and AI assistants listed
- [ ] No private keys or recovery phrases in the repo
- [ ] Team of 4 at most, each able to explain the code
