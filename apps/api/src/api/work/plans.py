"""The free plan's limits, and paying for OwnerPilot itself through Stripe.

Off until the Stripe settings are filled in: then nobody has a limit or sees a price.
Prices live in Stripe and limits in the server's settings, never in this code.
"""

from datetime import UTC, date, datetime
from functools import lru_cache
import logging
import time
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Request
import stripe

from api.config import get_settings
from api.rfq.auth import require_user
from api.rfq.db import connection

from .db import Account, Me, ready
from .models import Address, Done, Plan, PlanChoice, PlanPrice

log = logging.getLogger(__name__)
router = APIRouter(prefix="/api/work/plan")
# The web server passes on what Stripe sends. Stripe's signature is checked here.
stripe_router = APIRouter(
    prefix="/api/work/public", dependencies=[Depends(require_user)]
)

# "past_due" still counts: Stripe tries the card again for some days.
PAID = ("active", "trialing", "past_due")
# These cannot come back to life, so a new one can be started.
OVER = ("canceled", "incomplete_expired", "")
PRICES_FOR_SECONDS = 600
NO_ANSWER = HTTPException(
    409, "We could not reach the payment service. Please try again in a minute."
)


@lru_cache(maxsize=1)
def client(key: str, address: str) -> stripe.StripeClient:
    return stripe.StripeClient(
        key, base_addresses={"api": address}, max_network_retries=1
    )


def shop() -> stripe.StripeClient:
    settings = get_settings()
    if not settings.can_sell:
        raise HTTPException(404, "There are no plans to choose here.")
    return client(settings.stripe_secret_key, settings.stripe_address)


def my_row(me: Account, lock: bool = False) -> dict[str, Any]:
    return (
        me.one(
            "select * from work.plans where workspace_id = %s"
            + (" for update" if lock else ""),
            me.workspace,
        )
        or {}
    )


def is_paid(me: Account) -> bool:
    return my_row(me).get("status", "") in PAID


def locked(me: Account) -> list[str]:
    """The parts of the app the free plan does not have."""
    settings = get_settings()
    if not settings.can_sell or is_paid(me):
        return []
    return settings.paid_part_list


def needs(part: str):
    """A route that only works with a plan that has this part."""

    def check(me: Me) -> None:
        if part in locked(me):
            raise HTTPException(402, "This is part of the paid plan. Open More, Plan.")

    return Depends(check)


def added_this_month(me: Account) -> int:
    first = me.today().replace(day=1)
    row = me.conn.execute(
        """
        select (select count(*) from work.jobs
                where workspace_id = %(me)s and not is_sample and created_at >= %(first)s)
            + (select count(*) from work.products
                where workspace_id = %(me)s and not is_sample and created_at >= %(first)s)
            as count
        """,
        {"me": me.workspace, "first": first},
    ).fetchone()
    return row["count"]


def next_month(day: date) -> date:
    return date(day.year + day.month // 12, day.month % 12 + 1, 1)


def check_room(me: Account) -> None:
    """Refuse one more job or product when the free plan's month is full."""
    settings = get_settings()
    most = settings.free_jobs_a_month
    if not settings.can_sell or not most or is_paid(me):
        return
    # One at a time, so two sent together cannot both be the last one.
    me.one("select pg_advisory_xact_lock(hashtext(%s))", f"room {me.workspace}")
    if added_this_month(me) >= most:
        raise HTTPException(
            402,
            f"The free plan has {most} new ones a month. More come on "
            f"{next_month(me.today()):%B} 1. To add more now, open More, then Plan.",
        )


_prices: dict[tuple[str, str], tuple[float, list[PlanPrice]]] = {}


def prices() -> list[PlanPrice]:
    settings = get_settings()
    asked = (settings.stripe_price_month, settings.stripe_price_year)
    kept = _prices.get(asked)
    if kept and time.monotonic() - kept[0] < PRICES_FOR_SECONDS:
        return kept[1]
    try:
        found = [
            PlanPrice(every=every, cents=shop().v1.prices.retrieve(price).unit_amount)
            for every, price in zip(("month", "year"), asked)
            if price
        ]
    except stripe.StripeError as error:
        log.error("Stripe prices not read: %s", type(error).__name__)
        return kept[1] if kept else []
    _prices[asked] = (time.monotonic(), found)
    return found


@router.get("", response_model=Plan)
def read_plan(me: Me):
    shop()
    settings, row = get_settings(), my_row(me)
    status = row.get("status", "")
    paid = status in PAID
    return Plan(
        paid=paid,
        every=row.get("every") or None if paid else None,
        until=row.get("paid_until") if paid else None,
        ends=paid and row["ends"],
        card_failed=status == "past_due",
        jobs_a_month=settings.free_jobs_a_month,
        jobs_added=added_this_month(me),
        questions_a_month=settings.ai_questions_a_month if settings.can_ask else 0,
        paid_questions_a_month=settings.ai_questions_a_month_paid
        if settings.can_ask
        else 0,
        paid_parts=settings.paid_part_list,
        prices=prices(),
    )


def web_page(path: str) -> str:
    return f"{get_settings().app_url.rstrip('/')}{path}"


@router.post("/buy", response_model=Address)
def buy(body: PlanChoice, me: Me):
    """Stripe's own page to pay on. The plan starts when Stripe says so."""
    pay, settings = shop(), get_settings()
    price = getattr(settings, f"stripe_price_{body.every}")
    if not price:
        raise HTTPException(422, "Pick one of the plans.")
    # Held until the end, so one person never becomes two customers.
    me.one("select pg_advisory_xact_lock(hashtext(%s))", f"plan {me.workspace}")
    row = my_row(me)
    if row.get("status", "") not in OVER:
        raise HTTPException(409, "You already have a plan. You can change it instead.")
    try:
        customer = row.get("customer")
        if not customer:
            customer = pay.v1.customers.create(
                {"metadata": {"workspace": me.workspace}}
            ).id
            me.conn.execute(
                "insert into work.plans(workspace_id, customer) values (%s, %s)",
                (me.workspace, customer),
            )
            me.conn.commit()
        page = pay.v1.checkout.sessions.create(
            {
                "mode": "subscription",
                "customer": customer,
                "line_items": [{"price": price, "quantity": 1}],
                "success_url": web_page("/plan?paid=1"),
                "cancel_url": web_page("/plan"),
            }
        )
    except stripe.StripeError as error:
        log.error("Stripe checkout failed: %s", type(error).__name__)
        raise NO_ANSWER from None
    return Address(url=page.url)


@router.post("/change", response_model=Address)
def change(me: Me):
    """Stripe's own page to change the card, switch or cancel."""
    pay, customer = shop(), my_row(me).get("customer")
    if not customer:
        raise HTTPException(409, "You do not have a plan yet.")
    try:
        page = pay.v1.billing_portal.sessions.create(
            {"customer": customer, "return_url": web_page("/plan")}
        )
    except stripe.StripeError as error:
        log.error("Stripe portal failed: %s", type(error).__name__)
        raise NO_ANSWER from None
    return Address(url=page.url)


def save_subscription(found: Any) -> None:
    """Keep what Stripe says now about one subscription."""
    item = found["items"]["data"][0]
    until = item["current_period_end"]
    settings = get_settings()
    with connection() as conn:
        conn.execute(
            """
            update work.plans set subscription = %s, status = %s, every = %s,
                paid_until = %s, ends = %s, updated_at = now()
            where customer = %s
              -- An old, ended subscription never replaces a newer one.
              and (subscription is null or subscription = %s or status = any(%s))
            """,
            (
                found["id"],
                found["status"],
                "year"
                if item["price"]["id"] == settings.stripe_price_year
                else "month",
                datetime.fromtimestamp(until, UTC),
                bool(found["cancel_at_period_end"] or found["cancel_at"]),
                found["customer"],
                found["id"],
                list(OVER),
            ),
        )


@stripe_router.post("/stripe", response_model=Done)
async def stripe_news(request: Request):
    """Stripe says something changed. Only its signed messages count."""
    from fastapi.concurrency import run_in_threadpool

    body = await request.body()
    signature = request.headers.get("stripe-signature")
    return await run_in_threadpool(take_news, body, signature)


def take_news(body: bytes, signature: str | None) -> Done:
    pay = shop()
    try:
        event = pay.construct_event(
            body, signature, get_settings().stripe_webhook_secret
        )
    except (ValueError, stripe.SignatureVerificationError):
        raise HTTPException(400, "This did not come from Stripe.") from None
    if event.type.startswith("customer.subscription."):
        ready()
        try:
            # News can come late or out of order, so ask how it is right now.
            save_subscription(pay.v1.subscriptions.retrieve(event.data.object["id"]))
        except stripe.StripeError as error:
            log.error("Stripe subscription not read: %s", type(error).__name__)
            # Stripe sends the same news again later.
            raise HTTPException(503, "Please send this again.") from None
    return Done()


def stop_paying(conn: Any, workspaces: list) -> None:
    """End the subscription of someone who is leaving, before anything is deleted."""
    if not get_settings().can_sell:
        return
    for row in conn.execute(
        """
        select subscription from work.plans
        where workspace_id = any(%s) and subscription is not null and not status = any(%s)
        """,
        (workspaces, list(OVER)),
    ).fetchall():
        try:
            shop().v1.subscriptions.cancel(row["subscription"])
        except stripe.InvalidRequestError:
            # Already gone at Stripe. Anything else still being paid is an error.
            found = shop().v1.subscriptions.retrieve(row["subscription"])
            if found.status not in OVER:
                raise
