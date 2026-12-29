"""What to keep for tax follows the finished jobs and sales."""

from datetime import date

import pytest

from test_work_numbers import finish
from work import PRODUCT

pytestmark = pytest.mark.integration


@pytest.fixture
def today(monkeypatch):
    from api.work.db import Account

    day = date(2026, 2, 10)
    monkeypatch.setattr(Account, "today", lambda self: day)
    return day


def pay(person, job, cents):
    person.post(f"/jobs/{job}/payments", {"cents": cents})


def year(person, which=0):
    return person.get("/tax")["years"][which]


def test_a_quarter_of_what_was_made(ann, today):
    # $400 less $100, paid in full, and a sale that made $20.10.
    pay(ann, finish(ann, today), 40000)
    product = ann.post("/products", PRODUCT)["id"]
    sale = {"quantity": 1, "incomeCents": 2510, "feeCents": 500, "minutes": 0}
    ann.post(f"/products/{product}/sales", {**sale, "costs": []})
    tax = ann.get("/tax")
    assert tax["percent"] == 25
    assert len(tax["years"]) == 1
    # 25% of $320.10 is $80.03, shown in whole dollars.
    assert tax["years"][0] | {"savings": 0} == {
        "year": 2026,
        "profitCents": 32010,
        "suggestedCents": 8000,
        "waitingCents": 0,
        "savedCents": 0,
        "toSaveCents": 8000,
        "savings": 0,
    }
    assert ann.get("/numbers")["thisYear"]["profit"]["profitCents"] == 32010


def test_money_still_owed_can_wait(ann, today):
    job = finish(ann, today)
    assert (year(ann)["waitingCents"], year(ann)["toSaveCents"]) == (7500, 0)
    # Of $300 made, $200 is still owed.
    pay(ann, job, 20000)
    assert (year(ann)["waitingCents"], year(ann)["toSaveCents"]) == (5000, 2500)
    pay(ann, job, 20000)
    assert (year(ann)["waitingCents"], year(ann)["toSaveCents"]) == (0, 7500)


def test_money_put_aside_counts_and_can_be_removed(ann, bob, today):
    pay(ann, finish(ann, today), 40000)
    saved = ann.post("/tax/savings", {"year": 2026, "cents": 5000})["years"][0]
    assert (saved["savedCents"], saved["toSaveCents"]) == (5000, 2500)
    assert saved["savings"][0]["savedOn"] == "2026-02-10"
    path = f"/tax/savings/{saved['savings'][0]['id']}"
    assert bob.delete(path)["years"][0]["savedCents"] == 0
    assert year(ann)["savedCents"] == 5000
    more = ann.post("/tax/savings", {"year": 2026, "cents": 9000})["years"][0]
    assert more["toSaveCents"] == 0
    ann.delete(path)
    assert year(ann)["savedCents"] == 9000


def test_last_year_stays_while_its_tax_is_due(ann, today):
    pay(ann, finish(ann, date(2025, 12, 20)), 40000)
    finish(ann, date(2024, 12, 20))
    years = ann.get("/tax")["years"]
    assert [item["year"] for item in years] == [2026, 2025]
    assert (years[0]["toSaveCents"], years[1]["toSaveCents"]) == (0, 7500)
    ann.post("/tax/savings", {"year": 2025, "cents": 7500})
    assert year(ann, 1)["toSaveCents"] == 0
    for wrong in (2024, 2027):
        body = {"year": wrong, "cents": 100}
        assert ann.send("POST", "/tax/savings", body).status_code == 422


def test_the_share_can_change_and_survives_setup(ann, today):
    from work import PROFILE

    pay(ann, finish(ann, today), 40000)
    assert ann.post("/tax/percent", {"percent": 30})["years"][0]["toSaveCents"] == 9000
    assert ann.post("/profile", PROFILE)["taxPercent"] == 30
    assert ann.get("/profile")["taxPercent"] == 30
    for wrong in (0, 61):
        body = {"percent": wrong}
        assert ann.send("POST", "/tax/percent", body).status_code == 422


def test_a_loss_or_a_sample_needs_nothing(ann, today):
    finish(ann, today, isSample=True)
    assert year(ann)["suggestedCents"] == 0
    finish(ann, today, price=5000, cost=10000)
    assert year(ann)["profitCents"] == -5000
    assert (year(ann)["suggestedCents"], year(ann)["toSaveCents"]) == (0, 0)
