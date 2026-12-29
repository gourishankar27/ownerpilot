"""Ready-made jobs, and starting a job with what the last one promised."""

import pytest

from work import JOB

pytestmark = pytest.mark.integration

TEMPLATE = {
    "title": "Brakes",
    "costs": [{"label": "Parts", "cents": 16500}],
    "minutes": 180,
    "priceCents": 40000,
    "includes": ["Parts and labor"],
    "checklist": ["Pick up the pads"],
}


def test_saved_changed_and_deleted(ann):
    saved = ann.post("/templates", TEMPLATE)
    assert {key: saved[key] for key in TEMPLATE} == TEMPLATE
    path = f"/templates/{saved['id']}"
    assert ann.get(path) == saved
    changed = ann.post(path, {**TEMPLATE, "title": "All brakes", "costs": []})
    assert (changed["title"], changed["costs"]) == ("All brakes", [])
    assert ann.get("/templates") == [changed]
    ann.delete(path)
    assert ann.get("/templates") == []
    assert ann.send("POST", "/templates", {**TEMPLATE, "title": " "}).status_code == 422


def test_a_new_job_can_start_with_its_promises(ann):
    job = ann.post("/jobs", {**JOB, "includes": ["Parts and labor", "Test drive"]})
    assert job["includes"] == ["Parts and labor", "Test drive"]
    # A later price change leaves them alone.
    assert ann.post(f"/jobs/{job['id']}", JOB)["includes"] == job["includes"]


def test_another_account_is_refused(ann, bob):
    path = f"/templates/{ann.post('/templates', TEMPLATE)['id']}"
    assert bob.get("/templates") == []
    assert bob.send("GET", path).status_code == 404
    assert bob.send("POST", path, TEMPLATE).status_code == 404
    assert bob.send("DELETE", path).status_code == 404
    assert ann.get(path)["title"] == "Brakes"
