"""What to keep for tax: a share of what was made. A suggestion, not a tax estimate."""

from datetime import date
from uuid import UUID

from fastapi import APIRouter, HTTPException

from .db import Account, Me
from .jobs import list_jobs
from .models import Job, Tax, TaxPercent, TaxSavingInput, TaxYear
from .numbers import Made

router = APIRouter(prefix="/api/work/tax")


def share(cents: int, percent: int) -> int:
    """Rounded to whole dollars, because it is only a suggestion."""
    return (max(cents, 0) * percent + 5000) // 10000 * 100


def tax_percent(me: Account) -> int:
    row = me.one(
        "select tax_percent from work.profiles where workspace_id = %s", me.workspace
    )
    if row is None:
        raise HTTPException(409, "Finish setting up your business first.")
    return row["tax_percent"]


def unpaid_profit(jobs: list[Job], year: int) -> int:
    """The part of what was made that customers still owe. What they pay covers the
    costs first."""
    return sum(
        min(job.owed.cents, max(job.result.profit.profit_cents, 0))
        for job in jobs
        if job.result
        and job.owed
        and not job.is_sample
        and job.result.done_on.year == year
    )


def tax_year(
    made: Made, jobs: list[Job], savings: list[dict], percent: int, year: int
) -> TaxYear:
    profit = made.between(date(year, 1, 1), date(year + 1, 1, 1)).profit.profit_cents
    mine = [row for row in savings if row["year"] == year]
    saved = sum(row["cents"] for row in mine)
    suggested = share(profit, percent)
    waiting = min(share(unpaid_profit(jobs, year), percent), max(suggested - saved, 0))
    return TaxYear(
        year=year,
        profit_cents=profit,
        suggested_cents=suggested,
        waiting_cents=waiting,
        saved_cents=saved,
        to_save_cents=max(suggested - saved - waiting, 0),
        savings=mine,
    )


def work_out_tax(me: Account, jobs: list[Job]) -> Tax:
    """This year, and last year too, because its tax is due in April."""
    percent, year = tax_percent(me), me.today().year
    made = Made(me, jobs, date(year - 1, 1, 1))
    savings = me.all(
        """
        select id, year, cents, saved_on from work.tax_savings
        where workspace_id = %s and year >= %s order by saved_on desc, created_at desc
        """,
        me.workspace,
        year - 1,
    )
    this, last = (
        tax_year(made, jobs, savings, percent, each) for each in (year, year - 1)
    )
    return Tax(
        percent=percent,
        years=[this, last] if last.suggested_cents or last.saved_cents else [this],
    )


@router.get("", response_model=Tax)
def read_tax(me: Me):
    return work_out_tax(me, list_jobs(me))


@router.post("/percent", response_model=Tax)
def change_percent(body: TaxPercent, me: Me):
    tax_percent(me)
    me.conn.execute(
        "update work.profiles set tax_percent = %s, updated_at = now() where workspace_id = %s",
        (body.percent, me.workspace),
    )
    return read_tax(me)


@router.post("/savings", response_model=Tax)
def add_saving(body: TaxSavingInput, me: Me):
    today = me.today()
    if body.year not in (today.year, today.year - 1):
        raise HTTPException(422, "Pick this year or last year.")
    me.conn.execute(
        "insert into work.tax_savings(workspace_id, year, cents, saved_on) values (%s, %s, %s, %s)",
        (me.workspace, body.year, body.cents, today),
    )
    return read_tax(me)


@router.delete("/savings/{saving_id}", response_model=Tax)
def remove_saving(saving_id: UUID, me: Me):
    me.conn.execute(
        "delete from work.tax_savings where workspace_id = %s and id = %s",
        (me.workspace, saving_id),
    )
    return read_tax(me)
