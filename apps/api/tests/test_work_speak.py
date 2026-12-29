"""A spoken job becomes numbers to check. Nothing is saved until the person does."""

from datetime import date

import pytest

from work import JOB

pytestmark = pytest.mark.integration

WORDS = {"text": "brakes for sam on tuesday parts 165 three hours"}
SAID = {
    "is_job": True,
    "title": "Front brakes",
    "customer": "Sam",
    "costs": [{"name": "Parts", "dollars": 165.1}, {"name": " ", "dollars": 3}],
    "hours": 3.25,
    "price": None,
    "work_day": "2027-01-05",
    "includes": ["Parts and labor", " "],
}


@pytest.fixture(autouse=True)
def tuesday(monkeypatch):
    from api.work.db import Account

    monkeypatch.setattr(Account, "today", lambda self: date(2026, 12, 29))


def test_a_spoken_job_is_filled_in_and_not_saved(ann, ai):
    ai.says(**SAID)
    assert ann.post("/helper/job", WORDS) == {
        "title": "Front brakes",
        "customerName": "Sam",
        "costs": [{"label": "Parts", "cents": 16510}],
        "minutes": 195,
        "priceCents": 0,
        "workDate": "2027-01-05",
        "includes": ["Parts and labor"],
    }
    assert "Tuesday, December 29, 2026" in ai.message
    assert "Mechanic" in ai.message
    assert WORDS["text"] in ai.message
    assert ann.get("/jobs") == ann.get("/customers") == []
    assert ann.get("/helper")["left"] == 2


def test_the_day_of_the_work_is_kept_for_the_quote(ann):
    job = ann.post("/jobs", {**JOB, "workDate": "2027-01-05"})
    assert job["workDate"] == "2027-01-05"
    changed = ann.post(f"/jobs/{job['id']}", {**JOB, "title": "New name"})
    assert changed["workDate"] == "2027-01-05"
    assert ann.post("/jobs", JOB)["workDate"] is None


@pytest.mark.parametrize("day", ["2026-12-28", "next week", "", None])
def test_a_day_that_makes_no_sense_is_left_out(ann, ai, day):
    ai.says(**{**SAID, "work_day": day})
    assert ann.post("/helper/job", WORDS)["workDate"] is None


@pytest.mark.parametrize(
    "wrong",
    [
        {"is_job": False},
        {"title": " "},
        {"hours": -2},
        {"price": 1e12},
        {"costs": [{"name": "Parts", "dollars": -5}]},
    ],
)
def test_what_is_not_a_job_is_not_counted(ann, ai, wrong):
    ai.says(**{**SAID, **wrong})
    answer = ann.send("POST", "/helper/job", WORDS)
    assert answer.status_code == 409
    assert "not counted" in answer.json()["detail"]
    assert ann.get("/helper")["left"] == 3


def test_spoken_jobs_and_questions_share_one_limit(ann, ai):
    ai.says(**SAID)
    for _ in range(3):
        ann.post("/helper/job", WORDS)
    for path, body in [("/helper/job", WORDS), ("/helper", {"question": "Hi?"})]:
        refused = ann.send("POST", path, body)
        assert "used all your questions" in refused.json()["detail"]
    assert len(ai.requests) == 3


def test_off_without_a_key(ann):
    answer = ann.send("POST", "/helper/job", WORDS)
    assert "not turned on" in answer.json()["detail"]
