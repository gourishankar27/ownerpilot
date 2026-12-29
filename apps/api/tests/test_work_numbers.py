"""What was made by month and year is added up from finished jobs and sales."""

from datetime import date

import pytest

from work import JOB, PRODUCT

pytestmark = pytest.mark.integration


def finish(person, done_on, price=40000, cost=10000, minutes=120, **more):
    job = person.post("/jobs", {**JOB, "priceCents": price, **more})
    person.post(
        f"/jobs/{job['id']}/finish",
        {
            "costs": [{"label": "Parts", "cents": cost}],
            "minutes": minutes,
            "doneOn": done_on.isoformat(),
        },
    )
    return job["id"]


@pytest.fixture
def today(monkeypatch):
    """A day in February, so last month is in January and the year is short."""
    from api.work.db import Account

    day = date(2026, 2, 10)
    monkeypatch.setattr(Account, "today", lambda self: day)
    return day


def test_months_and_the_year(ann, today):
    finish(ann, today)
    finish(ann, today.replace(day=1), price=30000, cost=0, minutes=60)
    finish(ann, date(2026, 1, 31))
    finish(ann, date(2025, 12, 31))
    numbers = ann.get("/numbers")
    month = numbers["thisMonth"]
    assert (month["startsOn"], month["jobs"], month["sold"]) == ("2026-02-01", 2, 0)
    # $400 less $100, and $300, over 3 hours.
    assert month["profit"] == {
        "incomeCents": 70000,
        "feeCents": 0,
        "costCents": 10000,
        "minutes": 180,
        "profitCents": 60000,
        "hourlyCents": 20000,
    }
    assert numbers["lastMonth"]["startsOn"] == "2026-01-01"
    assert numbers["lastMonth"]["jobs"] == 1
    assert numbers["thisYear"]["jobs"] == 3
    assert numbers["thisYear"]["profit"]["profitCents"] == 90000


def test_last_month_can_be_in_the_year_before(ann, today, monkeypatch):
    from api.work.db import Account

    finish(ann, date(2025, 12, 5))
    product = ann.post("/products", PRODUCT)["id"]
    sale = {"quantity": 2, "incomeCents": 5000, "costs": [], "minutes": 0}
    ann.post(f"/products/{product}/sales", {**sale, "soldOn": "2025-12-20"})
    monkeypatch.setattr(Account, "today", lambda self: date(2026, 1, 3))
    numbers = ann.get("/numbers")
    assert numbers["lastMonth"]["jobs"] == 1
    assert numbers["lastMonth"]["sold"] == 2
    assert numbers["lastMonth"]["profit"]["profitCents"] == 35000
    assert numbers["thisYear"]["jobs"] == numbers["thisYear"]["sold"] == 0


def test_sales_count_fees_and_costs(ann, today):
    product = ann.post("/products", PRODUCT)["id"]
    sale = {
        "quantity": 10,
        "incomeCents": 27990,
        "feeCents": 3100,
        "costs": [
            {"label": "Shipping", "cents": 5750},
            {"label": "Ads", "cents": 1000},
        ],
        "minutes": 120,
        "soldOn": today.isoformat(),
    }
    ann.post(f"/products/{product}/sales", sale)
    ann.post(f"/products/{product}/sales", {**sale, "costs": []})
    month = ann.get("/numbers")["thisMonth"]
    assert month["sold"] == 20
    assert month["profit"]["feeCents"] == 6200
    assert month["profit"]["costCents"] == 6750
    assert month["profit"]["profitCents"] == 2 * (27990 - 3100) - 6750


def test_what_pays_best_comes_first(ann, today):
    slow = finish(ann, today, minutes=600)
    best = finish(ann, today, minutes=60)
    finish(ann, today, minutes=0)
    ids = [item["id"] for item in ann.get("/numbers")["best"]]
    assert ids == [best, slow]


def test_samples_and_other_people_are_left_out(ann, bob, today):
    finish(ann, today, isSample=True)
    finish(bob, today)
    numbers = ann.get("/numbers")
    assert numbers["thisYear"]["jobs"] == 0
    assert numbers["thisYear"]["profit"]["hourlyCents"] is None
    assert numbers["best"] == []


def test_a_new_person_gets_zeros(bob):
    assert bob.get("/numbers")["thisMonth"]["profit"]["profitCents"] == 0
