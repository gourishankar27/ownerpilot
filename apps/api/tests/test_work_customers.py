"""Customers are kept from the jobs they are named on, and stay private."""

import pytest

from work import JOB

pytestmark = pytest.mark.integration

MARIA = {
    "name": "Maria",
    "email": "maria@example.test",
    "phone": "555-0111",
    "notes": "No nuts",
}
QUOTE = {
    "customerName": "Sam",
    "customerEmail": "sam@example.test",
    "customerPhone": "",
    "includes": [],
    "validUntil": "2030-01-31",
}


def test_naming_someone_on_a_job_keeps_them(ann):
    first = ann.post("/jobs", JOB)
    # The same name, typed differently, is the same person.
    second = ann.post("/jobs", {**JOB, "customerName": "sam"})
    assert second["customerName"] == "Sam"
    assert second["customerId"] == first["customerId"]
    ann.post("/jobs", {**JOB, "customerName": ""})
    ann.post("/jobs", {**JOB, "customerName": "Casey", "isSample": True})
    [sam] = ann.get("/customers")
    assert (sam["name"], sam["jobs"]) == ("Sam", 2)

    # Contact details typed on a quote are ready for the next job.
    ann.post(f"/jobs/{first['id']}/quote", QUOTE)
    third = ann.post("/jobs", JOB)
    assert third["customerEmail"] == "sam@example.test"
    ann.post(f"/jobs/{third['id']}/finish", {"costs": [], "minutes": 60})
    ann.post(f"/jobs/{third['id']}/payments", {"cents": 15000})
    sam = ann.get(f"/customers/{sam['id']}")
    assert (sam["jobs"], sam["paidCents"], sam["owedCents"]) == (3, 15000, 25000)


def test_another_customer_never_gets_the_earlier_ones_details(ann):
    ann.post("/customers", MARIA)
    job = ann.post("/jobs", JOB)
    path = f"/jobs/{job['id']}"
    ann.post(f"{path}/quote", QUOTE)
    for name, email in [("Alex", ""), ("maria", "maria@example.test"), ("", "")]:
        changed = ann.post(path, {**JOB, "customerName": name})
        assert changed["customerEmail"] == email
    assert changed["customerId"] is None
    # A quote for someone known fills in what was left blank.
    known = {**QUOTE, "customerName": "Maria", "customerEmail": ""}
    assert ann.post(f"{path}/quote", known)["customerPhone"] == "555-0111"


def test_changes_reach_the_jobs_but_not_the_invoice(ann):
    maria = ann.post("/customers", MARIA)
    path = f"/customers/{maria['id']}"
    job = ann.post("/jobs", {**JOB, "customerName": "Maria"})
    ann.post(f"/jobs/{job['id']}/invoice", {})
    ann.post("/customers", {**MARIA, "name": "Zoe"})
    assert ann.send("POST", path, {**MARIA, "name": "ZOE"}).status_code == 409
    assert (
        ann.send("POST", path, {**MARIA, "email": "a@b.co, c@d.co"}).status_code == 422
    )

    changed = ann.post(path, {**MARIA, "name": "Maria Lopez", "email": ""})
    assert changed["notes"] == "No nuts" and changed["jobs"] == 1
    now = ann.get(f"/jobs/{job['id']}")
    assert (now["customerName"], now["customerEmail"]) == ("Maria Lopez", "")

    ann.delete(path)
    left = ann.get(f"/jobs/{job['id']}")
    assert (left["customerName"], left["customerId"]) == ("Maria Lopez", None)
    # Changing the job later does not bring a deleted customer back.
    ann.post(f"/jobs/{job['id']}", {**JOB, "customerName": "Maria Lopez"})
    assert [c["name"] for c in ann.get("/customers")] == ["Zoe"]


def test_another_account_is_refused(ann, bob):
    path = f"/customers/{ann.post('/customers', MARIA)['id']}"
    assert bob.get("/customers") == []
    assert bob.send("GET", path).status_code == 404
    assert bob.send("POST", path, MARIA).status_code == 404
    assert bob.send("DELETE", path).status_code == 404
    # The same name in two accounts is two customers.
    mine = bob.post("/jobs", {**JOB, "customerName": "Maria"})
    assert mine["customerEmail"] == ""
    assert ann.get(path)["jobs"] == 0
