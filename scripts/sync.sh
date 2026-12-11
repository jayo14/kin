#!/usr/bin/env bash
# Rebuilds the program and pushes its IDL and program ID to every consumer:
# idl/, the TypeScript SDK, the backend, the Rust test client and the
# backend's program fixtures. Run it after any program change, and after
# `anchor keys sync` when you deploy with your own program keypair.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT/contracts"

PROGRAM_ID="$(grep -oP 'declare_id!\("\K[^"]+' programs/kin/src/lib.rs)"
echo "program ID: $PROGRAM_ID"

echo "› building the program (SBF)"
cargo build-sbf --arch v3 --manifest-path programs/kin/Cargo.toml

echo "› generating the IDL"
anchor idl build -p kin -o "$ROOT/idl/kin.json" -t "$ROOT/idl/kin.ts"
rm -f "$ROOT/idl/kin_errors.ts"

echo "› updating consumers"
sed -i -E "s/^(pub const PROGRAM_ID: Address = Address::from_str_const\(\")[^\"]+/\1$PROGRAM_ID/" tests/src/lib.rs
cp "$ROOT/idl/kin.json" "$ROOT/backend/app/kin_idl.json"
(cd sdk && node scripts/sync-idl.mjs)

echo "› re-running program tests and exporting fixtures"
KIN_WRITE_FIXTURES=1 cargo test

echo "› exporting the OpenAPI contract"
(cd "$ROOT/backend" && .venv/bin/python -m scripts.export_openapi)

echo "done"
