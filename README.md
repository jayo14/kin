<p align="center">
  <img src="frontend/public/brand/logo.svg" alt="inheritKin" height="72">
</p>

<h1 align="center">inheritKin</h1>

<p align="center">
  <img src="frontend/public/brand/mark.svg" alt="" height="28">
  <br>
  <a href="https://inheritkin.vercel.app"><b>inheritkin.vercel.app</b></a> · Solana devnet · test SOL
</p>

**Plan it once. Protect them always.** Your money, for your people, no fight.

inheritKin lets you save test SOL in a Solana program that passes it to someone you
choose if you go quiet. **Silence starts a warning, not an instant transfer.**
Built for the Lagos Hackathon, 11 December 2026, on **Solana devnet**.

| | |
| --- | --- |
| **Live app** | https://inheritkin.vercel.app |
| **Program on Solana Explorer** | [`DL58Scv5cihNwNV5CM9UqRVEoTpokPkZ1pEBM9NTHBPd`](https://explorer.solana.com/address/DL58Scv5cihNwNV5CM9UqRVEoTpokPkZ1pEBM9NTHBPd?cluster=devnet) (devnet) |
| Deploy transaction | [view on Explorer](https://explorer.solana.com/tx/2D2HoNWHep5eB3A9aX2hM8fJfWu9k1P3PsttQFmoeFSeiqH4T7GzEKh5oEaPYQj58rPT26xRtwFYV6mj73SJwAUD?cluster=devnet) |
| Wallet | Phantom, set to Solana devnet |
| Program | Rust, Anchor 1.2.2 |
| Web | Next.js, `@kin/sdk`, Phantom. Every action is signed in the browser and sent straight to the program |

> inheritKin is not a legal will, relatives may dispute it, and a blockchain cannot know that
> someone has died. Addresses and balances are public. Test SOL only.

## Demo video

<!--
  TO CHANGE THE VIDEO: replace the video ID  dQw4w9WgXcQ  in BOTH places below with the ID
  from your YouTube link (https://www.youtube.com/watch?v=<ID>  or  https://youtu.be/<ID>).
  GitHub cannot play videos inside a README, so this is a thumbnail that opens YouTube.
-->

<p align="center">
  <a href="https://www.youtube.com/watch?v=dQw4w9WgXcQ" title="Watch the inheritKin demo on YouTube">
    <img src="https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg" alt="Watch the inheritKin demo video on YouTube" width="560">
  </a>
  <br>
  <a href="https://www.youtube.com/watch?v=dQw4w9WgXcQ">Watch the demo on YouTube</a>
</p>

## The problem

Families can get locked out of a loved one's money for years. inheritKin does not recover bank
or pension money. It covers what a person chooses to save in inheritKin, and it makes the
hand-over automatic, but never instant: there is always a warning, and the owner can
cancel at any moment.

## Try it in about 3 minutes

You need Phantom with Testnet Mode on (Settings, Developer Settings, Testnet Mode, Solana
Devnet) and two Phantom accounts with free devnet SOL from https://faucet.solana.com.
Call them **A** (the owner) and **B** (the next of kin).

1. Open https://inheritkin.vercel.app, press **Create your vault**, and connect account **A**.
2. Step 1: tap **Use demo people**, type your name, then replace the next of kin's wallet
   address with the address of account **B**.
3. Steps 2 to 4: lock `0.1` test SOL, keep the three demo trusted people, and choose
   **Demo: every minute**. Approve in Phantom.
4. On your dashboard, note that **I'm Alive** rests for 10 seconds after each check-in.
   Press it once to see the countdown reset on chain. Then stop checking in for a minute.
5. Copy the link **For your next of kin** from the dashboard. Switch Phantom to account **B**
   and open it. Press **Ask for the money**.
6. Back on account **A**, you now have a request in progress. Press **I'm Alive** to see
   it cancelled. Then let it run again (steps 4 and 5) and carry on.
7. On account **B**, press **Demo only: approve with 2 random trusted people** (if the
   button is missing, the trusted people confirm from the **For your trusted people** link
   instead). When the wait ends, press **Collect the money**. The release page shows the real
   before and after balances and the transaction on Explorer.

Everything in that run is a real devnet transaction. Nothing is simulated except which two
of the three demo trusted wallets approve, which the demo button picks for you.

## Clone and run it

You need Git, Node 22 or newer, and pnpm (`corepack enable`, or `npm i -g pnpm`). Python 3.13
is only for the optional backend. Rust and Solana tools are only for changing the program.

**1. Clone**

```bash
git clone https://github.com/jayo14/kin.git
cd kin
```

**2. Frontend** (this is all you need; it talks to the program that is already live on devnet)

```bash
cd frontend
pnpm install
pnpm dev                 # open http://localhost:3000
```

Use Phantom on Solana devnet and follow "Try it in about 3 minutes" above.

**3. Backend** (optional: activity history and the calendar reminder)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload    # API docs at http://127.0.0.1:8000/docs
```

To show it in the web app, create `frontend/.env.local` containing
`NEXT_PUBLIC_KIN_API_URL=http://127.0.0.1:8000` and restart `pnpm dev`.

**4. Solana program** (optional: it is already deployed, you only need this to change it)

```bash
cd contracts
cargo build-sbf --arch v3 --manifest-path programs/kin/Cargo.toml
cargo test
```

This needs Rust, the Solana CLI and Anchor 1.2.2. See [contracts/README.md](contracts/README.md)
for the toolchain and for deploying your own copy to devnet. A new deploy gets a new program ID,
so run `scripts/sync.sh` afterwards.

## What is real, and what is not

| Real, on Solana devnet | Not built |
| --- | --- |
| Vault, deposit, withdraw, check-in, change next of kin | Mainnet, real money, naira cash-out |
| Request, 2-of-3 confirmations, waiting period, release | Email or SMS, death certificates, legal will |
| Early requests refused by the program; owner check-in cancels a request | Several next of kin with percentage shares (the program has one heir) |
| Phantom signing, live countdowns read from the cluster clock | A message for the next of kin, family-card claim in the web app |

Names are kept on the device that typed them (the chain only stores addresses). Names also
travel inside the share links so the next of kin and trusted people see who a vault is from.

## The rule (enforced by the program)

| Person | What they do | What they can never do |
| --- | --- | --- |
| Owner | Saves, checks in, withdraws, chooses the heir and verifiers | Recover money after a completed claim |
| Heir | Requests and completes a claim | Take money while the owner is active |
| Verifier (3 people) | Confirms that something has happened; 2 are needed | Move or receive money |

1. The owner misses the check-in period.
2. The heir requests the money, which starts the waiting period.
3. The owner can cancel at any time before completion by doing any owner action.
4. After the waiting period, the heir completes the claim if 2 of 3 verifiers have confirmed.
5. Without 2 confirmations, the heir can complete it only after the longer fallback wait.

Demo timers: 60 s check-in, 60 s wait, 180 s fallback.

### How it is built

```
  Phantom (browser)  -->  @kin/sdk  -->  kin program on Solana devnet
        signs                builds           holds the SOL in one account per owner
```

- The web app has no server of its own and needs no database. It reads the vault account
  from Solana and uses the cluster clock for every countdown.
- `backend/` is an optional read-only API (activity history, calendar reminder). The live
  site does not need it.
- Timers are counted in seconds by the cluster. Demo: 60 s check-in, 60 s wait, 180 s fallback.
- Devnet refuses programs built for SBPF v0 to v2, so the program is built with `--arch v3`.

## Repository

```
kin/
  contracts/            Anchor workspace
    programs/kin/src/   the program and its rule tests
    tests/              LiteSVM tests against the compiled program
    sdk/                @kin/sdk: TypeScript client for the web app
  idl/kin.json          interface the web app imports (+ kin.ts types)
  backend/              FastAPI service: status, deadlines, reminder, activity
  frontend/             Next.js web app
  docs/
    PROGRAM.md          accounts, instructions, errors, events
    API.md              endpoints with examples
    INTEGRATION.md      how the web app uses the SDK and API
    openapi.json        API contract
  scripts/sync.sh       rebuild + push IDL/program ID to every consumer
  render.yaml           API hosting on Render
```

## Build and test everything

```bash
# Program
cd contracts && cargo build-sbf --arch v3 --manifest-path programs/kin/Cargo.toml && cargo test && cd ..

# SDK
cd contracts/sdk && npm install && npm test && cd ../..

# API
cd backend && python3 -m pytest && cd ..
```

See [contracts/README.md](contracts/README.md) for the live end-to-end run against a local
validator. Optional web settings are in `frontend/.env.example`.

## Tests

| Suite | Count | Command |
| --- | --- | --- |
| Program rule unit tests | 10 | `cd contracts && cargo test -p kin` |
| Program integration (LiteSVM, real `kin.so`) | 27 (+1 fixture export) | `cd contracts && cargo test -p kin-tests` |
| SDK unit tests | 7 | `cd contracts/sdk && npm test` |
| API tests | 50 | `cd backend && python -m pytest` |
| Live end-to-end (validator + SDK + API) | 1 flow | `cd contracts/sdk && npm run e2e` |

Every PRD acceptance test except "family card claim works on a real phone" is
automated; see [PROGRAM.md](docs/PROGRAM.md#tests).

## Libraries, templates and AI assistants

- Program: `anchor-lang` 1.2.2; tests: `litesvm` 0.18, `solana-*` crates
- SDK: `@anchor-lang/core` 1.2.2, `@solana/web3.js` 1.x, `bn.js`, `bs58`; `tsx` for tests
- API: FastAPI, Pydantic, `pydantic-settings`, `httpx`, `solders`, Uvicorn; `pytest`
- Web: Next.js from `create-next-app`
- AI assistance: Claude (Claude Code) was used as a coding assistant on parts of the program, tests, API, SDK, web app and docs

## Security notes

- No private keys or recovery phrases are in this repository; keypairs are git-ignored.
- The web app signs only with the user's own Phantom wallet.
- The demo-only approval button needs the private keys of three throwaway devnet wallets in
  an environment variable. They end up in the website, hold only test SOL, and must never be
  a real wallet. Leave the variable unset and the button disappears.
- The API holds no keys and signs nothing.
- The program is unaudited. Testnet only.

## Team

Built by:

- **Samuel John**: [@jayo14](https://github.com/jayo14)
- **Owoseni Bukola**: [@bukola2005](https://github.com/bukola2005)
