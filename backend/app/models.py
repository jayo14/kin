"""Response models. These are the API contract the web app integrates with."""

from __future__ import annotations

from enum import Enum

from pydantic import BaseModel, Field


class Phase(str, Enum):
    """Where a plan is in its life."""

    active = "active"
    """The owner has checked in recently. Nobody else can act."""
    claimable = "claimable"
    """The check-in period has passed. The heir may request the money."""
    claim_pending = "claim_pending"
    """The heir requested the money; the waiting period is running."""
    claim_ready = "claim_ready"
    """The release rule is met. The heir may complete the claim."""


class Role(str, Enum):
    owner = "owner"
    heir = "heir"
    verifier = "verifier"


class Action(str, Enum):
    """Program instructions a person can send next."""

    check_in = "check_in"
    deposit = "deposit"
    withdraw = "withdraw"
    update_people = "update_people"
    close_plan = "close_plan"
    request_claim = "request_claim"
    confirm = "confirm"
    finalize_claim = "finalize_claim"


class Moment(BaseModel):
    """A point in time, measured by the cluster clock."""

    unix: int = Field(description="Unix timestamp in seconds")
    iso: str = Field(description="The same time in ISO 8601, UTC")
    seconds_left: int = Field(description="Seconds from `now` until this moment; 0 once passed")
    passed: bool = Field(description="True when `now` is at or after this moment")


class Timers(BaseModel):
    check_in_period: int = Field(description="Seconds of owner silence before the heir may request")
    grace_period: int = Field(description="Waiting period in seconds after a claim request")
    fallback_wait: int = Field(description="Seconds after a request when no confirmations are needed")


class VerifierStatus(BaseModel):
    slot: int = Field(description="Index 0-2, as used by the program")
    address: str
    confirmed: bool = Field(description="Confirmed the current claim")


class ClaimStatus(BaseModel):
    claim_id: int = Field(description="Pass this to `confirm(claim_id)`")
    requested_at: Moment
    release_at: Moment = Field(description="End of the waiting period")
    fallback_at: Moment = Field(description="When the claim releases with no confirmations")
    confirmations: int
    required_confirmations: int = Field(description="0 for a plan with no verifiers, else 2")
    earliest_finalize_at: Moment = Field(
        description="The earliest the heir can complete, given the confirmations so far"
    )
    can_finalize: bool = Field(description="The release rule is met right now")


class NextAction(BaseModel):
    role: Role
    wallet: str = Field(description="The wallet that must sign this action")
    action: Action
    available_now: bool
    available_at: Moment | None = Field(
        None, description="When the action opens up, if it is not available yet"
    )
    description: str


class PlanStatus(BaseModel):
    """Everything a screen needs to say who gets the money and what happens next."""

    owner: str
    plan_address: str
    program_id: str
    heir: str
    verifiers: list[VerifierStatus] = Field(description="Empty for a plan with no verifiers")
    has_verifiers: bool
    phase: Phase
    summary: str = Field(description="One plain sentence describing the plan right now")
    balance_lamports: int = Field(description="Saved SOL, excluding the rent reserve")
    balance_sol: float
    rent_reserve_lamports: int
    total_lamports: int = Field(description="Everything the heir receives on a completed claim")
    timers: Timers
    last_check_in: Moment
    check_in_deadline: Moment = Field(
        description="When the heir may request if the owner stays silent"
    )
    claim_id: int = Field(description="The program's claim counter")
    claim: ClaimStatus | None = Field(None, description="Present only while a claim is pending")
    next_actions: list[NextAction]
    now: Moment = Field(description="The cluster time used for every countdown")
    explorer_url: str


class PlanSummary(BaseModel):
    """A short entry used when searching plans by heir or verifier."""

    owner: str
    plan_address: str
    heir: str
    verifiers: list[str]
    phase: Phase
    balance_lamports: int
    claim_id: int


class PlanList(BaseModel):
    plans: list[PlanSummary]


class Health(BaseModel):
    status: str = Field(examples=["ok"])
    program_id: str
    cluster: str
    version: str


class ErrorCode(BaseModel):
    code: int
    name: str
    message: str


class TimerPreset(BaseModel):
    name: str
    timers: Timers


class ProgramInfo(BaseModel):
    """Constants the web app needs to build transactions and explain errors."""

    program_id: str
    cluster: str
    rpc_url: str
    plan_seed: str = Field(description="PDA seeds are [plan_seed, owner]")
    plan_account_size: int
    required_confirmations: int
    min_period_seconds: int
    presets: list[TimerPreset]
    errors: list[ErrorCode]


class ActivityEvent(BaseModel):
    signature: str
    slot: int
    block_time: int | None
    event: str = Field(description="Program event name, e.g. `Deposited`")
    data: dict = Field(description="The event's fields; keys are snake_case")


class Activity(BaseModel):
    plan_address: str
    events: list[ActivityEvent]


class ErrorResponse(BaseModel):
    detail: str
