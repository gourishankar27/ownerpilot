"""A week or a month matches the jobs, sales, payments and drives saved in it."""

from datetime import date

import pytest

from test_work_numbers import finish
from work import JOB, PRODUCT

pytestmark = pytest.mark.integration


@pytest.fixture
def today(monkeypatch):
    """A Wednesday."""
    from api.work.db import Account

    day = date(2026, 3, 4)
    monkeypatch.setattr(Account, "today", lambda self: day)
    return day


def test_a_week_runs_from_monday_to_sunday(ann, today):
    monday = finish(ann, date(2026, 3, 2), minutes=60)
    finish(ann, date(2026, 3, 1))
    finish(ann, date(2026, 2, 23))
    finish(ann, date(2026, 2, 22))
    week = ann.get("/summary/week/2026-03-04")
    assert (week["startsOn"], week["endsOn"]) == ("2026-03-02", "2026-03-08")
    assert week["isNow"] is True
    assert week["totals"]["jobs"] == 1
    assert week["before"]["jobs"] == 2
    assert [item["id"] for item in week["earners"]] == [monday]
    assert week["firstOn"] == "2026-02-22"
    last = ann.get("/summary/week/2026-02-25")
    assert last["totals"] == week["before"]
    assert last["isNow"] is False


def test_a_month_matches_the_numbers_page(ann, today):
    finish(ann, date(2026, 3, 1))
    finish(ann, date(2026, 2, 28))
    finish(ann, date(2026, 1, 31))
    numbers = ann.get("/numbers")
    month = ann.get("/summary/month/2026-03-04")
    assert month["totals"] == numbers["thisMonth"]
    assert month["before"] == numbers["lastMonth"]
    february = ann.get("/summary/month/2026-02-10")
    assert february["endsOn"] == "2026-02-28"
    assert february["totals"] == numbers["lastMonth"]
    december = ann.get("/summary/month/2025-12-31")
    assert (december["startsOn"], december["endsOn"]) == ("2025-12-01", "2025-12-31")
    assert december["before"]["startsOn"] == "2025-11-01"


def test_costs_are_added_up_by_name(ann, today):
    for costs in (
        [{"label": "Parts", "cents": 1000}, {"label": "Driving, 40 miles", "cents": 5}],
        [{"label": "parts", "cents": 3000}, {"label": "Driving, 1 mile", "cents": 5}],
        [{"label": "Free", "cents": 0}, {"label": "Fuel", "cents": 2000}],
    ):
        job = ann.post("/jobs", JOB)["id"]
        ann.post(f"/jobs/{job}/finish", {"costs": costs, "minutes": 60})
    week = ann.get("/summary/week/2026-03-04")
    # Named as it was typed last.
    assert week["costs"] == [
        {"label": "parts", "cents": 4000},
        {"label": "Fuel", "cents": 2000},
        {"label": "Driving", "cents": 10},
    ]
    assert week["totals"]["profit"]["costCents"] == 6010


def test_sales_of_a_product_are_one_line(ann, today):
    product = ann.post("/products", PRODUCT)["id"]
    sale = {"incomeCents": 5000, "feeCents": 500, "minutes": 30}
    costs = [{"label": "Shipping", "cents": 1000}]
    for quantity in (2, 3):
        ann.post(
            f"/products/{product}/sales", {**sale, "quantity": quantity, "costs": costs}
        )
    week = ann.get("/summary/week/2026-03-04")
    assert week["totals"]["sold"] == 5
    (earner,) = week["earners"]
    assert (earner["title"], earner["profit"]["profitCents"]) == ("Candle", 7000)
    assert earner["profit"]["hourlyCents"] == 7000
    assert week["receivedCents"] == 10000


def test_the_best_paid_comes_first_and_no_time_comes_last(ann, today):
    timeless = finish(ann, today, minutes=0)
    slow = finish(ann, today, minutes=600)
    fast = finish(ann, today, minutes=60)
    earners = ann.get("/summary/week/2026-03-04")["earners"]
    assert [item["id"] for item in earners] == [fast, slow, timeless]


def test_money_counts_on_the_day_it_came_in(ann, today):
    job = ann.post("/jobs", JOB)["id"]
    ann.post(f"/jobs/{job}/payments", {"cents": 10000, "paidOn": "2026-02-27"})
    ann.post(f"/jobs/{job}/payments", {"cents": 5000})
    ann.post(f"/jobs/{job}/finish", {"costs": [], "minutes": 60, "extraCents": 700})
    assert ann.get("/summary/week/2026-03-04")["receivedCents"] == 5700
    assert ann.get("/summary/month/2026-02-01")["receivedCents"] == 10000


def test_drives_are_added_up(ann, bob, today):
    for day, tenths in (("2026-03-02", 100), ("2026-03-04", 20), ("2026-02-28", 5)):
        ann.post("/trips", {"drivenOn": day, "tenths": tenths})
    week = ann.get("/summary/week/2026-03-04")
    # 12 miles at 72.5 cents.
    assert (week["tenths"], week["milesCents"]) == (120, 870)
    assert bob.get("/summary/week/2026-03-04")["tenths"] == 0


def test_samples_and_other_people_are_left_out(ann, bob, today):
    finish(ann, today, isSample=True)
    finish(bob, today)
    week = ann.get("/summary/week/2026-03-04")
    assert week["totals"]["jobs"] == 0
    assert (week["earners"], week["costs"], week["firstOn"]) == ([], [], None)


@pytest.mark.parametrize(
    "path", ["week/2026-03-05", "month/1999-01-01", "day/2026-03-04"]
)
def test_only_real_days_up_to_today(ann, today, path):
    assert ann.send("GET", f"/summary/{path}").status_code == 422
