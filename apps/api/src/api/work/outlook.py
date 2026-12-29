"""How this month is going, and what the months ahead were like last year.

Everything here is a comparison with the person's own past, never a forecast.
"""

from datetime import date, timedelta
from statistics import median

from fastapi import APIRouter

from .db import Account, Me
from .jobs import list_jobs
from .models import Job, MonthAhead, Outlook, Pace, Totals
from .numbers import Made, month_before
from .summary import EARLIEST, add_costs, next_start

router = APIRouter(prefix="/api/work/outlook")

# How many months, before this one, each part needs.
FOR_ALERTS = 3
FOR_PLANNER = 12
# The recent months that "usual" is taken from.
RECENT = 6
# Too early in a month, one late job would look like a slow month.
FIRST_ALERT_DAY = 10
# Late enough that next month is close, early enough to still do something.
FIRST_NEXT_DAY = 15


def booked(jobs: list[Job], start: date, end: date, undated: bool) -> tuple[int, int]:
    """Jobs customers said yes to in these days, and what they should make."""
    found = [
        job
        for job in jobs
        if job.stage == "working"
        and not job.is_sample
        and (start <= job.work_date < end if job.work_date else undated)
    ]
    made = sum(job.price_cents - sum(cost.cents for cost in job.costs) for job in found)
    return len(found), made


def known_months(made: Made, month: date) -> list[date]:
    """The months before this one since the first work, newest first."""
    first = min((entry.day for entry in made.entries), default=month).replace(day=1)
    months = []
    while (before := month_before(months[-1] if months else month)) >= first:
        months.append(before)
    return months


def same_day(month: date, day: int) -> date:
    """The day after this day of the month, or the next month when it is shorter."""
    return min(month + timedelta(days=day), next_start("month", month))


def this_month(made: Made, jobs: list[Job], known: list[date], today: date) -> Pace:
    month, recent = today.replace(day=1), known[:RECENT]
    so_far = made.between(month, today + timedelta(days=1)).profit.profit_cents
    # Work that should have been done by now, or has no day yet, counts for this month.
    count, cents = booked(jobs, date.min, next_start("month", month), undated=True)
    by_now = [
        made.between(start, same_day(start, today.day)).profit.profit_cents
        for start in recent
    ]
    usual = round(median(by_now)) if by_now else 0
    return Pace(
        starts_on=month,
        made_cents=so_far,
        booked_jobs=count,
        booked_cents=cents,
        usual_cents=usual,
        slow=len(known) >= FOR_ALERTS
        and today.day >= FIRST_ALERT_DAY
        and usual > 0
        and (so_far + cents) * 10 < usual * 6,
    )


def ordinary(ahead: list[MonthAhead]) -> int:
    """What the month in the middle made, so one great month does not make the rest
    look slow. Someone who works half the year or less goes by the average."""
    made = [month.last_year.profit.profit_cents for month in ahead]
    return max(round(median(made)), 0) or sum(made) // 12


def level(last_year: Totals, usual: int) -> str:
    made = last_year.profit.profit_cents
    if made * 3 >= usual * 4:
        return "busy"
    return "slow" if made * 3 <= usual * 2 else "usual"


def months_ahead(made: Made, jobs: list[Job], today: date) -> list[MonthAhead]:
    start, found = next_start("month", today.replace(day=1)), []
    while len(found) < 12:
        end, before = next_start("month", start), start.replace(year=start.year - 1)
        if before == today.replace(day=1):
            # This month is not over, so it says nothing about a whole one yet.
            before = before.replace(year=before.year - 1)
        after = next_start("month", before)
        count, cents = booked(jobs, start, end, undated=False)
        found.append(
            MonthAhead(
                starts_on=start,
                last_year=made.between(before, after),
                level="usual",
                spent=add_costs(made.within(before, after))[:3],
                booked_jobs=count,
                booked_cents=cents,
            )
        )
        start = end
    usual = ordinary(found)
    if usual <= 0:
        return []
    return [
        month.model_copy(update={"level": level(month.last_year, usual)})
        for month in found
    ]


def look_ahead(me: Account, jobs: list[Job]) -> Outlook:
    today = me.today()
    made = Made(me, jobs, EARLIEST)
    known = known_months(made, today.replace(day=1))
    ahead = months_ahead(made, jobs, today) if len(known) >= FOR_PLANNER else []
    pace = this_month(made, jobs, known, today)
    coming = ahead[0] if ahead else None
    return Outlook(
        months_known=len(known),
        for_alerts=FOR_ALERTS,
        for_planner=FOR_PLANNER,
        this_month=pace,
        next_is_slow=coming is not None
        and today.day >= FIRST_NEXT_DAY
        and coming.level == "slow"
        and coming.booked_cents * 10 < ordinary(ahead) * 6,
        ahead=ahead,
    )


@router.get("", response_model=Outlook)
def read_outlook(me: Me):
    return look_ahead(me, list_jobs(me))
