"""Checklists on jobs."""

import pytest

from work import JOB

pytestmark = pytest.mark.integration


def lines(job):
    return [(task["label"], task["done"]) for task in job["tasks"]]


def test_ticks_stay_when_the_list_changes(ann):
    job = ann.post("/jobs", {**JOB, "checklist": ["Jack", "Pads"]})
    assert lines(job) == [("Jack", False), ("Pads", False)]
    path = f"/jobs/{job['id']}/checklist"
    jack, pads = job["tasks"]
    job = ann.post(f"{path}/{pads['id']}", {"done": True})
    assert lines(job) == [("Jack", False), ("Pads", True)]

    # Reworded, moved up, one removed and one added.
    job = ann.post(
        path,
        {"tasks": [{"id": pads["id"], "label": "New pads"}, {"label": "Gloves"}]},
    )
    assert lines(job) == [("New pads", True), ("Gloves", False)]
    gone = ann.send("POST", f"{path}/{jack['id']}", {"done": True})
    assert gone.status_code == 404
    # A price change leaves the list alone.
    assert lines(ann.post(f"/jobs/{job['id']}", JOB)) == lines(job)
    assert ann.send("POST", path, {"tasks": [{"label": " "}]}).status_code == 422


def test_another_account_is_refused(ann, bob):
    job = ann.post("/jobs", {**JOB, "checklist": ["Jack"]})
    task = job["tasks"][0]["id"]
    path = f"/jobs/{job['id']}/checklist"
    assert bob.send("POST", path, {"tasks": []}).status_code == 404
    assert bob.send("POST", f"{path}/{task}", {"done": True}).status_code == 404
    # Their own job does not open someone else's line.
    own = f"/jobs/{bob.post('/jobs', JOB)['id']}/checklist"
    assert bob.send("POST", f"{own}/{task}", {"done": True}).status_code == 404
    bob.post(own, {"tasks": [{"id": task, "label": "Mine"}]})
    assert lines(ann.get(f"/jobs/{job['id']}")) == [("Jack", False)]
