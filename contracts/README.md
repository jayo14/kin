# Kin contracts

The `kin` Anchor program, its tests and the TypeScript SDK.
Reference: [`docs/PROGRAM.md`](../docs/PROGRAM.md).

```
contracts/
  Anchor.toml
  programs/kin/src/
    lib.rs      instructions and account constraints
    state.rs    Plan account, the release rule and its unit tests
    errors.rs   error codes with human messages
    events.rs   events
  tests/        LiteSVM integration tests that run the compiled kin.so
  sdk/          @kin/sdk for the web app
```

## Toolchain

| Tool | Version used |
| --- | --- |
| Rust | 1.97.1 (LiteSVM needs ≥ 1.97.1) |
| Solana / Agave CLI | 4.0.0 (`cargo build-sbf`, platform-tools v1.53) |
| Anchor CLI | 1.2.2 (`cargo install anchor-cli --version 1.2.2 --locked`) |
| Node | 22 |

## Build and test

```bash
cd contracts
cargo build-sbf --manifest-path programs/kin/Cargo.toml   # target/deploy/kin.so
cargo test                                                # 10 unit + 27 LiteSVM tests
```

Or run `../scripts/sync.sh`, which builds, regenerates the IDL, updates the
SDK, backend and fixtures, and runs the tests.

## Live end-to-end

```bash
solana-test-validator --reset \
  --bpf-program DL58Scv5cihNwNV5CM9UqRVEoTpokPkZ1pEBM9NTHBPd target/deploy/kin.so
# in another shell, optionally with the API running on :8000 against the validator
cd sdk && npm install
KIN_API_URL=http://127.0.0.1:8000 npm run e2e
```

## Deploy to devnet

Devnet refuses SBPF v0 to v2 programs, so the build must use `--arch v3` (`../scripts/sync.sh` does).

```bash
solana config set --url devnet
solana airdrop 2                                   # or https://faucet.solana.com
solana-keygen new -o target/deploy/kin-keypair.json # your own program key
anchor keys sync && ../scripts/sync.sh
solana program deploy target/deploy/kin.so --program-id target/deploy/kin-keypair.json --url devnet
```

Then set `KIN_PROGRAM_ID` for the API (or rely on the synced IDL) and commit
the updated `idl/`. Never commit keypairs; `.gitignore` excludes them.
