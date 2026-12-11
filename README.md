# Kin

Save test SOL in a Solana program that passes it to someone you choose if you
go quiet. **Silence starts a warning, not an instant transfer.**

A Solana **devnet** prototype built for the Lagos Hackathon, 11 December 2026.
Kin is not a legal will, relatives may dispute it, and a blockchain cannot
know that someone has died. Addresses and balances are public.

| | |
| --- | --- |
| Chain | Solana devnet |
| Program ID | `BpLTeh8MhwuaKFpMg2oYZtkUzGgZcYnVWEWHp8xVe3D` (**not yet deployed**; see below) |
| Program | Rust, Anchor 1.2.2 |
| API | Python, FastAPI, solders; read-only, no database |
| Web | Next.js (in `frontend/`) |

> The program ID above is the one this repository is currently built for; its
> keypair is not in the repository, so it has not been deployed. Deploy with
> your own program keypair by following [Deploy to devnet](contracts/README.md#deploy-to-devnet),
> then put the new ID and its explorer link
> (`https://explorer.solana.com/address/<ID>?cluster=devnet`) in this table.

## The rule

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

## Quick start

```bash
# Program: build and run all program tests
cd contracts
cargo build-sbf --manifest-path programs/kin/Cargo.toml
cargo test

# SDK
cd sdk && npm install && npm test && cd ../..

# API
cd backend
python -m venv .venv && . .venv/bin/activate
pip install -r requirements-dev.txt
python -m pytest
uvicorn app.main:app --reload     # http://127.0.0.1:8000/docs
```

See [contracts/README.md](contracts/README.md) for the toolchain, the live
end-to-end run against a local validator, and deploying to devnet.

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
- AI assistant: Claude (Claude Code) helped write the program, tests, API, SDK and docs

## Security notes

- No private keys or recovery phrases are in this repository; keypairs are
  git-ignored.
- The API holds no keys and signs nothing.
- Family card keys live only in the link's `#fragment` and are never sent to
  a server.
- The program is unaudited. Testnet only.
