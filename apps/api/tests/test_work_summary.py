"""A week or a month matches the jobs, sales, payments and drives saved in it."""

from datetime import date
from io import BytesIO

from pypdf import PdfReader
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


def test_a_year_and_its_months_add_up(ann, today):
    finish(ann, date(2026, 1, 1))
    finish(ann, date(2026, 1, 31), price=30000)
    finish(ann, today)
    finish(ann, date(2025, 12, 31), price=20000)
    year = ann.get("/summary/year/2026-03-04")
    assert (year["startsOn"], year["endsOn"]) == ("2026-01-01", "2026-12-31")
    assert year["totals"] == ann.get("/numbers")["thisYear"]
    assert year["before"]["profit"]["profitCents"] == 10000
    made = [month["profit"]["profitCents"] for month in year["months"]]
    assert made == [50000, 0, 30000]
    assert sum(made) == year["totals"]["profit"]["profitCents"]
    last = ann.get("/summary/year/2025-07-01")
    assert len(last["months"]) == 12
    assert last["totals"] == year["before"]
    assert ann.get("/summary/month/2026-01-01")["months"] == []


@pytest.mark.parametrize("day", ["2024-01-01", "2024-12-31", "2025-06-15"])
def test_years_next_to_a_leap_year(day):
    from api.work.summary import next_start, start_before, starts

    first = date(int(day[:4]), 1, 1)
    assert starts("year", date.fromisoformat(day)) == first
    assert next_start("year", first) == date(first.year + 1, 1, 1)
    assert start_before("year", first) == date(first.year - 1, 1, 1)


def pdf_text(person, year):
    response = person.send("GET", f"/summary/year/{year}/pdf")
    assert response.status_code == 200, response.text
    assert response.headers["content-type"] == "application/pdf"
    pages = PdfReader(BytesIO(response.content)).pages
    return " ".join(" ".join(page.extract_text() for page in pages).split())


def test_the_year_as_a_pdf(ann, bob, today):
    job = finish(ann, date(2025, 12, 5))
    ann.post(f"/jobs/{job}/payments", {"cents": 15050, "paidOn": "2025-12-20"})
    ann.post(f"/jobs/{job}/payments", {"cents": 24950, "paidOn": "2026-01-10"})
    ann.post("/trips", {"drivenOn": "2025-12-05", "tenths": 1000})
    text = pdf_text(ann, 2025)
    for part in (
        "Rosa's Garage",
        "January 1 to December 31, 2025",
        "Payments, tips and sales $150.50",
        "Made, before taxes $300.00",
        "Parts $100.00",
        "Miles 100",
        "$70.00",
        "December $400.00 $100.00 $300.00",
        "not a tax form",
    ):
        assert part in text, (part, text)
    assert "March 4, 2026, so far" in pdf_text(ann, 2026)
    assert "$300.00" not in pdf_text(bob, 2025)
    for wrong in (1999, 2027):
        assert ann.send("GET", f"/summary/year/{wrong}/pdf").status_code == 422
