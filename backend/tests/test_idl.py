import json
from pathlib import Path

import pytest

from app.idl import IDL_PATH, decode_event, events_from_logs, program_errors

from .conftest import FIXTURE, PROGRAM_ID

ROOT_IDL = Path(__file__).resolve().parents[2] / "idl" / "kin.json"


@pytest.mark.skipif(not ROOT_IDL.exists(), reason="repository IDL not present")
def test_bundled_idl_matches_repository_idl():
    assert json.loads(IDL_PATH.read_text()) == json.loads(ROOT_IDL.read_text())


def test_bundled_idl_matches_fixture_program():
    assert json.loads(IDL_PATH.read_text())["address"] == PROGRAM_ID


def test_error_table():
    errors = {e["name"]: e for e in program_errors()}
    assert errors["InvalidHeir"]["code"] == 6000
    assert errors["CheckInPeriodNotOver"]["code"] == 6009
    assert errors["NotEnoughConfirmations"]["code"] == 6016
    assert all(e["message"] for e in errors.values())


def all_events():
    out = []
    for tx in FIXTURE["transactions"]:
        out += [(tx["instruction"], *e) for e in events_from_logs(tx["logs"], PROGRAM_ID)]
    return out


def test_events_decoded_from_real_logs():
    names = [(ix, name) for ix, name, _ in all_events()]
    assert names == [
        ("create_plan", "PlanCreated"),
        ("deposit", "Deposited"),
        ("request_claim", "ClaimRequested"),
        ("confirm", "ClaimConfirmed"),
        ("check_in", "ClaimCancelled"),
        ("check_in", "CheckedIn"),
        ("withdraw", "Withdrawn"),
        ("update_people", "PeopleUpdated"),
        ("request_claim", "ClaimRequested"),
        ("confirm", "ClaimConfirmed"),
        ("confirm", "ClaimConfirmed"),
        ("finalize_claim", "Claimed"),
    ]


def test_event_fields():
    events = {(ix, name): data for ix, name, data in all_events()}
    owner = FIXTURE["owner"]
    assert all(data["owner"] == owner for _, _, data in all_events())

    created = events[("create_plan", "PlanCreated")]
    assert created["heir"] == FIXTURE["heir"]
    assert created["verifiers"] == FIXTURE["verifiers"]
    assert created["plan"] == FIXTURE["plan_address"]
    assert (created["check_in_period"], created["grace_period"], created["fallback_wait"]) == (60, 60, 180)

    deposit = events[("deposit", "Deposited")]
    assert deposit["amount"] == 2_000_000_000
    assert deposit["balance"] == 2_000_000_000
    assert deposit["cancelled_claim"] is False

    checked = events[("check_in", "CheckedIn")]
    assert checked["cancelled_claim"] is True
    assert checked["next_deadline"] == checked["timestamp"] + 60

    withdrawn = events[("withdraw", "Withdrawn")]
    assert withdrawn["amount"] == 500_000_000
    assert withdrawn["balance"] == 1_500_000_000

    claimed = events[("finalize_claim", "Claimed")]
    assert claimed["heir"] == FIXTURE["heir"]
    assert claimed["claim_id"] == 3
    assert claimed["amount"] == 1_500_000_000 + FIXTURE["rent_reserve"]


def test_ignores_other_programs_and_garbage():
    logs = [
        "Program Other1111111111111111111111111111111111 invoke [1]",
        "Program data: " + "AAAA",
        "Program Other1111111111111111111111111111111111 success",
        f"Program {PROGRAM_ID} invoke [1]",
        "Program data: !!!notbase64",
        "Program data: AAAAAAAAAAAA",
        f"Program {PROGRAM_ID} success",
    ]
    assert events_from_logs(logs, PROGRAM_ID) == []
    assert decode_event(b"\x00" * 8) is None
