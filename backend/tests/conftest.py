"""Shared fixtures: a fake Solana RPC and real program data exported by
``contracts/tests/tests/fixtures.rs``."""

from __future__ import annotations

import base64
import json
from pathlib import Path
from typing import Any

import pytest
from fastapi.testclient import TestClient

from app.config import Settings, get_settings
from app.main import create_app, get_rpc
from app.plan import PLAN_SIZE, Plan, encode_plan, plan_address
from app.rpc import CLOCK_SYSVAR, AccountInfo, RpcError

FIXTURE = json.loads((Path(__file__).parent / "fixtures" / "program.json").read_text())
PROGRAM_ID = FIXTURE["program_id"]
RENT = FIXTURE["rent_reserve"]
SOL = 1_000_000_000

OWNER = "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU"
HEIR = "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM"
VERIFIERS = (
    "HN7cABqLq46Es1jh92dQQisAq662SmxELLLsHHe4YWrH",
    "4Nd1mBQtrMJVYVfKf2PJy9NZUZdTAsp7D4xWLs4gDB4T",
    "CktRuQ2mttgRGkXJtyksdKHjUdc2C4TgDzyB98oEzy8",
)
EMPTY = "11111111111111111111111111111111"


def clock_account(unix: int) -> AccountInfo:
    data = bytearray(40)
    data[32:40] = unix.to_bytes(8, "little", signed=True)
    return AccountInfo(lamports=1, owner="Sysvar1111111111111111111111111111111111111", data=bytes(data))


def make_plan(**overrides: Any) -> Plan:
    values: dict[str, Any] = dict(
        owner=OWNER,
        heir=HEIR,
        verifiers=VERIFIERS,
        check_in_period=60,
        grace_period=60,
        fallback_wait=180,
        last_check_in=1_000_000,
        claim_requested_at=0,
        claim_id=0,
        confirmed=(False, False, False),
        bump=254,
    )
    values.update(overrides)
    return Plan(**values)


class FakeRpc:
    """In-memory stand-in for :class:`app.rpc.SolanaRpc`."""

    def __init__(self) -> None:
        self.accounts: dict[str, AccountInfo] = {}
        self.now = 1_000_030
        self.signatures: dict[str, list[dict[str, Any]]] = {}
        self.transactions: dict[str, dict[str, Any]] = {}
        self.fail = False

    def put_plan(self, plan: Plan, saved: int = 2 * SOL) -> str:
        address = str(plan_address(plan.owner, PROGRAM_ID))
        self.accounts[address] = AccountInfo(
            lamports=RENT + saved, owner=PROGRAM_ID, data=encode_plan(plan)
        )
        return address

    def _check(self) -> None:
        if self.fail:
            raise RpcError("node unavailable")

    async def get_multiple_accounts(self, addresses: list[str]):
        self._check()
        return [
            clock_account(self.now) if a == CLOCK_SYSVAR else self.accounts.get(a)
            for a in addresses
        ]

    async def get_minimum_balance_for_rent_exemption(self, size: int) -> int:
        self._check()
        assert size == PLAN_SIZE
        return RENT

    async def get_program_accounts(self, program_id, data_size, memcmp):
        self._check()
        from solders.pubkey import Pubkey

        out = []
        for address, info in self.accounts.items():
            if info.owner != program_id or len(info.data) != data_size:
                continue
            if all(info.data[o : o + 32] == bytes(Pubkey.from_string(v)) for o, v in memcmp):
                out.append((address, info))
        return out

    async def get_signatures_for_address(self, address: str, limit: int):
        self._check()
        return self.signatures.get(address, [])[:limit]

    async def get_transaction(self, signature: str):
        self._check()
        return self.transactions.get(signature)


@pytest.fixture
def settings() -> Settings:
    return Settings(program_id=PROGRAM_ID, rpc_url="http://rpc.invalid", web_url="https://kin.example")


@pytest.fixture
def rpc() -> FakeRpc:
    return FakeRpc()


@pytest.fixture
def client(rpc: FakeRpc, settings: Settings) -> TestClient:
    app = create_app()
    app.dependency_overrides[get_rpc] = lambda: rpc
    app.dependency_overrides[get_settings] = lambda: settings
    return TestClient(app)


def snapshot(label: str) -> dict[str, Any]:
    for snap in FIXTURE["snapshots"]:
        if snap["label"] == label:
            return {**snap, "bytes": base64.b64decode(snap["data"])}
    raise KeyError(label)
