# Kin API reference

A small, read-only FastAPI service (`backend/`). It reads the `Plan` account
from a Solana RPC and turns it into a status, deadlines and next actions. It
holds no keys, signs nothing and has no database: **the Plan account is the
data**. Money actions are signed in the browser and sent straight to the
program, so they keep working if this service is down.

- Interactive docs: `GET /docs` (Swagger UI) and `GET /redoc`
- Machine-readable contract: `GET /openapi.json`, committed as
  [`docs/openapi.json`](openapi.json) (a test fails if it goes stale)

## Conventions

- **Times** are Unix seconds measured by the **cluster clock**, so countdowns
  match what the program enforces. Each response includes `now`. A time is
  returned as a `Moment`:

  ```json
  { "unix": 1765450060, "iso": "2025-12-11T10:47:40Z", "seconds_left": 30, "passed": false }
  ```

- **Amounts** are lamports (1 SOL = 1 000 000 000). `balance_sol` is a convenience.
- **Errors** are `{"detail": "<sentence>"}`:

  | Status | When |
  | --- | --- |
  | 400 | A path or query value is not a valid Solana address, or `/plans` got the wrong filters |
  | 404 | The wallet has no Kin plan (never created, or already claimed or closed) |
  | 422 | A query parameter is out of range (e.g. `limit=0`) |
  | 502 | The Solana RPC failed; the detail says why |

- CORS allows `GET` from `KIN_CORS_ORIGINS` (default `*`).

## Endpoints

| Method and path | Purpose |
| --- | --- |
| [`GET /health`](#get-health) | Service is up and which program ID it reads |
| [`GET /program`](#get-program) | Program constants, timer presets and error codes |
| [`GET /plans/{owner}`](#get-plansowner) | Status, balance, deadlines and who can act next |
| [`GET /plans/{owner}/reminder.ics`](#get-plansownerreminderics) | Calendar reminder before the check-in deadline |
| [`GET /plans/{owner}/activity`](#get-plansowneractivity) | Activity history from past transactions |
| [`GET /plans?heir=` / `?verifier=`](#get-plans) | Find plans that name a wallet |

### GET /health

```json
{ "status": "ok", "program_id": "DL58Scv5cihNwNV5CM9UqRVEoTpokPkZ1pEBM9NTHBPd", "cluster": "devnet", "version": "0.1.0" }
```

### GET /program

Constants the web app needs to build transactions and explain errors.

```json
{
  "program_id": "DL58Scv5cihNwNV5CM9UqRVEoTpokPkZ1pEBM9NTHBPd",
  "cluster": "devnet",
  "rpc_url": "https://api.devnet.solana.com",
  "plan_seed": "plan",
  "plan_account_size": 216,
  "required_confirmations": 2,
  "min_period_seconds": 30,
  "presets": [
    { "name": "demo", "timers": { "check_in_period": 60, "grace_period": 60, "fallback_wait": 180 } },
    { "name": "real", "timers": { "check_in_period": 15552000, "grace_period": 2592000, "fallback_wait": 31536000 } }
  ],
  "errors": [
    { "code": 6000, "name": "InvalidHeir", "message": "The heir must be a real wallet and cannot be the owner." },
    { "code": 6009, "name": "CheckInPeriodNotOver", "message": "The owner has checked in recently; the check-in period has not passed yet." }
  ]
}
```

(`errors` lists all 18 program errors; two are shown.)

### GET /plans/{owner}

Answers the question every screen starts with: *who gets the money, and what
happens next, by when.* `owner` is the owner's wallet address.

**`phase`** is one of:

| Phase | Meaning | Who can act |
| --- | --- | --- |
| `active` | Owner checked in recently | Owner only; heir waits for `check_in_deadline` |
| `claimable` | Check-in period passed | Heir can `request_claim`; owner can still check in |
| `claim_pending` | Claim requested, waiting | Verifiers `confirm`; owner can cancel; heir waits for `claim.earliest_finalize_at` |
| `claim_ready` | Release rule met | Heir can `finalize_claim`; owner can still cancel |

**`next_actions`** lists what each person can do now or later. Each entry has
`role` (`owner`/`heir`/`verifier`), `wallet` (who must sign), `action` (the
program instruction), `available_now`, `available_at` (a `Moment` when it
opens, or `null`) and a `description`.

Example (claim pending, 1 of 2 confirmations):

```json
{
  "owner": "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
  "plan_address": "9T9bSuLAKfTduy6h3MWX8YLfi4fToHVHT1Ub2NnXLkam",
  "program_id": "DL58Scv5cihNwNV5CM9UqRVEoTpokPkZ1pEBM9NTHBPd",
  "heir": "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM",
  "verifiers": [
    { "slot": 0, "address": "HN7cABqLq46Es1jh92dQQisAq662SmxELLLsHHe4YWrH", "confirmed": true },
    { "slot": 1, "address": "4Nd1mBQtrMJVYVfKf2PJy9NZUZdTAsp7D4xWLs4gDB4T", "confirmed": false },
    { "slot": 2, "address": "CktRuQ2mttgRGkXJtyksdKHjUdc2C4TgDzyB98oEzy8", "confirmed": false }
  ],
  "has_verifiers": true,
  "phase": "claim_pending",
  "summary": "9WzD…AWWM has requested the money. Unless the owner checks in, 9WzD…AWWM can complete the claim in 2 minutes. 1 of 2 verifier confirmations so far.",
  "balance_lamports": 2000000000,
  "balance_sol": 2.0,
  "rent_reserve_lamports": 885800,
  "total_lamports": 2000885800,
  "timers": { "check_in_period": 60, "grace_period": 60, "fallback_wait": 180 },
  "last_check_in":     { "unix": 1765449900, "iso": "2025-12-11T10:45:00Z", "seconds_left": 0, "passed": true },
  "check_in_deadline": { "unix": 1765449960, "iso": "2025-12-11T10:46:00Z", "seconds_left": 0, "passed": true },
  "claim_id": 1,
  "claim": {
    "claim_id": 1,
    "requested_at":         { "unix": 1765450000, "iso": "2025-12-11T10:46:40Z", "seconds_left": 0,   "passed": true },
    "release_at":           { "unix": 1765450060, "iso": "2025-12-11T10:47:40Z", "seconds_left": 30,  "passed": false },
    "fallback_at":          { "unix": 1765450180, "iso": "2025-12-11T10:49:40Z", "seconds_left": 150, "passed": false },
    "confirmations": 1,
    "required_confirmations": 2,
    "earliest_finalize_at": { "unix": 1765450180, "iso": "2025-12-11T10:49:40Z", "seconds_left": 150, "passed": false },
    "can_finalize": false
  },
  "next_actions": [
    { "role": "owner", "wallet": "7xKX…", "action": "check_in", "available_now": true, "available_at": null,
      "description": "Cancels the pending claim. Resets the check-in timer." },
    { "role": "owner", "wallet": "7xKX…", "action": "deposit", "available_now": true, "available_at": null,
      "description": "Saves more SOL. Counts as a check-in." },
    { "role": "owner", "wallet": "7xKX…", "action": "withdraw", "available_now": true, "available_at": null,
      "description": "Takes saved SOL back. Counts as a check-in." },
    { "role": "verifier", "wallet": "4Nd1…", "action": "confirm", "available_now": true, "available_at": null,
      "description": "Verifier 2 (4Nd1…DB4T) can confirm claim 1. This moves no money to them." },
    { "role": "verifier", "wallet": "CktR…", "action": "confirm", "available_now": true, "available_at": null,
      "description": "Verifier 3 (CktR…Ezy8) can confirm claim 1. This moves no money to them." },
    { "role": "heir", "wallet": "9WzD…", "action": "finalize_claim", "available_now": false,
      "available_at": { "unix": 1765450180, "iso": "2025-12-11T10:49:40Z", "seconds_left": 150, "passed": false },
      "description": "Sends everything in the plan to the heir and closes it." }
  ],
  "now": { "unix": 1765450030, "iso": "2025-12-11T10:47:10Z", "seconds_left": 0, "passed": true },
  "explorer_url": "https://explorer.solana.com/address/9T9bSuLAKfTduy6h3MWX8YLfi4fToHVHT1Ub2NnXLkam?cluster=devnet"
}
```

(`wallet` values are shortened here; the API returns full addresses.)

Field notes:

- `claim` is `null` unless a claim is pending. Pass `claim.claim_id` to the
  verifier's `confirm(claim_id)`.
- `earliest_finalize_at` is `release_at` once 2 verifiers have confirmed (or
  for a plan with no verifiers), otherwise `fallback_at`.
- `balance_lamports` excludes the rent reserve; `total_lamports` is what a
  completed claim pays the heir.

### GET /plans/{owner}/reminder.ics

Returns `text/calendar` (`kin-check-in.ics`): one event that ends at the
check-in deadline, with an alarm. Download it again after each check-in.

| Query | Default | Meaning |
| --- | --- | --- |
| `lead` | a sixth of the check-in period, at most 7 days | Seconds before the deadline that the event starts |

The event links to `KIN_WEB_URL/owner` and repeats the "not a legal will"
notice.

### GET /plans/{owner}/activity

Program events from the plan's recent transactions, newest first. Works after
a plan is claimed or closed, since history stays onchain. Failed transactions
are skipped.

| Query | Default | Range |
| --- | --- | --- |
| `limit` | 20 | 1–50 transactions to scan |

```json
{
  "plan_address": "9T9bSuLAKfTduy6h3MWX8YLfi4fToHVHT1Ub2NnXLkam",
  "events": [
    { "signature": "2SGe…", "slot": 412, "block_time": 1765450200, "event": "Claimed",
      "data": { "owner": "7xKX…", "heir": "9WzD…", "claim_id": 3, "amount": 1002389240, "timestamp": 1765450200 } },
    { "signature": "5kQa…", "slot": 101, "block_time": 1765449900, "event": "Deposited",
      "data": { "owner": "7xKX…", "amount": 1000000000, "balance": 1000000000, "cancelled_claim": false, "timestamp": 1765449900 } }
  ]
}
```

Event names and fields are listed in [PROGRAM.md](PROGRAM.md#events).

### GET /plans

Finds plans that name a wallet, so a family card or verifier link can find
its plan from the wallet alone. Give exactly one of:

| Query | Meaning |
| --- | --- |
| `heir` | Plans where this wallet is the heir |
| `verifier` | Plans where this wallet is one of the verifiers |

```json
{
  "plans": [
    { "owner": "7xKX…", "plan_address": "9T9b…", "heir": "9WzD…",
      "verifiers": ["HN7c…", "4Nd1…", "CktR…"], "phase": "active",
      "balance_lamports": 2000000000, "claim_id": 0 }
  ]
}
```

This uses `getProgramAccounts`, which some RPC providers rate-limit; prefer
putting the owner address in links where you can.

## Configuration

Environment variables (or a `.env` file in `backend/`):

| Variable | Default | Meaning |
| --- | --- | --- |
| `KIN_RPC_URL` | `https://api.devnet.solana.com` | Solana JSON-RPC endpoint |
| `KIN_PROGRAM_ID` | the address in the bundled IDL | Deployed program ID |
| `KIN_CLUSTER` | `devnet` | Cluster name for explorer links |
| `KIN_WEB_URL` | `http://localhost:3000` | Web app URL, used in reminders |
| `KIN_CORS_ORIGINS` | `["*"]` | JSON list of allowed origins |
| `KIN_RPC_TIMEOUT` | `10` | Seconds before an RPC call times out |
