"""Past customers who may be ready to book again. The person sends every message."""

from datetime import date, timedelta
from statistics import median
from uuid import UUID

from fastapi import APIRouter

from .customers import load_customer
from .db import Account, Me
from .jobs import list_jobs
from .models import Done, Job, Nudge

router = APIRouter(prefix="/api/work/nudges")

# Nobody is suggested sooner than this after their last job.
QUIET_DAYS = 30
# With only one job there is no rhythm to go by yet.
AFTER_ONE_JOB = 60
# "You did this last December" is worth saying this long before the day comes round.
AHEAD_DAYS = 60
JUST_PAST_DAYS = 7
# Someone from longer ago is not waiting for a message.
TOO_LONG_AGO = 730
# How long a customer stays off the list once the person is done with them.
REST_DAYS = 90


def a_year_later(day: date) -> date:
    try:
        return day.replace(year=day.year + 1)
    except ValueError:
        return date(day.year + 1, 2, 28)


def why_now(done: list[Job], today: date) -> Nudge | None:
    """The best reason to write to one customer, from their finished jobs."""
    days = {job.id: job.result.done_on for job in done if job.result}
    done = sorted(done, key=lambda job: days[job.id])
    last = done[-1]
    since = (today - days[last.id]).days
    if not QUIET_DAYS <= since <= TOO_LONG_AGO:
        return None
    about = {
        "customer_id": last.customer_id,
        "name": last.customer_name,
        "phone": "",
        "email": "",
        "days_since": since,
    }
    for job in reversed(done):
        left = (a_year_later(days[job.id]) - today).days
        if -JUST_PAST_DAYS <= left <= AHEAD_DAYS:
            return Nudge(
                **about,
                kind="year",
                job_id=job.id,
                job_title=job.title,
                done_on=days[job.id],
                usual_days=None,
            )
    each = sorted(set(days.values()))
    usual = (
        round(median((b - a).days for a, b in zip(each, each[1:])))
        if len(each) > 1
        else None
    )
    if since < (AFTER_ONE_JOB if usual is None else usual * 1.5):
        return None
    return Nudge(
        **about,
        kind="quiet",
        job_id=last.id,
        job_title=last.title,
        done_on=days[last.id],
        # Two jobs can be chance. Three show how often someone books.
        usual_days=usual if len(each) > 2 else None,
    )


def find_nudges(me: Account, jobs: list[Job]) -> list[Nudge]:
    today = me.today()
    theirs: dict[UUID, list[Job]] = {}
    for job in jobs:
        if job.customer_id and not job.is_sample:
            theirs.setdefault(job.customer_id, []).append(job)
    people = {
        row["id"]: row
        for row in me.all(
            """
            select id, name, phone, email from work.customers
            where workspace_id = %s and (nudge_after is null or nudge_after <= %s)
            """,
            me.workspace,
            today,
        )
    }
    found = []
    for customer, mine in theirs.items():
        # Someone with work under way hears from the person anyway.
        if customer not in people or any(
            job.stage in ("priced", "quoted", "working") for job in mine
        ):
            continue
        done = [job for job in mine if job.result]
        nudge = why_now(done, today) if done else None
        if nudge:
            who = people[customer]
            found.append(
                nudge.model_copy(update={key: who[key] for key in who if key != "id"})
            )
    # The ones with a day coming up first, then whoever was here most recently.
    return sorted(
        found,
        key=lambda item: (
            item.kind != "year",
            a_year_later(item.done_on) if item.kind == "year" else today,
            item.days_since,
        ),
    )


@router.get("", response_model=list[Nudge])
def list_nudges(me: Me):
    return find_nudges(me, list_jobs(me))


@router.post("/{customer_id}/rest", response_model=Done)
def rest(customer_id: UUID, me: Me):
    """Take someone off the list for a while. They return if they do not book."""
    load_customer(me, customer_id)
    me.conn.execute(
        "update work.customers set nudge_after = %s where id = %s",
        (me.today() + timedelta(days=REST_DAYS), customer_id),
    )
    return Done()
