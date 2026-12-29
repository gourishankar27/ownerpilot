"""Real profit, checked against numbers worked out by hand."""

from datetime import date, timedelta

import pytest

from api.work.profit import work_out
from work import JOB, PRODUCT

FINISH = {
    "costs": [
        {"label": "Ingredients", "cents": 34200},
        {"label": "Helper", "cents": 12000},
        {"label": "Travel", "cents": 2500},
    ],
    "minutes": 540,
    "extraCents": 0,
}


def test_by_hand():
    # $945 - $487 = $458, over 9 hours is $50.888...
    job = work_out(94500, 48700, 540)
    assert (job.profit_cents, job.hourly_cents) == (45800, 5089)
    # A loss: $100 - $130 = -$30, over 2 hours is -$15.
    loss = work_out(10000, 13000, 120)
    assert (loss.profit_cents, loss.hourly_cents) == (-3000, -1500)
    assert work_out(10000, 0, 0).hourly_cents is None
    # Half a cent rounds away from zero both ways.
    assert work_out(1, 0, 120).hourly_cents == 1
    assert work_out(0, 1, 120).hourly_cents == -1


@pytest.mark.integration
def test_a_sample_job_matches_a_hand_calculation(ann):
    body = {**JOB, "priceCents": 94500, "isSample": True}
    job = f"/jobs/{ann.post('/jobs', body)['id']}"
    done = ann.post(f"{job}/finish", FINISH)
    assert done["stage"] == "done"
    # The guesses stay, so the person can compare.
    assert done["costs"] == JOB["costs"] and done["minutes"] == JOB["minutes"]
    assert done["result"]["costs"] == FINISH["costs"]
    assert done["result"]["profit"] == {
        "incomeCents": 94500,
        "feeCents": 0,
        "costCents": 48700,
        "minutes": 540,
        "profitCents": 45800,
        "hourlyCents": 5089,
    }
    # A $40 tip: $498 over 9 hours is $55.33.
    tipped = ann.post(f"{job}/finish", {**FINISH, "extraCents": 4000})
    assert tipped["result"]["profit"]["profitCents"] == 49800
    assert tipped["result"]["profit"]["hourlyCents"] == 5533


@pytest.mark.integration
def test_a_sample_product_matches_a_hand_calculation(ann):
    product = ann.post("/products", {**PRODUCT, "isSample": True})
    assert product["sold"] == 0 and product["profit"] is None
    path = f"/products/{product['id']}"
    # 10 at $27.99 is $279.90. Fees $31.10, making $55, shipping $57.50, ads $15.
    # $279.90 - $31.10 - $127.50 = $121.30, over 2 hours is $60.65.
    sale = ann.post(
        f"{path}/sales",
        {
            "quantity": 10,
            "incomeCents": 27990,
            "feeCents": 3110,
            "costs": [
                {"label": "Making", "cents": 5500},
                {"label": "Shipping", "cents": 5750},
                {"label": "Ads", "cents": 1500},
            ],
            "minutes": 120,
        },
    )
    assert sale["profit"]["profitCents"] == 12130
    assert sale["profit"]["hourlyCents"] == 6065
    # 2 more at $20, returned money and no costs: $40 - $5 fee, half an hour.
    ann.post(
        f"{path}/sales",
        {
            "quantity": 2,
            "incomeCents": 4000,
            "feeCents": 500,
            "costs": [],
            "minutes": 30,
            "soldOn": "2026-01-05",
        },
    )
    # $121.30 + $35 = $156.30, over 2.5 hours is $62.52.
    total = ann.get(path)
    assert total["sold"] == 12
    assert total["profit"] == {
        "incomeCents": 31990,
        "feeCents": 3610,
        "costCents": 12750,
        "minutes": 150,
        "profitCents": 15630,
        "hourlyCents": 6252,
    }
    assert [s["quantity"] for s in ann.get(f"{path}/sales")] == [10, 2]
    ann.delete(f"{path}/sales/{sale['id']}")
    assert ann.get("/products")[0]["profit"]["profitCents"] == 3500


@pytest.mark.integration
def test_a_finished_job_is_owed_until_paid_and_can_be_reopened(ann):
    job = f"/jobs/{ann.post('/jobs', JOB)['id']}"
    done = ann.post(f"{job}/finish", FINISH)
    assert done["owed"] == {
        "kind": "job",
        "cents": 40000,
        "dueOn": None,
        "daysLate": 0,
    }
    assert ann.send("POST", f"{job}/stage", {"stage": "lost"}).status_code == 409
    invoiced = ann.post(f"{job}/invoice", {})
    assert invoiced["stage"] == "done" and invoiced["owed"]["kind"] == "invoice"
    assert ann.post(f"{job}/payments", {"cents": 40000})["owed"] is None

    opened = ann.delete(f"{job}/finish")
    assert opened["stage"] == "working" and opened["result"] is None


@pytest.mark.integration
def test_wrong_input_is_refused(ann):
    job = f"/jobs/{ann.post('/jobs', JOB)['id']}"
    tomorrow = (date.today() + timedelta(days=2)).isoformat()
    for body in [
        {**FINISH, "doneOn": tomorrow},
        {**FINISH, "minutes": -1},
        {**FINISH, "extraCents": -1},
    ]:
        assert ann.send("POST", f"{job}/finish", body).status_code == 422
    ann.post(f"{job}/stage", {"stage": "lost"})
    assert ann.send("POST", f"{job}/finish", FINISH).status_code == 409


@pytest.mark.integration
def test_another_account_is_refused(ann, bob):
    job = f"/jobs/{ann.post('/jobs', JOB)['id']}"
    path = f"/products/{ann.post('/products', PRODUCT)['id']}/sales"
    sale = {"quantity": 1, "incomeCents": 100, "costs": [], "minutes": 1}
    sale_id = ann.post(path, sale)["id"]
    for method, url, body in [
        ("POST", f"{job}/finish", FINISH),
        ("DELETE", f"{job}/finish", None),
        ("GET", path, None),
        ("POST", path, sale),
        ("DELETE", f"{path}/{sale_id}", None),
    ]:
        assert bob.send(method, url, body).status_code == 404, url
    # A sale id only works together with its own product.
    own = f"/products/{bob.post('/products', PRODUCT)['id']}/sales"
    bob.delete(f"{own}/{sale_id}")
    assert len(ann.get(path)) == 1
