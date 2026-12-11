"""Turns a decoded plan into a status with deadlines and next actions."""

from __future__ import annotations

from datetime import datetime, timezone

from .models import (
    Action,
    ClaimStatus,
    Moment,
    NextAction,
    Phase,
    PlanStatus,
    PlanSummary,
    Role,
    Timers,
    VerifierStatus,
)
from .plan import EMPTY_KEY, REQUIRED_CONFIRMATIONS, Plan

LAMPORTS_PER_SOL = 1_000_000_000


def moment(unix: int, now: int) -> Moment:
    return Moment(
        unix=unix,
        iso=datetime.fromtimestamp(unix, tz=timezone.utc).isoformat().replace("+00:00", "Z"),
        seconds_left=max(0, unix - now),
        passed=now >= unix,
    )


def phase_of(plan: Plan, now: int) -> Phase:
    if plan.claim_pending:
        return Phase.claim_ready if plan.can_release(now) else Phase.claim_pending
    return Phase.claimable if now >= plan.claim_opens_at else Phase.active


def earliest_finalize(plan: Plan) -> int:
    assert plan.release_at is not None and plan.fallback_at is not None
    if not plan.has_verifiers or plan.confirmations >= REQUIRED_CONFIRMATIONS:
        return plan.release_at
    return plan.fallback_at


def sol(lamports: int) -> str:
    return f"{lamports / LAMPORTS_PER_SOL:.4f}".rstrip("0").rstrip(".") + " SOL"


def human_duration(seconds: int) -> str:
    seconds = max(0, seconds)
    for unit, size in (("day", 86_400), ("hour", 3_600), ("minute", 60)):
        if seconds >= size:
            n = seconds // size
            return f"{n} {unit}{'s' if n != 1 else ''}"
    return f"{seconds} second{'s' if seconds != 1 else ''}"


def short(address: str) -> str:
    return f"{address[:4]}…{address[-4:]}"


def summary_sentence(plan: Plan, phase: Phase, saved: int, total: int, now: int) -> str:
    heir = short(plan.heir)
    if phase is Phase.active:
        left = human_duration(plan.claim_opens_at - now)
        return (
            f"{heir} can ask for {sol(saved)} if the owner does not check in "
            f"within {left}."
        )
    if phase is Phase.claimable:
        return (
            f"The owner has been silent past the check-in period. {heir} can now request "
            f"{sol(saved)}; the owner can still check in."
        )
    if phase is Phase.claim_pending:
        at = earliest_finalize(plan)
        extra = (
            f" {plan.confirmations} of {REQUIRED_CONFIRMATIONS} verifier confirmations so far."
            if plan.has_verifiers
            else ""
        )
        return (
            f"{heir} has requested the money. Unless the owner checks in, {heir} can complete "
            f"the claim in {human_duration(at - now)}.{extra}"
        )
    return (
        f"The waiting period is over. {heir} can complete the claim and receive "
        f"{sol(total)}; the owner can still cancel by checking in."
    )


def next_actions(plan: Plan, phase: Phase, saved: int, now: int) -> list[NextAction]:
    owner_note = "Cancels the pending claim. " if plan.claim_pending else ""
    actions = [
        NextAction(
            role=Role.owner,
            wallet=plan.owner,
            action=Action.check_in,
            available_now=True,
            description=f"{owner_note}Resets the check-in timer.",
        ),
        NextAction(
            role=Role.owner,
            wallet=plan.owner,
            action=Action.deposit,
            available_now=True,
            description="Saves more SOL. Counts as a check-in.",
        ),
        NextAction(
            role=Role.owner,
            wallet=plan.owner,
            action=Action.withdraw,
            available_now=saved > 0,
            description="Takes saved SOL back. Counts as a check-in.",
        ),
    ]
    if not plan.claim_pending:
        opens = moment(plan.claim_opens_at, now)
        actions.append(
            NextAction(
                role=Role.heir,
                wallet=plan.heir,
                action=Action.request_claim,
                available_now=phase is Phase.claimable and saved > 0,
                available_at=None if opens.passed else opens,
                description=(
                    "Starts the waiting period."
                    if saved > 0
                    else "Nothing is saved in the plan yet."
                ),
            )
        )
        return actions

    if plan.has_verifiers:
        for slot, verifier in enumerate(plan.verifiers):
            if not plan.confirmed[slot]:
                actions.append(
                    NextAction(
                        role=Role.verifier,
                        wallet=verifier,
                        action=Action.confirm,
                        available_now=True,
                        description=(
                            f"Verifier {slot + 1} ({short(verifier)}) can confirm claim "
                            f"{plan.claim_id}. This moves no money to them."
                        ),
                    )
                )
    at = moment(earliest_finalize(plan), now)
    actions.append(
        NextAction(
            role=Role.heir,
            wallet=plan.heir,
            action=Action.finalize_claim,
            available_now=phase is Phase.claim_ready,
            available_at=None if phase is Phase.claim_ready else at,
            description="Sends everything in the plan to the heir and closes it.",
        )
    )
    return actions


def build_status(
    *,
    plan: Plan,
    plan_address: str,
    program_id: str,
    lamports: int,
    rent_reserve: int,
    now: int,
    cluster: str,
) -> PlanStatus:
    saved = max(0, lamports - rent_reserve)
    phase = phase_of(plan, now)
    claim = None
    if plan.claim_pending:
        assert plan.release_at is not None and plan.fallback_at is not None
        claim = ClaimStatus(
            claim_id=plan.claim_id,
            requested_at=moment(plan.claim_requested_at, now),
            release_at=moment(plan.release_at, now),
            fallback_at=moment(plan.fallback_at, now),
            confirmations=plan.confirmations,
            required_confirmations=REQUIRED_CONFIRMATIONS if plan.has_verifiers else 0,
            earliest_finalize_at=moment(earliest_finalize(plan), now),
            can_finalize=plan.can_release(now),
        )
    verifiers = (
        [
            VerifierStatus(slot=i, address=v, confirmed=plan.confirmed[i])
            for i, v in enumerate(plan.verifiers)
        ]
        if plan.has_verifiers
        else []
    )
    return PlanStatus(
        owner=plan.owner,
        plan_address=plan_address,
        program_id=program_id,
        heir=plan.heir,
        verifiers=verifiers,
        has_verifiers=plan.has_verifiers,
        phase=phase,
        summary=summary_sentence(plan, phase, saved, lamports, now),
        balance_lamports=saved,
        balance_sol=saved / LAMPORTS_PER_SOL,
        rent_reserve_lamports=min(rent_reserve, lamports),
        total_lamports=lamports,
        timers=Timers(
            check_in_period=plan.check_in_period,
            grace_period=plan.grace_period,
            fallback_wait=plan.fallback_wait,
        ),
        last_check_in=moment(plan.last_check_in, now),
        check_in_deadline=moment(plan.claim_opens_at, now),
        claim_id=plan.claim_id,
        claim=claim,
        next_actions=next_actions(plan, phase, saved, now),
        now=moment(now, now),
        explorer_url=explorer_url("address", plan_address, cluster),
    )


def build_summary(plan: Plan, plan_address: str, lamports: int, rent_reserve: int, now: int) -> PlanSummary:
    return PlanSummary(
        owner=plan.owner,
        plan_address=plan_address,
        heir=plan.heir,
        verifiers=[v for v in plan.verifiers if v != EMPTY_KEY],
        phase=phase_of(plan, now),
        balance_lamports=max(0, lamports - rent_reserve),
        claim_id=plan.claim_id,
    )


def explorer_url(kind: str, value: str, cluster: str) -> str:
    suffix = "" if cluster == "mainnet-beta" else f"?cluster={cluster}"
    return f"https://explorer.solana.com/{kind}/{value}{suffix}"
