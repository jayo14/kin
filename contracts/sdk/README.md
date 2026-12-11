# @kin/sdk

TypeScript client for the `kin` program, for the web app: PDAs, instruction
builders for every instruction, plan reads with a timeline, family cards and
friendly error messages.

```bash
# from frontend/
npm install --install-links ../contracts/sdk
```

```ts
import { KinClient, DEMO_TIMERS, friendlyError } from "@kin/sdk";

const kin = new KinClient(connection);
const ix = await kin.createPlan({ owner, heir, timers: DEMO_TIMERS });
const snapshot = await kin.fetchSnapshot(owner); // plan + balances + timeline
```

| Export | What |
| --- | --- |
| `KinClient` | `createPlan`, `deposit`, `withdraw`, `checkIn`, `updatePeople`, `closePlan`, `requestClaim`, `confirm`, `finalizeClaim` (each returns a `TransactionInstruction`); `fetchPlan`, `fetchSnapshot`, `decodePlan`, `transaction` |
| `planAddress(owner)` | The plan PDA |
| `planTimeline(plan, saved, now)` | Phase, deadlines, `canRequest`, `canFinalize` (mirrors the program) |
| `createFamilyCard`, `parseFamilyCardLink`, `clearKeyFromAddressBar` | Family card links (key in the `#fragment`) |
| `friendlyError(err)` | `{ code, name, message, hint }` for any wallet, RPC or program error |
| `DEMO_TIMERS`, `REAL_TIMERS`, `PROGRAM_ID`, `KinErrorCode`, `explorerUrl`, `DEVNET_FAUCET_URL` | Constants |

Guide: [`docs/INTEGRATION.md`](../../docs/INTEGRATION.md).

## Scripts

```bash
npm test            # unit tests (no network)
npm run typecheck
npm run e2e         # full flow against a running validator; see scripts/e2e.ts
npm run sync-idl    # copy ../../idl into src/idl (scripts/sync.sh does this)
```
