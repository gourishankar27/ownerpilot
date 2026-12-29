"""The year card counts real work in that year, and names nobody."""

from datetime import date

import pytest

from test_work_numbers import finish
from work import PRODUCT

pytestmark = pytest.mark.integration


@pytest.fixture
def on(monkeypatch):
    from api.work.db import Account

    def set_day(*day):
        monkeypatch.setattr(Account, "today", lambda self: date(*day))

    set_day(2026, 12, 5)
    return set_day


def test_a_year_in_counts(ann, bob, on):
    finish(ann, date(2025, 12, 31), customerName="Old")
    finish(ann, date(2026, 1, 1), customerName="Sam")
    first = finish(ann, date(2026, 10, 3), customerName="sam")
    finish(ann, date(2026, 10, 9), customerName="Kim")
    finish(ann, date(2026, 5, 9), customerName="", price=20000)
    product = ann.post("/products", PRODUCT)["id"]
    ann.post(
        f"/products/{product}/sales",
        {
            "quantity": 7,
            "incomeCents": 10000,
            "costs": [],
            "minutes": 30,
            "soldOn": "2026-02-02",
        },
    )
    review = ann.post(f"/jobs/{first}/review")
    card = ann.get("/year-card/2026")
    assert card == {
        "year": 2026,
        "ready": True,
        "jobs": 4,
        "sold": 7,
        "minutes": 4 * 120 + 30,
        "customers": 2,
        "busiestMonth": "2026-10-01",
        "reviews": 0,
        "starTenths": 0,
        "madeCents": 3 * 30000 + 10000 + 10000,
    }
    written = bob.post(
        f"/public/reviews/{review['token']}",
        {"stars": 4, "words": "Good", "name": "S"},
    )
    assert written["stars"] == 4
    assert ann.get("/year-card/2026")["reviews"] == 0
    (seen,) = ann.get("/reviews")
    ann.post(f"/reviews/{first}", {"shown": True, "writtenAt": seen["writtenAt"]})
    card = ann.get("/year-card/2026")
    assert (card["reviews"], card["starTenths"]) == (1, 40)
    assert bob.get("/year-card/2026")["jobs"] == 0


def test_this_year_is_ready_in_december(ann, on):
    on(2026, 11, 30)
    assert ann.get("/year-card/2026")["ready"] is False
    assert ann.get("/year-card/2025")["ready"] is True
    assert ann.send("GET", "/year-card/2027").status_code == 422
