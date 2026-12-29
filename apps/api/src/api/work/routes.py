from fastapi import APIRouter, HTTPException

from api.config import get_settings

from .db import Account, Me
from .cards import public_router, router as cards_router
from .customers import router as customers_router
from .helper import router as helper_router
from .jobs import router as jobs_router
from .finish import router as finish_router
from .miles import router as miles_router
from .models import Profile, ProfileInput
from .nudges import router as nudges_router
from .numbers import router as numbers_router
from .outlook import router as outlook_router
from .past import router as past_router
from .payments import router as payments_router
from .papers import router as papers_router
from .photos import router as photos_router
from .plans import locked, needs, router as plans_router, stripe_router
from .products import router as products_router
from .reviews import public_router as public_reviews_router
from .reviews import router as reviews_router
from .sales import router as sales_router
from .speak import router as speak_router
from .summary import router as summary_router
from .tasks import router as tasks_router
from .tax import router as tax_router
from .templates import router as templates_router
from .year_card import router as year_card_router

router = APIRouter()
# Before the jobs, so that "past" is not read as a job's id.
router.include_router(past_router)
router.include_router(jobs_router)
router.include_router(nudges_router, dependencies=[needs("planner")])
router.include_router(customers_router)
router.include_router(products_router)
router.include_router(papers_router)
router.include_router(payments_router)
router.include_router(finish_router)
router.include_router(sales_router)
router.include_router(tasks_router)
router.include_router(photos_router)
router.include_router(miles_router)
router.include_router(templates_router)
router.include_router(numbers_router)
router.include_router(cards_router)
router.include_router(public_router)
router.include_router(reviews_router)
router.include_router(public_reviews_router)
router.include_router(summary_router)
router.include_router(outlook_router, dependencies=[needs("planner")])
router.include_router(year_card_router)
router.include_router(tax_router, dependencies=[needs("tax")])
router.include_router(plans_router)
router.include_router(stripe_router)
router.include_router(helper_router)
router.include_router(speak_router)

NOT_SET_UP = HTTPException(404, "Finish setting up your business first.")


def load_profile(me: Account) -> Profile:
    row = me.one("select * from work.profiles where workspace_id = %s", me.workspace)
    if row is None:
        raise NOT_SET_UP
    return Profile(
        business_name=me.business_name,
        can_email=get_settings().can_email,
        has_plans=get_settings().can_sell,
        locked=locked(me),
        **row,
    )


@router.get("/api/work/profile", response_model=Profile)
def read_profile(me: Me):
    return load_profile(me)


@router.post("/api/work/profile", response_model=Profile)
def save_profile(body: ProfileInput, me: Me):
    sells = "products" if body.trade == "sell" else "jobs"
    saved = me.one(
        """
        insert into work.profiles
            (workspace_id, trade, trade_label, sells, hourly_cents, email, phone, time_zone)
        values (%s, %s, %s, %s, %s, %s, %s, %s)
        on conflict (workspace_id) do update set
            trade = excluded.trade, trade_label = excluded.trade_label,
            sells = excluded.sells, hourly_cents = excluded.hourly_cents,
            email = excluded.email, phone = excluded.phone,
            time_zone = excluded.time_zone, updated_at = now()
        returning tax_percent
        """,
        me.workspace,
        body.trade,
        body.trade_label if body.trade == "other" else "",
        sells,
        body.hourly_cents,
        body.email,
        body.phone,
        body.time_zone,
    )
    me.one(
        "update public.business_workspaces set name = %s, updated_at = now() where id = %s returning id",
        body.business_name,
        me.workspace,
    )
    return Profile(
        sells=sells,
        can_email=get_settings().can_email,
        has_plans=get_settings().can_sell,
        locked=locked(me),
        **saved,
        **body.model_dump(),
    )
