"""Builds the check-in reminder as an iCalendar (RFC 5545) file."""

from __future__ import annotations

from datetime import datetime, timezone

from .plan import Plan
from .status import human_duration


def default_lead(check_in_period: int) -> int:
    """How long before the deadline to remind: a sixth of the period, at most 7 days."""
    return min(check_in_period // 6, 7 * 86_400)


def _stamp(unix: int) -> str:
    return datetime.fromtimestamp(unix, tz=timezone.utc).strftime("%Y%m%dT%H%M%SZ")


def _escape(text: str) -> str:
    return (
        text.replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,").replace("\n", "\\n")
    )


def _fold(line: str) -> str:
    """Folds a content line at 75 octets, as RFC 5545 requires."""
    raw = line.encode()
    if len(raw) <= 75:
        return line
    parts, start, limit = [], 0, 75
    while start < len(raw):
        end = min(start + limit, len(raw))
        while end < len(raw) and (raw[end] & 0xC0) == 0x80:  # don't split UTF-8
            end -= 1
        parts.append(raw[start:end].decode())
        start, limit = end, 74
    return "\r\n ".join(parts)


def reminder_ics(
    *, plan: Plan, plan_address: str, web_url: str, now: int, lead_seconds: int | None = None
) -> str:
    deadline = plan.claim_opens_at
    lead = default_lead(plan.check_in_period) if lead_seconds is None else lead_seconds
    start = max(deadline - lead, plan.last_check_in)
    link = f"{web_url.rstrip('/')}/owner"
    description = (
        f"Check in on Kin before {_stamp(deadline)} (UTC). If you stay silent for "
        f"{human_duration(plan.check_in_period)}, your heir can request the money saved in "
        f"your plan. Checking in, depositing or withdrawing all reset the timer.\n\n"
        f"Plan: {plan_address}\nOpen: {link}\n\n"
        "Kin is a testnet prototype and is not a legal will."
    )
    lines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//Kin//Check-in reminder//EN",
        "CALSCALE:GREGORIAN",
        "METHOD:PUBLISH",
        "BEGIN:VEVENT",
        f"UID:kin-{plan_address}-{plan.last_check_in}@kin",
        f"DTSTAMP:{_stamp(now)}",
        f"DTSTART:{_stamp(start)}",
        f"DTEND:{_stamp(deadline)}",
        "SUMMARY:Check in on Kin",
        f"DESCRIPTION:{_escape(description)}",
        f"URL:{link}",
        "BEGIN:VALARM",
        "ACTION:DISPLAY",
        "DESCRIPTION:Check in on Kin",
        "TRIGGER:PT0S",
        "END:VALARM",
        "END:VEVENT",
        "END:VCALENDAR",
    ]
    return "\r\n".join(_fold(line) for line in lines) + "\r\n"
