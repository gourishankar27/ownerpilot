"""Miles, checked against the IRS rates by hand."""

from datetime import date, timedelta

import pytest

from api.work.miles import worth
from work import JOB


def test_by_hand():
    assert worth(1000, date(2025, 12, 31)) == 7000  # 100 miles at 70 cents
    assert worth(1000, date(2026, 6, 30)) == 7250  # 72.5 cents
    assert worth(1000, date(2026, 7, 1)) == 7600  # 76 cents from July
    assert worth(1000, date(2027, 1, 1)) == 7650  # 76.5 cents
    assert worth(424, date(2026, 12, 1)) == 3222  # 42.4 x 76 = 3222.4
    assert worth(2, date(2026, 1, 1)) == 15  # 0.2 x 72.5 = 14.5, rounded up


TRIP = {"drivenOn": "2026-03-02", "tenths": 424, "label": "Parts store"}


@pytest.mark.integration
def test_drives_are_kept_changed_and_outlive_their_job(ann):
    job = ann.post("/jobs", JOB)
    trip = ann.post("/trips", {**TRIP, "jobId": job["id"]})
    # 42.4 miles at 72.5 cents.
    assert (trip["valueCents"], trip["jobTitle"]) == (3074, "Brakes")
    path = f"/trips/{trip['id']}"
    changed = ann.post(
        path, {**TRIP, "jobId": job["id"], "tenths": 500, "drivenOn": "2026-08-02"}
    )
    assert (changed["valueCents"], changed["rate"]) == (3800, 760)
    ann.delete(f"/jobs/{job['id']}")
    [left] = ann.get("/trips")
    assert left["jobId"] is None and left["tenths"] == 500
    ann.delete(path)
    assert ann.get("/trips") == []


@pytest.mark.integration
def test_wrong_input_is_refused(ann):
    later = (date.today() + timedelta(days=2)).isoformat()
    for change in [
        {"drivenOn": later},
        {"drivenOn": "2019-01-01"},
        {"tenths": 0},
        {"drivenOn": "soon"},
    ]:
        assert ann.send("POST", "/trips", {**TRIP, **change}).status_code == 422


@pytest.mark.integration
def test_another_account_is_refused(ann, bob):
    job = ann.post("/jobs", JOB)
    path = f"/trips/{ann.post('/trips', TRIP)['id']}"
    assert bob.get("/trips") == []
    assert bob.send("GET", path).status_code == 404
    assert bob.send("POST", path, TRIP).status_code == 404
    assert bob.send("DELETE", path).status_code == 404
    # Nor can a drive be put on someone else's job.
    theirs = bob.send("POST", "/trips", {**TRIP, "jobId": job["id"]})
    assert theirs.status_code == 404
