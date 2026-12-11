import base64

from app.plan import plan_address

from .conftest import (
    FIXTURE,
    HEIR,
    OWNER,
    PROGRAM_ID,
    RENT,
    SOL,
    VERIFIERS,
    make_plan,
)


def test_health(client):
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json() == {"status": "ok", "program_id": PROGRAM_ID, "cluster": "devnet", "version": "0.1.0"}


def test_program_info(client):
    body = client.get("/program").json()
    assert body["program_id"] == PROGRAM_ID
    assert body["plan_seed"] == "plan"
    assert body["plan_account_size"] == 216
    assert body["required_confirmations"] == 2
    presets = {p["name"]: p["timers"] for p in body["presets"]}
    assert presets["demo"] == {"check_in_period": 60, "grace_period": 60, "fallback_wait": 180}
    assert presets["real"]["check_in_period"] == 180 * 86_400
    codes = {e["code"]: e["name"] for e in body["errors"]}
    assert codes[6009] == "CheckInPeriodNotOver"


def test_plan_status(client, rpc):
    address = rpc.put_plan(make_plan(last_check_in=1_000_000))
    rpc.now = 1_000_030
    r = client.get(f"/plans/{OWNER}")
    assert r.status_code == 200
    body = r.json()
    assert body["plan_address"] == address
    assert body["phase"] == "active"
    assert body["balance_lamports"] == 2 * SOL
    assert body["rent_reserve_lamports"] == RENT
    assert body["check_in_deadline"]["seconds_left"] == 30
    assert body["now"]["unix"] == 1_000_030
    assert body["claim"] is None
    assert body["verifiers"][0]["address"] == VERIFIERS[0]


def test_plan_status_with_claim(client, rpc):
    rpc.put_plan(make_plan(claim_requested_at=1_000_000, claim_id=3, confirmed=(True, True, False)))
    rpc.now = 1_000_060
    body = client.get(f"/plans/{OWNER}").json()
    assert body["phase"] == "claim_ready"
    assert body["claim"]["claim_id"] == 3
    assert body["claim"]["can_finalize"] is True
    heir_actions = [a for a in body["next_actions"] if a["role"] == "heir"]
    assert heir_actions == [
        {
            "role": "heir",
            "wallet": HEIR,
            "action": "finalize_claim",
            "available_now": True,
            "available_at": None,
            "description": "Sends everything in the plan to the heir and closes it.",
        }
    ]


def test_plan_status_from_real_program_bytes(client, rpc):
    snap = next(s for s in FIXTURE["snapshots"] if s["label"] == "claim_pending")
    from app.rpc import AccountInfo

    rpc.accounts[FIXTURE["plan_address"]] = AccountInfo(
        lamports=snap["lamports"], owner=PROGRAM_ID, data=base64.b64decode(snap["data"])
    )
    rpc.now = snap["now"] + 10
    body = client.get(f"/plans/{FIXTURE['owner']}").json()
    assert body["phase"] == "claim_pending"
    assert body["claim"]["confirmations"] == 1
    assert body["balance_lamports"] == 2 * SOL


def test_unknown_plan_is_404(client):
    r = client.get(f"/plans/{OWNER}")
    assert r.status_code == 404
    assert r.json() == {"detail": "This wallet has no Kin plan."}


def test_account_owned_by_other_program_is_404(client, rpc):
    address = rpc.put_plan(make_plan())
    from dataclasses import replace

    rpc.accounts[address] = replace(rpc.accounts[address], owner="11111111111111111111111111111111")
    assert client.get(f"/plans/{OWNER}").status_code == 404


def test_bad_address_is_400(client):
    for path in ["/plans/nope", "/plans/nope/reminder.ics", "/plans/nope/activity"]:
        r = client.get(path)
        assert r.status_code == 400, path
        assert "not a valid Solana" in r.json()["detail"]


def test_rpc_failure_is_502(client, rpc):
    rpc.fail = True
    r = client.get(f"/plans/{OWNER}")
    assert r.status_code == 502
    assert r.json()["detail"].startswith("Solana RPC error")


def test_reminder(client, rpc):
    rpc.put_plan(make_plan(last_check_in=1_700_000_000, check_in_period=600))
    r = client.get(f"/plans/{OWNER}/reminder.ics")
    assert r.status_code == 200
    assert r.headers["content-type"].startswith("text/calendar")
    assert "kin-check-in.ics" in r.headers["content-disposition"]
    assert "DTEND:20231114T222320Z" in r.text
    assert "https://kin.example/owner" in r.text.replace("\r\n ", "")
    r = client.get(f"/plans/{OWNER}/reminder.ics?lead=60")
    assert "DTSTART:20231114T222220Z" in r.text
    assert client.get(f"/plans/{OWNER}/reminder.ics?lead=-1").status_code == 422


def test_reminder_404(client):
    assert client.get(f"/plans/{OWNER}/reminder.ics").status_code == 404


def test_find_plans_by_heir_and_verifier(client, rpc):
    rpc.put_plan(make_plan())
    other_owner = "BPFLoaderUpgradeab1e11111111111111111111111"
    rpc.put_plan(make_plan(owner=other_owner, heir=VERIFIERS[0], verifiers=("11111111111111111111111111111111",) * 3))

    plans = client.get(f"/plans?heir={HEIR}").json()["plans"]
    assert [p["owner"] for p in plans] == [OWNER]
    assert plans[0]["verifiers"] == list(VERIFIERS)
    assert plans[0]["phase"] == "active"

    plans = client.get(f"/plans?verifier={VERIFIERS[2]}").json()["plans"]
    assert [p["owner"] for p in plans] == [OWNER]

    plans = client.get(f"/plans?heir={VERIFIERS[0]}").json()["plans"]
    assert [p["owner"] for p in plans] == [other_owner]
    assert plans[0]["verifiers"] == []

    assert client.get(f"/plans?heir={OWNER}").json() == {"plans": []}


def test_find_plans_needs_exactly_one_filter(client):
    assert client.get("/plans").status_code == 400
    assert client.get(f"/plans?heir={HEIR}&verifier={HEIR}").status_code == 400
    assert client.get("/plans?heir=bad").status_code == 400


def test_activity_from_real_logs(client, rpc):
    address = str(plan_address(OWNER, PROGRAM_ID))
    sigs = []
    for i, tx in enumerate(reversed(FIXTURE["transactions"])):
        sig = f"sig{i}"
        sigs.append({"signature": sig, "slot": 100 - i, "err": None, "blockTime": 1_700_000_000 - i})
        rpc.transactions[sig] = {"slot": 100 - i, "blockTime": 1_700_000_000 - i, "meta": {"logMessages": tx["logs"]}}
    sigs.append({"signature": "failed", "slot": 1, "err": {"InstructionError": [0, {"Custom": 6009}]}})
    rpc.signatures[address] = sigs

    body = client.get(f"/plans/{OWNER}/activity?limit=50").json()
    assert body["plan_address"] == address
    names = [e["event"] for e in body["events"]]
    assert names[0] == "Claimed" and names[-1] == "PlanCreated"
    i = names.index("CheckedIn")
    assert names[i + 1] == "ClaimCancelled"  # newest first inside a transaction too
    assert len(names) == 12
    deposited = next(e for e in body["events"] if e["event"] == "Deposited")
    assert deposited["data"]["amount"] == 2 * SOL
    assert body["events"][0]["signature"] == "sig0"

    assert client.get(f"/plans/{OWNER}/activity?limit=0").status_code == 422


def test_openapi_documents_every_route(client):
    spec = client.get("/openapi.json").json()
    paths = spec["paths"]
    assert set(paths) == {
        "/health",
        "/program",
        "/plans",
        "/plans/{owner}",
        "/plans/{owner}/reminder.ics",
        "/plans/{owner}/activity",
    }
    for path in paths.values():
        for op in path.values():
            assert op.get("summary") and op.get("description")
    assert "PlanStatus" in spec["components"]["schemas"]


def test_cors_headers(client, rpc):
    r = client.get("/health", headers={"Origin": "https://kin.example"})
    assert r.headers["access-control-allow-origin"] in ("*", "https://kin.example")
