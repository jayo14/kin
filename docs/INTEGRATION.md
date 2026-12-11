# Frontend integration guide

How the Next.js app talks to Kin. Two sources of truth, used together:

| Need | Use | Why |
| --- | --- | --- |
| Send a money action | `@kin/sdk` (`contracts/sdk`) → wallet adapter → program | Works even if the API is down |
| Show status, deadlines, next step | `GET /plans/{owner}` | One call, cluster clock, ready-made sentence |
| Status when the API is down | `KinClient.fetchSnapshot(owner)` | Reads the account directly; same phases |
| Reminder file | `GET /plans/{owner}/reminder.ics` | |
| History | `GET /plans/{owner}/activity` | |

## Install the SDK

The SDK is a TypeScript source package with its own dependencies
(`@anchor-lang/core`, `@solana/web3.js` 1.x, `bn.js`, `bs58`). From `frontend/`:

```bash
npm install --install-links ../contracts/sdk
```

`--install-links` copies the package into `node_modules` (a symlink would
point outside the app, which Turbopack refuses). Reinstall after SDK changes.
Then let Next.js compile it, in `next.config.ts`:

```ts
const nextConfig: NextConfig = {
  transpilePackages: ["@kin/sdk"],
};
```

This was checked with `next build` on the current `frontend/` (Next.js 16,
Turbopack): it compiles and typechecks with no warnings.

```ts
import { KinClient, DEMO_TIMERS, friendlyError } from "@kin/sdk";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";

const { connection } = useConnection();
const wallet = useWallet();
const kin = new KinClient(connection); // reads + instruction builders

async function run(ix: Promise<TransactionInstruction>) {
  const tx = await kin.transaction(wallet.publicKey!, await ix);
  const sig = await wallet.sendTransaction(tx, connection);
  await connection.confirmTransaction(sig, "confirmed");
  return sig;
}
```

Every builder returns a `TransactionInstruction`, so you can batch them, e.g.
create and deposit in one transaction.

## Owner flow

```ts
const owner = wallet.publicKey!;

// 1. Create (demo timers: 60 s, 60 s, 180 s) and deposit in one transaction
const tx = await kin.transaction(
  owner,
  await kin.createPlan({ owner, heir, verifiers /* or omit for none */, timers: DEMO_TIMERS }),
  await kin.deposit(owner, 0.5 * LAMPORTS_PER_SOL),
);

// 2. Stay in control
await run(kin.checkIn(owner));                    // "I'm here" – also cancels a pending claim
await run(kin.withdraw(owner, lamports));         // any amount above the rent reserve
await run(kin.updatePeople(owner, newHeir, verifiers)); // cancels pending claims and confirmations
await run(kin.closePlan(owner));                  // everything back, plan gone

// 3. Reminder
<a href={`${API}/plans/${owner}/reminder.ics`} download>Add a reminder</a>
```

Show a pending claim first: when `status.phase` is `claim_pending` or
`claim_ready`, lead with "I'm here" (`checkIn`).

Plain-sentence rule for the review step: use `status.summary` from the API,
or build one from the timers ("If you don't check in for 60 seconds, … can
ask for the money. You can cancel any time before it is sent.").

## Family card (heir without a wallet)

```ts
import { createFamilyCard, parseFamilyCardLink, clearKeyFromAddressBar, FAMILY_CARD_FEE_LAMPORTS } from "@kin/sdk";

// Owner's browser
const card = createFamilyCard(window.location.origin, owner);
// card.link → render as a QR code; card.keypair.publicKey is the heir.
// Fund the card for fees:
SystemProgram.transfer({ fromPubkey: owner, toPubkey: card.keypair.publicKey, lamports: FAMILY_CARD_FEE_LAMPORTS });

// Claim page (/claim?owner=…#key=…)
const { owner, keypair } = parseFamilyCardLink(window.location.href);
clearKeyFromAddressBar(); // PRD: clear the key from the address bar
```

The key lives only in the `#fragment`, which browsers never send to servers.
Never log it, store it or send it anywhere. The claim page must load no
analytics or third-party scripts.

The card signs its own transactions (no wallet adapter):

```ts
const tx = await kin.transaction(keypair.publicKey, await kin.requestClaim(keypair.publicKey, owner));
tx.sign(keypair);
await connection.sendRawTransaction(tx.serialize());
```

## Heir flow

```ts
const status = await fetch(`${API}/plans/${owner}`).then((r) => r.json());
// Too early? Show status.check_in_deadline (or claim.earliest_finalize_at) as a countdown.
await run(kin.requestClaim(heir, owner));
// Waiting: show status.claim.confirmations / required_confirmations
await run(kin.finalizeClaim(heir, owner));
// Then: explorerUrl("tx", sig) and offer a transfer to the heir's own wallet.
```

## Verifier flow

Share a link like `/verify?owner=<owner>`. The verifier connects the named
wallet; check it appears in `status.verifiers`.

```ts
await run(kin.confirm(verifier, owner, status.claim.claim_id));
```

Say before confirming: "I believe this person cannot respond." After: "This
moved no money to you."

## Polling

There is no push channel. Poll `GET /plans/{owner}` every 5 s while a screen
is open (or `fetchSnapshot`). Drive countdowns from `seconds_left` and a local
timer between polls; refresh when a countdown reaches 0.

## When things go wrong

Wrap every send in `try/catch` and show `friendlyError(err)`: it returns
`{ code, name, message, hint }` and never a raw error.

| Case (PRD) | Detect | Show |
| --- | --- | --- |
| Wallet not on devnet | `connection.rpcEndpoint` / wallet's cluster | How to switch the wallet to devnet |
| No SOL for fees | `name === "NoSolForFees"` or `getBalance(addr) < 10_000` | `DEVNET_FAUCET_URL` and the address to fund |
| Wallet request rejected | `name === "WalletRejected"` | "Nothing changed; try again" |
| Slow transaction | `name === "Slow"` or pending > 10 s | Pending state with `explorerUrl("tx", sig)`; disable the button |
| No internet | `name === "Offline"` | "The check-in was not sent." Never show it as done |
| Too early | `CheckInPeriodNotOver`, `WaitingPeriodNotOver`, `NotEnoughConfirmations` | The reason plus the countdown from the status |
| Stale claim | `ClaimIdMismatch`, `NoClaimPending` | Refresh the status |
| Card lost | – | Owner replaces the heir with `updatePeople` |

Program error codes and messages are in [PROGRAM.md](PROGRAM.md#errors), and
`GET /program` returns them too.

## Always say

Kin is not a legal will, relatives may dispute it, and a blockchain cannot
know that someone has died. Testnet only; addresses and balances are public.
