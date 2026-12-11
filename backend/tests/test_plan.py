import pytest

from app.plan import (
    PLAN_DISCRIMINATOR,
    PLAN_SIZE,
    InvalidPlanData,
    decode_plan,
    encode_plan,
    parse_pubkey,
    plan_address,
)

from .conftest import EMPTY, FIXTURE, PROGRAM_ID, make_plan, snapshot


def test_pda_matches_program():
    assert str(plan_address(FIXTURE["owner"], PROGRAM_ID)) == FIXTURE["plan_address"]


def test_decodes_real_account_bytes():
    snap = snapshot("active")
    data = snap["bytes"]
    assert len(data) == PLAN_SIZE
    assert data[:8] == PLAN_DISCRIMINATOR
    plan = decode_plan(data)
    assert plan.owner == FIXTURE["owner"]
    assert plan.heir == FIXTURE["heir"]
    assert list(plan.verifiers) == FIXTURE["verifiers"]
    assert (plan.check_in_period, plan.grace_period, plan.fallback_wait) == (60, 60, 180)
    assert plan.last_check_in == snap["now"]
    assert not plan.claim_pending
    assert plan.claim_id == 0
    assert plan.has_verifiers


def test_decodes_pending_claim():
    snap = snapshot("claim_pending")
    plan = decode_plan(snap["bytes"])
    assert plan.claim_requested_at == snap["now"]
    assert plan.claim_id == 1
    assert plan.confirmed == (False, True, False)
    assert plan.confirmations == 1
    assert not plan.can_release(snap["now"] + 60)
    assert plan.can_release(snap["now"] + 180)


def test_decodes_ready_claim():
    snap = snapshot("claim_ready")
    plan = decode_plan(snap["bytes"])
    assert plan.claim_id == 3
    assert plan.confirmed == (True, False, True)
    assert plan.can_release(snap["now"])


def test_round_trip():
    plan = make_plan(claim_requested_at=5, claim_id=7, confirmed=(True, False, True))
    assert decode_plan(encode_plan(plan)) == plan


def test_rejects_other_data():
    with pytest.raises(InvalidPlanData):
        decode_plan(b"\x00" * PLAN_SIZE)
    with pytest.raises(InvalidPlanData):
        decode_plan(PLAN_DISCRIMINATOR)


def test_release_rule():
    plan = make_plan(claim_requested_at=2_000)
    assert not plan.can_release(2_059)
    assert not plan.can_release(2_060)  # no confirmations yet
    assert plan.can_release(2_180)  # fallback
    two = make_plan(claim_requested_at=2_000, confirmed=(True, True, False))
    assert not two.can_release(2_059)
    assert two.can_release(2_060)
    alone = make_plan(verifiers=(EMPTY,) * 3, claim_requested_at=2_000)
    assert not alone.has_verifiers
    assert alone.can_release(2_060)
    assert not make_plan().can_release(10**9)


def test_parse_pubkey():
    assert str(parse_pubkey(EMPTY)) == EMPTY
    with pytest.raises(ValueError):
        parse_pubkey("not-an-address")
