from app.models import Action, Phase, Role
from app.status import build_status, human_duration, moment, phase_of

from .conftest import EMPTY, HEIR, OWNER, PROGRAM_ID, RENT, SOL, make_plan

T0 = 1_000_000


def status(plan, now, saved=2 * SOL):
    return build_status(
        plan=plan,
        plan_address="Plan1111111111111111111111111111111111111111",
        program_id=PROGRAM_ID,
        lamports=RENT + saved,
        rent_reserve=RENT,
        now=now,
        cluster="devnet",
    )


def actions(s):
    return {(a.role, a.action): a for a in s.next_actions}


def test_moment():
    m = moment(T0 + 10, T0)
    assert (m.seconds_left, m.passed, m.iso) == (10, False, "1970-01-12T13:46:50Z")
    assert moment(T0, T0 + 5).seconds_left == 0
    assert moment(T0, T0).passed


def test_active_plan():
    s = status(make_plan(last_check_in=T0), T0 + 20)
    assert s.phase is Phase.active
    assert s.owner == OWNER and s.heir == HEIR
    assert s.balance_lamports == 2 * SOL and s.balance_sol == 2.0
    assert s.total_lamports == 2 * SOL + RENT
    assert s.check_in_deadline.unix == T0 + 60
    assert s.check_in_deadline.seconds_left == 40
    assert s.claim is None
    request = actions(s)[(Role.heir, Action.request_claim)]
    assert not request.available_now
    assert request.available_at.unix == T0 + 60
    assert "40 seconds" in s.summary and "2 SOL" in s.summary
    assert s.explorer_url.endswith("?cluster=devnet")
    assert [v.slot for v in s.verifiers] == [0, 1, 2]


def test_claimable_plan():
    s = status(make_plan(last_check_in=T0), T0 + 60)
    assert s.phase is Phase.claimable
    request = actions(s)[(Role.heir, Action.request_claim)]
    assert request.available_now and request.available_at is None


def test_claimable_but_empty():
    s = status(make_plan(last_check_in=T0), T0 + 60, saved=0)
    request = actions(s)[(Role.heir, Action.request_claim)]
    assert not request.available_now
    assert not actions(s)[(Role.owner, Action.withdraw)].available_now


def test_pending_claim_one_confirmation():
    plan = make_plan(claim_requested_at=T0, claim_id=1, confirmed=(True, False, False))
    s = status(plan, T0 + 70)
    assert s.phase is Phase.claim_pending
    assert s.claim.claim_id == 1
    assert s.claim.confirmations == 1
    assert s.claim.required_confirmations == 2
    assert s.claim.release_at.unix == T0 + 60
    assert s.claim.fallback_at.unix == T0 + 180
    assert s.claim.earliest_finalize_at.unix == T0 + 180
    assert not s.claim.can_finalize
    acts = actions(s)
    assert (Role.heir, Action.request_claim) not in acts
    assert acts[(Role.verifier, Action.confirm)]
    confirms = [a for a in s.next_actions if a.action is Action.confirm]
    assert len(confirms) == 2  # verifier 1 already confirmed
    assert [a.wallet for a in confirms] == list(plan.verifiers[1:])
    assert acts[(Role.owner, Action.check_in)].wallet == OWNER
    assert "1 of 2" in s.summary
    assert "Cancels the pending claim" in acts[(Role.owner, Action.check_in)].description


def test_ready_with_two_confirmations():
    plan = make_plan(claim_requested_at=T0, claim_id=1, confirmed=(True, True, False))
    assert status(plan, T0 + 59).phase is Phase.claim_pending
    s = status(plan, T0 + 60)
    assert s.phase is Phase.claim_ready
    assert s.claim.can_finalize
    assert s.claim.earliest_finalize_at.unix == T0 + 60
    finalize = actions(s)[(Role.heir, Action.finalize_claim)]
    assert finalize.available_now and finalize.available_at is None


def test_fallback_without_confirmations():
    plan = make_plan(claim_requested_at=T0, claim_id=1)
    assert status(plan, T0 + 179).phase is Phase.claim_pending
    assert status(plan, T0 + 180).phase is Phase.claim_ready


def test_no_verifiers():
    plan = make_plan(verifiers=(EMPTY,) * 3, claim_requested_at=T0, claim_id=1)
    s = status(plan, T0 + 10)
    assert s.verifiers == [] and not s.has_verifiers
    assert s.claim.required_confirmations == 0
    assert s.claim.earliest_finalize_at.unix == T0 + 60
    assert not any(a.action is Action.confirm for a in s.next_actions)
    assert phase_of(plan, T0 + 60) is Phase.claim_ready


def test_human_duration():
    assert human_duration(1) == "1 second"
    assert human_duration(59) == "59 seconds"
    assert human_duration(60) == "1 minute"
    assert human_duration(7_200) == "2 hours"
    assert human_duration(180 * 86_400) == "180 days"
    assert human_duration(-5) == "0 seconds"
