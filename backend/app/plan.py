"""The onchain ``Plan`` account: address derivation and decoding.

Layout (Anchor, Borsh, little endian), 216 bytes in all::

    0   discriminator     [u8; 8]   sha256("account:Plan")[..8]
    8   owner             Pubkey
    40  heir              Pubkey
    72  verifiers         [Pubkey; 3]   all-zero key = empty slot
    168 check_in_period   i64
    176 grace_period      i64
    184 fallback_wait     i64
    192 last_check_in     i64
    200 claim_requested_at i64          0 = no claim
    208 claim_id          u32
    212 confirmed         [bool; 3]
    215 bump              u8
"""

from __future__ import annotations

import hashlib
import struct
from dataclasses import dataclass

from solders.pubkey import Pubkey

PLAN_SEED = b"plan"
PLAN_DISCRIMINATOR = hashlib.sha256(b"account:Plan").digest()[:8]
PLAN_SIZE = 216
HEIR_OFFSET = 40
VERIFIERS_OFFSET = 72
REQUIRED_CONFIRMATIONS = 2
EMPTY_KEY = str(Pubkey.default())

_LAYOUT = struct.Struct("<32s32s32s32s32s5qI3?B")


class InvalidPlanData(ValueError):
    """Raised when account data is not a kin Plan."""


@dataclass(frozen=True)
class Plan:
    owner: str
    heir: str
    verifiers: tuple[str, str, str]
    check_in_period: int
    grace_period: int
    fallback_wait: int
    last_check_in: int
    claim_requested_at: int
    claim_id: int
    confirmed: tuple[bool, bool, bool]
    bump: int

    @property
    def has_verifiers(self) -> bool:
        return any(v != EMPTY_KEY for v in self.verifiers)

    @property
    def claim_pending(self) -> bool:
        return self.claim_requested_at != 0

    @property
    def confirmations(self) -> int:
        return sum(self.confirmed)

    @property
    def claim_opens_at(self) -> int:
        return self.last_check_in + self.check_in_period

    @property
    def release_at(self) -> int | None:
        return self.claim_requested_at + self.grace_period if self.claim_pending else None

    @property
    def fallback_at(self) -> int | None:
        return self.claim_requested_at + self.fallback_wait if self.claim_pending else None

    def can_release(self, now: int) -> bool:
        """The program's release rule, evaluated off-chain."""
        if not self.claim_pending or now < self.claim_requested_at + self.grace_period:
            return False
        if not self.has_verifiers:
            return True
        return (
            self.confirmations >= REQUIRED_CONFIRMATIONS
            or now >= self.claim_requested_at + self.fallback_wait
        )


def parse_pubkey(value: str) -> Pubkey:
    """Parses a base58 address, raising ``ValueError`` when it is not one."""
    try:
        key = Pubkey.from_string(value)
    except Exception as exc:  # solders raises its own error types
        raise ValueError(f"'{value}' is not a valid Solana address") from exc
    return key


def plan_address(owner: Pubkey | str, program_id: Pubkey | str) -> Pubkey:
    owner_key = parse_pubkey(owner) if isinstance(owner, str) else owner
    program = parse_pubkey(program_id) if isinstance(program_id, str) else program_id
    address, _bump = Pubkey.find_program_address([PLAN_SEED, bytes(owner_key)], program)
    return address


def decode_plan(data: bytes) -> Plan:
    if len(data) < PLAN_SIZE or data[:8] != PLAN_DISCRIMINATOR:
        raise InvalidPlanData("account is not a kin Plan")
    fields = _LAYOUT.unpack_from(data, 8)
    owner, heir, v0, v1, v2 = (str(Pubkey.from_bytes(b)) for b in fields[:5])
    check_in, grace, fallback, last_check_in, requested_at = fields[5:10]
    claim_id = fields[10]
    confirmed = tuple(bool(c) for c in fields[11:14])
    return Plan(
        owner=owner,
        heir=heir,
        verifiers=(v0, v1, v2),
        check_in_period=check_in,
        grace_period=grace,
        fallback_wait=fallback,
        last_check_in=last_check_in,
        claim_requested_at=requested_at,
        claim_id=claim_id,
        confirmed=confirmed,  # type: ignore[arg-type]
        bump=fields[14],
    )


def encode_plan(plan: Plan) -> bytes:
    """Inverse of :func:`decode_plan`. Used by tests and fixtures."""
    keys = [plan.owner, plan.heir, *plan.verifiers]
    return PLAN_DISCRIMINATOR + _LAYOUT.pack(
        *(bytes(Pubkey.from_string(k)) for k in keys),
        plan.check_in_period,
        plan.grace_period,
        plan.fallback_wait,
        plan.last_check_in,
        plan.claim_requested_at,
        plan.claim_id,
        *plan.confirmed,
        plan.bump,
    )
