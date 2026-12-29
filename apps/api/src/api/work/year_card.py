"""A year in a few proud numbers, for a picture the person can share.

Only counts: no customer, job or product is ever named.
"""

from datetime import date, timedelta

from fastapi import APIRouter, HTTPException

from .db import Account, Me
from .jobs import list_jobs
from .models import YearCard
from .numbers import Made
from .summary import EARLIEST, by_month

router = APIRouter(prefix="/api/work/year-card")

# A year is worth looking back on once most of it is there.
READY_MONTH = 12


def make_card(me: Account, year: int) -> YearCard:
    today = me.today()
    if not EARLIEST.year <= year <= today.year:
        raise HTTPException(422, "Pick this year or one before it.")
    start, end = date(year, 1, 1), date(year + 1, 1, 1)
    jobs = list_jobs(me)
    made = Made(me, jobs, start)
    totals = made.between(start, end)
    done = [
        job
        for job in jobs
        if job.result and not job.is_sample and start <= job.result.done_on < end
    ]
    months = by_month(made, start, min(end, today + timedelta(days=1)))
    busiest = max(months, key=lambda month: month.profit.income_cents)
    stars = me.one(
        """
        select count(*) as count, coalesce(sum(r.stars), 0) as sum
        from work.reviews r
        join work.jobs j on j.id = r.job_id
        join work.job_results d on d.job_id = j.id
        where j.workspace_id = %s and not j.is_sample and r.shown
            and d.done_on >= %s and d.done_on < %s
        """,
        me.workspace,
        start,
        end,
    )
    return YearCard(
        year=year,
        ready=year < today.year or today.month >= READY_MONTH,
        jobs=totals.jobs,
        sold=totals.sold,
        minutes=totals.profit.minutes,
        customers=len({job.customer_name.lower() for job in done if job.customer_name}),
        busiest_month=busiest.starts_on if busiest.profit.income_cents > 0 else None,
        reviews=stars["count"],
        # Tenths of a star, rounded down so it never sounds better than it is.
        star_tenths=stars["sum"] * 10 // stars["count"] if stars["count"] else 0,
        made_cents=totals.profit.profit_cents,
    )


@router.get("/{year}", response_model=YearCard)
def read_year_card(year: int, me: Me):
    return make_card(me, year)
