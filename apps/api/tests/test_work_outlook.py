"""Slow months and busy seasons come only from the person's own past work."""

from datetime import date

import pytest

from test_work_numbers import finish
from work import JOB, PRODUCT

pytestmark = pytest.mark.integration


@pytest.fixture
def on(monkeypatch):
    from api.work.db import Account

    def set_day(year, month, day):
        monkeypatch.setattr(Account, "today", lambda self: date(year, month, day))

    set_day(2026, 6, 20)
    return set_day


def a_month(person, year, month, made, day=5):
    return finish(person, date(year, month, day), price=made * 100, cost=0)


def test_nothing_is_said_without_history(ann, on):
    outlook = ann.get("/outlook")
    assert outlook["monthsKnown"] == 0
    assert outlook["thisMonth"]["slow"] is outlook["nextIsSlow"] is False
    assert outlook["ahead"] == []
    a_month(ann, 2026, 4, 1000)
    a_month(ann, 2026, 5, 1000)
    outlook = ann.get("/outlook")
    assert outlook["monthsKnown"] == 2
    assert outlook["thisMonth"]["slow"] is False


def test_a_slow_month_until_work_is_booked(ann, on):
    for month in (3, 4, 5):
        a_month(ann, 2026, month, 1000)
    # Later in the month than today, so not part of "by now".
    a_month(ann, 2026, 5, 5000, day=25)
    a_month(ann, 2026, 6, 500)
    pace = ann.get("/outlook")["thisMonth"]
    assert (pace["madeCents"], pace["usualCents"], pace["slow"]) == (
        50000,
        100000,
        True,
    )
    job = ann.post("/jobs", {**JOB, "workDate": "2026-06-28"})["id"]
    ann.post(f"/jobs/{job}/stage", {"stage": "quoted"})
    assert ann.get("/outlook")["thisMonth"]["slow"] is True
    ann.post(f"/jobs/{job}/stage", {"stage": "working"})
    pace = ann.get("/outlook")["thisMonth"]
    assert (pace["bookedJobs"], pace["bookedCents"]) == (1, 40000 - 18300)
    assert pace["slow"] is False


def test_no_alarm_in_the_first_days_or_for_late_month_work(ann, on):
    for month in (3, 4, 5):
        a_month(ann, 2026, month, 1000, day=2)
    on(2026, 6, 9)
    assert ann.get("/outlook")["thisMonth"]["slow"] is False
    on(2026, 6, 10)
    assert ann.get("/outlook")["thisMonth"]["slow"] is True


def test_someone_who_is_paid_at_the_end_of_the_month(ann, on):
    for month in (3, 4, 5):
        a_month(ann, 2026, month, 1000, day=28)
    assert ann.get("/outlook")["thisMonth"]["slow"] is False


def test_a_year_shows_the_busy_and_slow_months(ann, bob, on):
    made = {7: 100, 12: 4000, 1: 500}
    for step in range(12):
        month = (step + 5) % 12 + 1
        a_month(ann, 2025 if month >= 6 else 2026, month, made.get(month, 1000))
    outlook = ann.get("/outlook")
    assert outlook["monthsKnown"] == 12
    ahead = {item["startsOn"]: item for item in outlook["ahead"]}
    assert list(ahead)[0] == "2026-07-01"
    assert list(ahead)[-1] == "2027-06-01"
    assert ahead["2026-12-01"]["level"] == "busy"
    assert ahead["2026-12-01"]["lastYear"]["profit"]["profitCents"] == 400000
    assert ahead["2026-12-01"]["lastYear"]["startsOn"] == "2025-12-01"
    assert ahead["2026-08-01"]["level"] == "usual"
    assert ahead["2027-01-01"]["level"] == "slow"
    # This June is not over, so June goes by last year's.
    assert ahead["2027-06-01"]["lastYear"]["startsOn"] == "2025-06-01"
    assert outlook["nextIsSlow"] is True
    # Enough booked for July, so nothing to warn about.
    job = ann.post(
        "/jobs", {**JOB, "costs": [], "priceCents": 90000, "workDate": "2026-07-04"}
    )["id"]
    ann.post(f"/jobs/{job}/stage", {"stage": "working"})
    outlook = ann.get("/outlook")
    assert outlook["ahead"][0]["bookedJobs"] == 1
    assert outlook["nextIsSlow"] is False
    assert bob.get("/outlook")["ahead"] == []


def test_the_next_month_is_quiet_news_until_it_is_close(ann, on):
    for step in range(12):
        month = (step + 5) % 12 + 1
        a_month(
            ann, 2025 if month >= 6 else 2026, month, 1000 if month != 7 else 10, day=1
        )
    assert ann.get("/outlook")["nextIsSlow"] is True
    on(2026, 6, 14)
    assert ann.get("/outlook")["nextIsSlow"] is False


def test_sales_count_too_and_samples_do_not(ann, on):
    product = ann.post("/products", PRODUCT)["id"]
    for month in (3, 4, 5):
        ann.post(
            f"/products/{product}/sales",
            {
                "quantity": 10,
                "incomeCents": 60000,
                "costs": [],
                "minutes": 60,
                "soldOn": f"2026-0{month}-04",
            },
        )
    sample = ann.post("/jobs", {**JOB, "isSample": True, "priceCents": 999900})["id"]
    ann.post(f"/jobs/{sample}/stage", {"stage": "working"})
    pace = ann.get("/outlook")["thisMonth"]
    assert (pace["usualCents"], pace["bookedJobs"], pace["slow"]) == (60000, 0, True)
