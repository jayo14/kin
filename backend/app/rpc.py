"""A minimal async Solana JSON-RPC client: only the calls Kin needs."""

from __future__ import annotations

import base64
import itertools
import struct
from dataclasses import dataclass
from typing import Any

import httpx

CLOCK_SYSVAR = "SysvarC1ock11111111111111111111111111111111"


class RpcError(RuntimeError):
    """The RPC node could not be reached or returned an error."""


@dataclass(frozen=True)
class AccountInfo:
    lamports: int
    owner: str
    data: bytes


class SolanaRpc:
    def __init__(self, url: str, client: httpx.AsyncClient):
        self.url = url
        self._client = client
        self._ids = itertools.count(1)
        self._rent_cache: dict[int, int] = {}

    async def call(self, method: str, params: list[Any] | None = None) -> Any:
        payload = {"jsonrpc": "2.0", "id": next(self._ids), "method": method, "params": params or []}
        try:
            response = await self._client.post(self.url, json=payload)
            response.raise_for_status()
            body = response.json()
        except (httpx.HTTPError, ValueError) as exc:
            raise RpcError(f"{method} failed: {exc}") from exc
        if "error" in body:
            raise RpcError(f"{method} failed: {body['error'].get('message', body['error'])}")
        return body.get("result")

    async def get_multiple_accounts(self, addresses: list[str]) -> list[AccountInfo | None]:
        result = await self.call(
            "getMultipleAccounts",
            [addresses, {"encoding": "base64", "commitment": "confirmed"}],
        )
        return [_account(value) for value in result["value"]]

    async def get_minimum_balance_for_rent_exemption(self, size: int) -> int:
        if size not in self._rent_cache:
            self._rent_cache[size] = int(
                await self.call("getMinimumBalanceForRentExemption", [size])
            )
        return self._rent_cache[size]

    async def get_program_accounts(
        self, program_id: str, data_size: int, memcmp: list[tuple[int, str]]
    ) -> list[tuple[str, AccountInfo]]:
        filters: list[dict[str, Any]] = [{"dataSize": data_size}]
        filters += [{"memcmp": {"offset": offset, "bytes": value}} for offset, value in memcmp]
        result = await self.call(
            "getProgramAccounts",
            [program_id, {"encoding": "base64", "commitment": "confirmed", "filters": filters}],
        )
        accounts = []
        for item in result:
            info = _account(item["account"])
            if info is not None:
                accounts.append((item["pubkey"], info))
        return accounts

    async def get_signatures_for_address(self, address: str, limit: int) -> list[dict[str, Any]]:
        return await self.call(
            "getSignaturesForAddress", [address, {"limit": limit, "commitment": "confirmed"}]
        )

    async def get_transaction(self, signature: str) -> dict[str, Any] | None:
        return await self.call(
            "getTransaction",
            [
                signature,
                {
                    "encoding": "json",
                    "commitment": "confirmed",
                    "maxSupportedTransactionVersion": 0,
                },
            ],
        )


def _account(value: dict[str, Any] | None) -> AccountInfo | None:
    if value is None:
        return None
    data_b64, _encoding = value["data"]
    return AccountInfo(
        lamports=int(value["lamports"]),
        owner=value["owner"],
        data=base64.b64decode(data_b64),
    )


def clock_unix_timestamp(clock: AccountInfo) -> int:
    """Reads ``unix_timestamp`` from the Clock sysvar (offset 32)."""
    return struct.unpack_from("<q", clock.data, 32)[0]
