"""Work from before the app counts like any other, and shows who to write to again."""

from datetime import date, timedelta

import pytest

from work import JOB

pytestmark = pytest.mark.integration

PAST = {
    "title": "Birthday dinner",
    "customerName": "Ana",
    "doneOn": "2025-12-20",
    "priceCents": 90000,
    "costCents": 30000,
    "minutes": 600,
    "paid": True,
}


@pytest.fixture
def today(monkeypatch):
    from api.work.db import Account

    day = date(2026, 11, 10)
    monkeypatch.setattr(Account, "today", lambda self: day)
    return day


def past(person, days_ago, today, **more):
    day = (today - timedelta(days=days_ago)).isoformat()
    return person.post("/jobs/past", {**PAST, "doneOn": day, **more})


def test_a_past_job_is_finished_and_paid(ann, today):
    new = ann.post("/jobs", JOB)
    job = ann.post("/jobs/past", PAST)
    assert job["stage"] == "done"
    assert job["result"]["doneOn"] == "2025-12-20"
    assert job["result"]["profit"]["profitCents"] == 60000
    assert job["result"]["profit"]["hourlyCents"] == 6000
    assert job["hourlyCents"] == ann.get("/profile")["hourlyCents"]
    assert (job["paidCents"], job["owed"]) == (90000, None)
    assert job["payments"][0]["paidOn"] == "2025-12-20"
    assert ann.get(f"/customers/{job['customerId']}")["paidCents"] == 90000
    # It does not jump ahead of today's work.
    assert [item["id"] for item in ann.get("/jobs")] == [new["id"], job["id"]]
    month = ann.get("/summary/month/2025-12-01")
    assert month["totals"]["profit"]["profitCents"] == 60000
    assert month["receivedCents"] == 90000


def test_an_unpaid_past_job_is_still_owed(ann, today):
    job = ann.post("/jobs/past", {**PAST, "paid": False, "costCents": 0})
    assert job["owed"]["cents"] == 90000
    assert job["costs"] == job["result"]["costs"] == []


def test_a_past_job_needs_a_real_day(ann, today):
    for day in ("2026-11-11", "1999-12-31"):
        wrong = ann.send("POST", "/jobs/past", {**PAST, "doneOn": day})
        assert wrong.status_code == 422


def test_a_year_ago_comes_before_a_quiet_customer(ann, today):
    past(ann, 61, today, customerName="Quiet Bo", title="Lunch")
    past(ann, 59, today, customerName="Too soon")
    past(ann, 800, today, customerName="Long gone")
    ann.post("/jobs/past", PAST)
    ann.post(
        "/jobs/past", {**PAST, "customerName": "Next spring", "doneOn": "2026-03-01"}
    )
    first, second, third = ann.get("/nudges")
    assert (first["name"], first["kind"], first["doneOn"]) == (
        "Ana",
        "year",
        "2025-12-20",
    )
    assert (second["name"], second["kind"], second["daysSince"]) == (
        "Quiet Bo",
        "quiet",
        61,
    )
    assert second["usualDays"] is None
    assert third["name"] == "Next spring"


def test_a_regular_is_suggested_when_their_rhythm_breaks(ann, today):
    for days in (100, 72, 44):
        past(ann, days, today, customerName="Every four weeks")
    for days in (250, 150, 50):
        past(ann, days, today, customerName="Every hundred days")
    for days in (43, 36, 29):
        past(ann, days, today, customerName="Every week")
    (only,) = ann.get("/nudges")
    assert (only["name"], only["usualDays"]) == ("Every four weeks", 28)


def test_nobody_with_open_work_and_no_samples(ann, today):
    past(ann, 90, today, customerName="Sam")
    past(ann, 90, today, customerName="")
    assert [item["name"] for item in ann.get("/nudges")] == ["Sam"]
    # A new job for the same person.
    job = ann.post("/jobs", JOB)["id"]
    assert ann.get("/nudges") == []
    ann.post(f"/jobs/{job}/stage", {"stage": "lost"})
    assert len(ann.get("/nudges")) == 1


def test_done_with_someone_for_now(ann, bob, today, monkeypatch):
    from api.work.db import Account

    customer = past(ann, 90, today)["customerId"]
    assert bob.send("POST", f"/nudges/{customer}/rest").status_code == 404
    ann.post(f"/nudges/{customer}/rest")
    assert ann.get("/nudges") == []
    monkeypatch.setattr(Account, "today", lambda self: today + timedelta(days=90))
    assert len(ann.get("/nudges")) == 1


def test_a_leap_day_comes_round_too():
    from api.work.nudges import a_year_later

    assert a_year_later(date(2024, 2, 29)) == date(2025, 2, 28)
