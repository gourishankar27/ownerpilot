"""One account can never read or change another account's business."""

from concurrent.futures import ThreadPoolExecutor
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from conftest import authorization

pytestmark = pytest.mark.integration


class Account:
    def __init__(self, client):
        self.client = client
        self.user = f"user-{uuid4()}"

    def call(self, method, path, **kwargs):
        response = self.client.request(
            method,
            path,
            headers=authorization(method, path.split("?")[0], None, self.user),
            **kwargs,
        )
        assert response.status_code == 200, (path, response.text)
        return response.json()


@pytest.fixture
def accounts(database):
    from api.main import app

    with TestClient(app) as client:
        yield Account(client), Account(client)


READS = [
    "/api/dashboard",
    "/api/import-records",
    "/api/documents",
    "/api/recurring-obligations",
    "/api/actions",
    "/api/reorder-plan",
]


def test_records_stay_with_their_owner(accounts):
    ann, bob = accounts
    ann.call(
        "POST",
        "/api/quick-add/sales",
        json={
            "date": "2026-12-01",
            "sku": "ANN-SKU",
            "name": "ANN-SECRET cake",
            "category": "General",
            "quantity": 1,
            "amountInr": 4321,
            "marginPct": 30,
        },
    )
    ann.call(
        "POST",
        "/api/quick-add/expenses",
        json={
            "occurredOn": "2026-12-01",
            "label": "ANN-SECRET flour",
            "category": "Supplies",
            "amountInr": 55,
        },
    )
    ann.call(
        "POST",
        "/api/recurring-obligations",
        json={
            "label": "ANN-SECRET rent",
            "category": "Rent",
            "amountInr": 900,
            "dueDate": "2026-12-01",
            "recurrence": "monthly",
            "status": "due",
        },
    )
    ann.call(
        "POST",
        "/api/documents",
        data={"kind": "invoice"},
        files={"file": ("ANN-SECRET.txt", b"ANN-SECRET supplier note")},
    )
    seen_by_ann = str([ann.call("GET", path) for path in READS])
    seen_by_bob = str([bob.call("GET", path) for path in READS])
    answer = str(
        bob.call(
            "POST", "/api/investigations", json={"question": "Top selling products?"}
        )
    )
    assert "ANN-SECRET rent" in seen_by_ann and "$4.3K" in seen_by_ann
    assert "ANN" not in seen_by_bob and "$4.3K" not in seen_by_bob
    assert "ANN" not in answer


def test_ids_from_another_account_do_nothing(accounts):
    ann, bob = accounts
    bill = ann.call(
        "POST",
        "/api/recurring-obligations",
        json={
            "label": "Rent",
            "category": "Rent",
            "amountInr": 900,
            "dueDate": "2026-12-01",
            "recurrence": "monthly",
            "status": "due",
        },
    )
    path = f"/api/recurring-obligations/{bill['id']}/mark-paid"
    refused = bob.client.post(
        path,
        json={"status": "paid"},
        headers=authorization("POST", path, None, bob.user),
    )
    assert refused.status_code == 404
    assert ann.call("GET", "/api/recurring-obligations")[0]["status"] == "due"

    job = ann.call(
        "POST",
        "/api/import-jobs",
        data={"importType": "expenses"},
        files={
            "file": (
                "e.csv",
                b"occurred_on,label,category,amount_inr\n2026-12-01,Gas,Car,10\n",
            )
        },
    )["jobId"]
    assert bob.call("POST", f"/api/import-jobs/{job}/confirm")["status"] == "missing"
    assert ann.call("POST", f"/api/import-jobs/{job}/confirm")["status"] == "confirmed"


def test_new_accounts_start_empty_and_keep_what_they_add(accounts):
    ann, bob = accounts
    for account in accounts:
        dashboard = account.call("GET", "/api/dashboard")
        assert dashboard["marginSeries"] == [] and dashboard["obligations"] == []
        # Both accounts get their own copy of the default reminder.
        assert len(account.call("GET", "/api/actions")["items"]) == 1
    # An account without sales must not be reset to the sample business.
    ann.call(
        "POST",
        "/api/quick-add/expenses",
        json={
            "occurredOn": "2026-12-01",
            "label": "Gas",
            "category": "Car",
            "amountInr": 10,
        },
    )
    ann.call("GET", "/api/dashboard")
    assert "Gas" in str(ann.call("GET", "/api/import-records"))


def test_first_requests_together_create_one_workspace(accounts):
    from api.rfq.db import connection

    ann, _ = accounts
    with ThreadPoolExecutor(6) as pool:
        list(pool.map(lambda _: ann.call("GET", "/api/documents"), range(6)))
    with connection() as conn:
        count = conn.execute(
            "select count(*) as n from workspace_members where user_id=%s", (ann.user,)
        ).fetchone()["n"]
    assert count == 1
