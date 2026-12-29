"""What the business really made, by month and year. Plain sums, before taxes."""

from collections.abc import Iterable
from dataclasses import dataclass
from datetime import date, timedelta
from typing import Literal
from uuid import UUID

from fastapi import APIRouter

from .db import Account, Me
from .jobs import list_jobs
from .models import Cost, Earner, Job, Numbers, Product, Profit, Totals
from .products import list_products
from .profit import per_hour, work_out

router = APIRouter(prefix="/api/work/numbers")

SALES = """
    select p.id, p.name, s.sold_on, s.quantity, s.income_cents, s.fee_cents,
        s.minutes, coalesce(
        (select jsonb_agg(jsonb_build_object('label', c.label, 'cents', c.cents)
                          order by c.position)
         from work.sale_costs c where c.sale_id = s.id), '[]'::jsonb) as costs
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


@dataclass(frozen=True)
class Entry:
    """One finished job, or one batch of sales of a product."""

    kind: Literal["job", "product"]
    id: UUID
    title: str
    day: date
    quantity: int
    costs: list[Cost]
    profit: Profit


def to_entry(row: dict) -> Entry:
    costs = [Cost(**cost) for cost in row["costs"]]
    return Entry(
        kind="product",
        id=row["id"],
        title=row["name"],
        day=row["sold_on"],
        quantity=row["quantity"],
        costs=costs,
        profit=work_out(
            row["income_cents"],
            sum(cost.cents for cost in costs),
            row["minutes"],
            row["fee_cents"],
        ),
    )


class Made:
    """Finished jobs and added sales since a day. Samples are not real money."""

    def __init__(self, me: Account, jobs: list[Job], since: date) -> None:
        self.entries = [
            Entry(
                kind="job",
                id=job.id,
                title=job.title,
                day=job.result.done_on,
                quantity=1,
                costs=job.result.costs,
                profit=job.result.profit,
            )
            for job in jobs
            if job.result and not job.is_sample and job.result.done_on >= since
        ] + [to_entry(row) for row in me.all(SALES, me.workspace, since)]

    def within(self, start: date, end: date) -> list[Entry]:
        return [entry for entry in self.entries if start <= entry.day < end]

    def between(self, start: date, end: date) -> Totals:
        """From one day up to, but not including, another."""
        found = self.within(start, end)
        return Totals(
            starts_on=start,
            jobs=sum(entry.kind == "job" for entry in found),
            sold=sum(entry.quantity for entry in found if entry.kind == "product"),
            profit=add_up(entry.profit for entry in found),
        )


def by_month(me: Account, jobs: list[Job], months: int) -> list[Totals]:
    """This month and the ones before it, newest first."""
    starts = [me.today().replace(day=1)]
    while len(starts) < months:
        starts.append(month_before(starts[-1]))
    made = Made(me, jobs, starts[-1])
    ends = [me.today() + timedelta(days=1), *starts]
    return [made.between(start, end) for start, end in zip(starts, ends)]


def work_out_numbers(me: Account, jobs: list[Job], products: list[Product]) -> Numbers:
    today = me.today()
    month = today.replace(day=1)
    year = today.replace(month=1, day=1)
    before = month_before(month)
    tomorrow = today + timedelta(days=1)
    # Last month can be in the year before.
    made = Made(me, jobs, min(year, before))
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
        this_month=made.between(month, tomorrow),
        last_month=made.between(before, month),
        this_year=made.between(year, tomorrow),
        best=sorted(
            (earner for earner in earners if earner.profit.hourly_cents is not None),
            key=lambda earner: earner.profit.hourly_cents or 0,
            reverse=True,
        )[:3],
    )


@router.get("", response_model=Numbers)
def read_numbers(me: Me):
    return work_out_numbers(me, list_jobs(me), list_products(me))
