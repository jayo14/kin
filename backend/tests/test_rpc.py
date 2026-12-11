import asyncio
import base64
import json

import httpx
import pytest

from app.rpc import CLOCK_SYSVAR, RpcError, SolanaRpc, clock_unix_timestamp


def run(coro):
    return asyncio.run(coro)


def make_rpc(handler):
    calls = []

    async def wrapped(request: httpx.Request):
        body = json.loads(request.content)
        calls.append(body)
        return handler(body)

    async def build():
        client = httpx.AsyncClient(transport=httpx.MockTransport(wrapped))
        return SolanaRpc("https://rpc.test", client)

    return run(build()), calls


def ok(result):
    return httpx.Response(200, json={"jsonrpc": "2.0", "id": 1, "result": result})


def test_get_multiple_accounts_decodes_base64():
    clock = bytearray(40)
    clock[32:40] = (1_700_000_123).to_bytes(8, "little")
    value = [
        {"lamports": 5, "owner": "Prog", "data": [base64.b64encode(b"abc").decode(), "base64"]},
        None,
        {"lamports": 1, "owner": "Sysvar", "data": [base64.b64encode(bytes(clock)).decode(), "base64"]},
    ]
    rpc, calls = make_rpc(lambda body: ok({"context": {"slot": 1}, "value": value}))
    a, missing, c = run(rpc.get_multiple_accounts(["A", "B", CLOCK_SYSVAR]))
    assert (a.lamports, a.owner, a.data) == (5, "Prog", b"abc")
    assert missing is None
    assert clock_unix_timestamp(c) == 1_700_000_123
    assert calls[0]["method"] == "getMultipleAccounts"
    assert calls[0]["params"][1]["encoding"] == "base64"


def test_rent_is_cached():
    rpc, calls = make_rpc(lambda body: ok(2_394_240))
    assert run(rpc.get_minimum_balance_for_rent_exemption(216)) == 2_394_240
    assert run(rpc.get_minimum_balance_for_rent_exemption(216)) == 2_394_240
    assert len(calls) == 1


def test_program_accounts_filters():
    data = base64.b64encode(b"x" * 4).decode()
    rpc, calls = make_rpc(
        lambda body: ok([{"pubkey": "P1", "account": {"lamports": 9, "owner": "Prog", "data": [data, "base64"]}}])
    )
    [(address, info)] = run(rpc.get_program_accounts("Prog", 216, [(40, "Heir")]))
    assert address == "P1" and info.lamports == 9
    filters = calls[0]["params"][1]["filters"]
    assert filters == [{"dataSize": 216}, {"memcmp": {"offset": 40, "bytes": "Heir"}}]


def test_rpc_error_payload():
    rpc, _ = make_rpc(
        lambda body: httpx.Response(200, json={"jsonrpc": "2.0", "id": 1, "error": {"code": -32602, "message": "bad"}})
    )
    with pytest.raises(RpcError, match="bad"):
        run(rpc.call("getSlot"))


def test_http_failure():
    rpc, _ = make_rpc(lambda body: httpx.Response(503, text="down"))
    with pytest.raises(RpcError):
        run(rpc.call("getSlot"))


def test_transaction_params():
    rpc, calls = make_rpc(lambda body: ok(None))
    assert run(rpc.get_transaction("sig")) is None
    assert calls[0]["params"][1]["maxSupportedTransactionVersion"] == 0
    rpc2, calls2 = make_rpc(lambda body: ok([]))
    assert run(rpc2.get_signatures_for_address("addr", 7)) == []
    assert calls2[0]["params"][1]["limit"] == 7
