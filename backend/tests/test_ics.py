from app.ics import _fold, default_lead, reminder_ics

from .conftest import make_plan


def test_default_lead():
    assert default_lead(60) == 10
    assert default_lead(180 * 86_400) == 7 * 86_400


def test_reminder_contents():
    plan = make_plan(last_check_in=1_700_000_000, check_in_period=600)
    body = reminder_ics(plan=plan, plan_address="PlanAddr", web_url="https://kin.example/", now=1_700_000_100)
    assert body.startswith("BEGIN:VCALENDAR\r\n")
    assert body.endswith("END:VCALENDAR\r\n")
    assert "\n" not in body.replace("\r\n", "")
    unfolded = body.replace("\r\n ", "")
    assert "DTEND:20231114T222320Z" in unfolded  # 1_700_000_600
    assert "DTSTART:20231114T222140Z" in unfolded  # deadline - 600/6
    assert "UID:kin-PlanAddr-1700000000@kin" in unfolded
    assert "URL:https://kin.example/owner" in unfolded
    assert "not a legal will" in unfolded
    assert "BEGIN:VALARM" in unfolded
    assert all(len(line.encode()) <= 75 for line in body.split("\r\n"))


def test_lead_override_never_starts_before_last_check_in():
    plan = make_plan(last_check_in=1_700_000_000, check_in_period=600)
    body = reminder_ics(plan=plan, plan_address="P", web_url="x", now=0, lead_seconds=10_000)
    assert "DTSTART:20231114T221320Z" in body  # = last_check_in, not earlier


def test_fold_keeps_utf8_intact():
    line = "DESCRIPTION:" + "é" * 80
    folded = _fold(line)
    assert folded.replace("\r\n ", "") == line
    assert all(len(part.encode()) <= 75 for part in folded.split("\r\n"))
