"""How a week, a month or a year went, added up from the saved jobs, sales and drives."""

from datetime import date, timedelta

from fastapi import APIRouter, HTTPException, Response

from .db import Account, Me
from .jobs import list_jobs
from .miles import list_trips
from .models import Earner, Job, Span, Spent, Summary, Totals, Trip
from .numbers import Entry, Made, add_up
from .papers import answer, business
from .year_pdf import render_year

router = APIRouter(prefix="/api/work/summary")

EARLIEST = date(2000, 1, 1)


def starts(span: Span, day: date) -> date:
    if span == "week":
        # Monday, so that a weekend's work stays in one week.
        return day - timedelta(days=day.weekday())
    return day.replace(day=1) if span == "month" else day.replace(month=1, day=1)


LONGEST: dict[Span, int] = {"week": 7, "month": 31, "year": 366}


def next_start(span: Span, start: date) -> date:
    return starts(span, start + timedelta(days=LONGEST[span]))


def start_before(span: Span, start: date) -> date:
    return starts(span, start - timedelta(days=1))


def add_costs(entries: list[Entry]) -> list[Spent]:
    """Costs with the same name together, whatever their capital letters."""
    sums: dict[str, Spent] = {}
    for entry in entries:
        for cost in entry.costs:
            # The app names these itself, such as "Driving, 40 miles".
            label = "Driving" if cost.label.startswith("Driving, ") else cost.label
            spent = sums.setdefault(label.lower(), Spent(label=label, cents=0))
            spent.cents += cost.cents
    return sorted(
        (cost for cost in sums.values() if cost.cents), key=lambda cost: -cost.cents
    )


def add_earners(entries: list[Entry]) -> list[Earner]:
    """Each job, and each product with all of its sales together."""
    found: dict = {}
    for entry in entries:
        found.setdefault((entry.kind, entry.id), []).append(entry)
    earners = [
        Earner(
            kind=kind, id=id, title=same[0].title, profit=add_up(e.profit for e in same)
        )
        for (kind, id), same in found.items()
    ]
    return sorted(
        earners,
        key=lambda item: (
            item.profit.hourly_cents is None,
            -(item.profit.hourly_cents or 0),
        ),
    )


def received(jobs: list[Job], entries: list[Entry], start: date, end: date) -> int:
    real = [job for job in jobs if not job.is_sample]
    return (
        sum(
            payment.cents
            for job in real
            for payment in job.payments
            if start <= payment.paid_on < end
        )
        + sum(
            job.result.extra_cents
            for job in real
            if job.result and start <= job.result.done_on < end
        )
        + sum(entry.profit.income_cents for entry in entries if entry.kind == "product")
    )


def first_day(jobs: list[Job], made: Made, trips: list[Trip]) -> date | None:
    days = [entry.day for entry in made.entries] + [trip.driven_on for trip in trips]
    days += [
        payment.paid_on for job in jobs if not job.is_sample for payment in job.payments
    ]
    return min((day for day in days if day >= EARLIEST), default=None)


def by_month(made: Made, start: date, end: date) -> list[Totals]:
    months = []
    while start < end:
        after = next_start("month", start)
        months.append(made.between(start, after))
        start = after
    return months


def sum_up(me: Account, span: Span, day: date) -> Summary:
    today = me.today()
    if not EARLIEST <= day <= today:
        raise HTTPException(422, "Pick a day up to today.")
    start = starts(span, day)
    end, before = next_start(span, start), start_before(span, start)
    jobs, trips = list_jobs(me), list_trips(me)
    made = Made(me, jobs, EARLIEST)
    entries = made.within(start, end)
    driven = [trip for trip in trips if start <= trip.driven_on < end]
    return Summary(
        span=span,
        starts_on=start,
        ends_on=end - timedelta(days=1),
        is_now=today < end,
        totals=made.between(start, end),
        before=made.between(before, start),
        received_cents=received(jobs, entries, start, end),
        costs=add_costs(entries),
        earners=add_earners(entries),
        tenths=sum(trip.tenths for trip in driven),
        miles_cents=sum(trip.value_cents for trip in driven),
        months=by_month(made, start, min(end, today + timedelta(days=1)))
        if span == "year"
        else [],
        first_on=first_day(jobs, made, trips),
    )


@router.get("/{span}/{day}", response_model=Summary)
def read_summary(span: Span, day: date, me: Me):
    return sum_up(me, span, day)


@router.get("/year/{year}/pdf")
def year_pdf(year: int, me: Me) -> Response:
    today = me.today()
    if not EARLIEST.year <= year <= today.year:
        raise HTTPException(422, "Pick this year or one before it.")
    who = business(me)
    summary = sum_up(me, "year", min(date(year, 12, 31), today))
    return answer(f"Year-{year}", render_year(summary, who, today))
