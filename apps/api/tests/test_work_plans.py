"""Plans: the free limits, and a subscription that starts, renews and ends.

Stripe is a stand-in here. Its signatures are real, made with a test secret.
"""

from datetime import UTC, datetime
import hashlib
import hmac
import json
import time
from types import SimpleNamespace

import pytest
import stripe

from conftest import authorization
from work import JOB, PRODUCT

pytestmark = pytest.mark.integration

SECRET = "whsec_test"
JANUARY, FEBRUARY = 1893456000, 1896134400


class FakeStripe:
    """Keeps subscriptions the way Stripe does, as far as the app looks."""

    def __init__(self):
        self.subscriptions = {}
        self.canceled, self.customers, self.pages = [], [], []
        self.down = False
        real = stripe.StripeClient("sk_test")
        self.construct_event = real.construct_event
        self.v1 = SimpleNamespace(
            prices=SimpleNamespace(retrieve=self.price),
            customers=SimpleNamespace(create=self.customer),
            checkout=SimpleNamespace(sessions=SimpleNamespace(create=self.page)),
            billing_portal=SimpleNamespace(sessions=SimpleNamespace(create=self.page)),
            subscriptions=SimpleNamespace(retrieve=self.find, cancel=self.cancel),
        )

    def answer(self, **values):
        if self.down:
            raise stripe.APIConnectionError("down")
        return SimpleNamespace(**values)

    def price(self, price):
        return self.answer(unit_amount={"price_m": 700, "price_y": 7000}[price])

    def customer(self, params):
        self.customers.append(params)
        return self.answer(id=f"cus_{params['metadata']['workspace']}")

    def page(self, params):
        self.pages.append(params)
        return self.answer(url="https://pay.example.test/page")

    def find(self, id):
        self.answer()
        return stripe.Subscription.construct_from(self.subscriptions[id], "sk_test")

    def cancel(self, id):
        self.answer()
        self.canceled.append(id)
        self.subscriptions[id]["status"] = "canceled"

    def put(self, person, status, until=JANUARY, price="price_m", id="", **more):
        id = f"sub{id}_{person.user}"
        customer = f"cus_{self.customers[-1]['metadata']['workspace']}"
        self.subscriptions[id] = {
            "id": id,
            "customer": customer,
            "status": status,
            "cancel_at_period_end": False,
            "cancel_at": None,
            "items": {"data": [{"current_period_end": until, "price": {"id": price}}]},
            **more,
        }


@pytest.fixture
def shop(database, monkeypatch):
    from api.config import get_settings
    from api.work import plans

    settings, fake = get_settings(), FakeStripe()
    for name, value in {
        "stripe_secret_key": "sk_test",
        "stripe_webhook_secret": SECRET,
        "stripe_price_month": "price_m",
        "stripe_price_year": "price_y",
        "free_jobs_a_month": 2,
        "paid_parts": "papers,reminders,photos,tax,planner",
        "app_url": "https://app.example.test",
    }.items():
        monkeypatch.setattr(settings, name, value)
    monkeypatch.setattr(plans, "client", lambda *_: fake)
    monkeypatch.setattr(plans, "_prices", {})
    return fake


def news(person, id="", secret=SECRET, kind="customer.subscription.updated"):
    """What Stripe sends. It holds old facts on purpose: only the id counts."""
    id = f"sub{id}_{person.user}"
    body = json.dumps(
        {
            "id": "evt_1",
            "object": "event",
            "type": kind,
            "data": {"object": {"id": id, "object": "subscription", "status": "old"}},
        }
    )
    stamp = int(time.time())
    signed = hmac.new(
        secret.encode(), f"{stamp}.{body}".encode(), hashlib.sha256
    ).hexdigest()
    path = "/api/work/public/stripe"
    return person.client.post(
        path,
        content=body,
        headers={
            **authorization("POST", path, None, "visitor"),
            "Stripe-Signature": f"t={stamp},v1={signed}",
        },
    )


def buy(person, every="month"):
    person.post("/plan/buy", {"every": every})


def test_without_the_settings_nobody_has_limits(ann):
    profile = ann.get("/profile")
    assert (profile["hasPlans"], profile["locked"]) == (False, [])
    assert ann.send("GET", "/plan").status_code == 404
    assert ann.send("POST", "/plan/buy", {"every": "month"}).status_code == 404
    assert news(ann).status_code == 404
    for _ in range(4):
        ann.post("/jobs", JOB)


def test_the_free_plan_fills_up_each_month(ann, bob, shop):
    job = ann.post("/jobs", JOB)["id"]
    ann.post("/jobs", {**JOB, "isSample": True})
    ann.post("/products", PRODUCT)
    for path, body in (("/jobs", JOB), ("/products", PRODUCT)):
        full = ann.send("POST", path, body)
        assert full.status_code == 402
        assert "The free plan has 2 new ones a month" in full.json()["detail"]
    # What is there already keeps working, also samples and other people.
    ann.post(f"/jobs/{job}", {**JOB, "title": "New name"})
    ann.post("/jobs", {**JOB, "isSample": True})
    bob.post("/jobs", JOB)
    plan = ann.get("/plan")
    assert (plan["paid"], plan["jobsAdded"], plan["jobsAMonth"]) == (False, 2, 2)
    assert plan["prices"] == [
        {"every": "month", "cents": 700},
        {"every": "year", "cents": 7000},
    ]


def test_the_free_plan_does_not_open_paid_parts(ann, shop):
    job = ann.post("/jobs", JOB)["id"]
    assert ann.get("/profile")["locked"] == [
        "papers",
        "reminders",
        "photos",
        "tax",
        "planner",
    ]
    quote = {"includes": [], "validUntil": "2030-01-01"}
    for method, path, body in (
        ("GET", "/tax", None),
        ("GET", "/outlook", None),
        ("GET", "/nudges", None),
        ("POST", f"/jobs/{job}/quote", quote),
        ("POST", f"/jobs/{job}/invoice", {}),
    ):
        assert ann.send(method, path, body).status_code == 402, path
    for path in ("/jobs", "/numbers", "/summary/week/2026-12-01", "/customers"):
        assert ann.get(path) is not None


def test_a_subscription_starts_renews_and_ends(ann, bob, shop):
    buy(ann)
    assert shop.pages[-1]["line_items"] == [{"price": "price_m", "quantity": 1}]
    assert shop.pages[-1]["success_url"] == "https://app.example.test/plan?paid=1"
    # Coming back from the page is not proof of paying.
    assert ann.get("/plan")["paid"] is False

    shop.put(ann, "active")
    assert news(ann, kind="customer.subscription.created").status_code == 200
    plan = ann.get("/plan")
    assert (plan["paid"], plan["every"], plan["ends"]) == (True, "month", False)
    assert datetime.fromisoformat(plan["until"]) == datetime.fromtimestamp(JANUARY, UTC)
    assert ann.get("/profile")["locked"] == []
    for _ in range(4):
        ann.post("/jobs", JOB)
    assert ann.get("/tax")["percent"]
    assert bob.get("/plan")["paid"] is False
    assert ann.send("POST", "/plan/buy", {"every": "year"}).status_code == 409

    shop.put(ann, "active", until=FEBRUARY)
    news(ann)
    until = ann.get("/plan")["until"]
    assert datetime.fromisoformat(until) == datetime.fromtimestamp(FEBRUARY, UTC)

    shop.put(ann, "past_due", until=FEBRUARY)
    news(ann)
    plan = ann.get("/plan")
    assert (plan["paid"], plan["cardFailed"]) == (True, True)

    # Canceled: it works until the paid time is over.
    shop.put(ann, "active", until=FEBRUARY, cancel_at_period_end=True)
    news(ann)
    plan = ann.get("/plan")
    assert (plan["paid"], plan["ends"]) == (True, True)
    shop.put(ann, "canceled", until=FEBRUARY)
    news(ann, kind="customer.subscription.deleted")
    assert ann.get("/plan")["paid"] is False
    assert ann.send("POST", "/jobs", JOB).status_code == 402

    # Back again, for a year. Late news about the old one changes nothing.
    buy(ann, "year")
    assert len(shop.customers) == 1
    shop.put(ann, "active", price="price_y", id="2")
    news(ann, id="2")
    news(ann)
    plan = ann.get("/plan")
    assert (plan["paid"], plan["every"]) == (True, "year")


def test_only_stripe_can_say_someone_paid(ann, shop):
    buy(ann)
    shop.put(ann, "active")
    assert news(ann, secret="whsec_wrong").status_code == 400
    path = "/public/stripe"
    assert ann.send("POST", path, {"type": "x"}).status_code == 400
    assert ann.get("/plan")["paid"] is False


def test_stripe_out_of_reach(ann, shop):
    assert ann.send("POST", "/plan/change").status_code == 409
    buy(ann)
    shop.down = True
    answer = ann.send("POST", "/plan/buy", {"every": "month"})
    assert answer.status_code == 409
    assert "could not reach the payment service" in answer.json()["detail"]
    shop.put(ann, "active")
    # Not taken, so Stripe sends it again.
    assert news(ann).status_code == 503
    assert ann.get("/plan")["prices"] == []
    shop.down = False
    assert news(ann).status_code == 200
    assert ann.post("/plan/change")["url"] == "https://pay.example.test/page"


def test_leaving_stops_the_payments_first(ann, api, shop):
    client, _, _, user = api
    buy(ann)
    shop.put(ann, "active")
    news(ann)
    headers = authorization("DELETE", "/api/account", None, user)
    shop.down = True
    with pytest.raises(stripe.APIConnectionError):
        client.delete("/api/account", headers=headers)
    assert ann.get("/plan")["paid"] is True
    shop.down = False
    assert client.delete("/api/account", headers=headers).status_code == 200
    assert shop.canceled == [f"sub_{user}"]


def test_more_questions_on_the_paid_plan(ann, ai, shop, monkeypatch):
    from api.config import get_settings

    monkeypatch.setattr(get_settings(), "ai_questions_a_month_paid", 50)
    assert ann.get("/helper")["limit"] == 3
    buy(ann)
    shop.put(ann, "active")
    news(ann)
    assert ann.get("/helper")["limit"] == 50
    assert ann.get("/plan")["paidQuestionsAMonth"] == 50


def test_a_wrong_part_stops_the_server():
    from api.config import Settings

    with pytest.raises(ValueError, match="unknown names"):
        Settings(paid_parts="papers,foto")
    assert Settings(paid_parts=" papers , tax").paid_part_list == ["papers", "tax"]
