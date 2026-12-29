"""What the business really made, by month and year. Plain sums, before taxes."""

from collections.abc import Iterable
from datetime import date, timedelta

from fastapi import APIRouter

from .db import Account, Me
from .jobs import list_jobs
from .models import Earner, Job, Numbers, Product, Profit, Totals
from .products import list_products
from .profit import per_hour, work_out

router = APIRouter(prefix="/api/work/numbers")

SALES = """
    select s.sold_on, s.quantity, s.income_cents, s.fee_cents, s.minutes,
        (select coalesce(sum(c.cents), 0)::bigint from work.sale_costs c
         where c.sale_id = s.id) as cost_cents
    from work.sales s join work.products p on p.id = s.product_id
    where p.workspace_id = %s and not p.is_sample and s.sold_on >= %s
"""


def add_up(profits: Iterable[Profit]) -> Profit:
    profits = list(profits)
    minutes = sum(profit.minutes for profit in profits)
    made = sum(profit.profit_cents for profit in profits)
    return Profit(
        income_cents=sum(profit.income_cents for profit in profits),
        fee_cents=sum(profit.fee_cents for profit in profits),
        cost_cents=sum(profit.cost_cents for profit in profits),
        minutes=minutes,
        profit_cents=made,
        hourly_cents=per_hour(made, minutes),
    )


def month_before(first: date) -> date:
    return (first - timedelta(days=1)).replace(day=1)


def work_out_numbers(me: Account, jobs: list[Job], products: list[Product]) -> Numbers:
    """Sums of finished jobs and added sales. Samples are not real money."""
    today = me.today()
    month = today.replace(day=1)
    year = today.replace(month=1, day=1)
    before = month_before(month)
    results = [job.result for job in jobs if job.result and not job.is_sample]
    # Last month can be in the year before.
    sales = [
        (
            row["sold_on"],
            row["quantity"],
            work_out(
                row["income_cents"], row["cost_cents"], row["minutes"], row["fee_cents"]
            ),
        )
        for row in me.all(SALES, me.workspace, min(year, before))
    ]

    def between(start: date, end: date) -> Totals:
        done = [r.profit for r in results if start <= r.done_on < end]
        sold = [sale for sale in sales if start <= sale[0] < end]
        return Totals(
            starts_on=start,
            jobs=len(done),
            sold=sum(quantity for _, quantity, _ in sold),
            profit=add_up(done + [profit for *_, profit in sold]),
        )

    tomorrow = today + timedelta(days=1)
    earners = [
        Earner(kind="job", id=job.id, title=job.title, profit=job.result.profit)
        for job in jobs
        if job.result and not job.is_sample
    ] + [
        Earner(kind="product", id=item.id, title=item.name, profit=item.profit)
        for item in products
        if item.profit and not item.is_sample
    ]
    return Numbers(
        this_month=between(month, tomorrow),
        last_month=between(before, month),
        this_year=between(year, tomorrow),
        best=sorted(
            (earner for earner in earners if earner.profit.hourly_cents is not None),
            key=lambda earner: earner.profit.hourly_cents or 0,
            reverse=True,
        )[:3],
    )


@router.get("", response_model=Numbers)
def read_numbers(me: Me):
    return work_out_numbers(me, list_jobs(me), list_products(me))
