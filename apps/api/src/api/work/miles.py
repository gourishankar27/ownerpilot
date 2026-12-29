"""Business drives, and what they are worth at the IRS standard rate."""

from datetime import date
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException

from .db import Account, account
from .models import Done, Trip, TripInput

router = APIRouter(prefix="/api/work/trips")

# Tenths of a cent for each business mile, from the first day a rate applies. The IRS
# announces a new one each December, and sometimes changes it during the year:
# Notice 2024-08, Notice 2025-5, Notice 2026-10, Announcement 2026-11, Notice 2027-2.
RATES = [
    (date(2024, 1, 1), 670),
    (date(2025, 1, 1), 700),
    (date(2026, 1, 1), 725),
    (date(2026, 7, 1), 760),
    (date(2027, 1, 1), 765),
]


def rate_on(day: date) -> int:
    """The rate for a day. The newest one stays until the next is added here."""
    return [rate for start, rate in RATES if start <= day][-1]


def worth(tenths: int, day: date) -> int:
    """Whole cents, with half a cent rounded up."""
    return (tenths * rate_on(day) + 50) // 100


def to_trip(row: dict) -> Trip:
    day = row["driven_on"]
    return Trip(**row, rate=rate_on(day), value_cents=worth(row["tenths"], day))


TRIPS = """
    select t.*, j.title as job_title from work.trips t
    left join work.jobs j on j.id = t.job_id where t.workspace_id = %s
"""


def load_trip(me: Account, trip_id: UUID) -> Trip:
    row = me.one(TRIPS + " and t.id = %s", me.workspace, trip_id)
    if row is None:
        raise HTTPException(404, "That drive was not found.")
    return to_trip(row)


def check(me: Account, body: TripInput) -> None:
    if body.driven_on > me.today():
        raise HTTPException(422, "Pick the day you drove, not a day to come.")
    if body.driven_on < RATES[0][0]:
        raise HTTPException(422, f"Pick a day from {RATES[0][0].year} or later.")
    if body.job_id and not me.one(
        "select 1 as found from work.jobs where workspace_id = %s and id = %s",
        me.workspace,
        body.job_id,
    ):
        raise HTTPException(404, "That job was not found.")


@router.get("", response_model=list[Trip])
def list_trips(me: Account = Depends(account)):
    rows = me.all(TRIPS + " order by t.driven_on desc, t.created_at desc", me.workspace)
    return [to_trip(row) for row in rows]


@router.post("", response_model=Trip)
def add_trip(body: TripInput, me: Account = Depends(account)):
    check(me, body)
    row = me.one(
        """
        insert into work.trips(workspace_id, job_id, driven_on, tenths, label)
        values (%s, %s, %s, %s, %s) returning id
        """,
        me.workspace,
        body.job_id,
        body.driven_on,
        body.tenths,
        body.label,
    )
    return load_trip(me, row["id"])


@router.get("/{trip_id}", response_model=Trip)
def read_trip(trip_id: UUID, me: Account = Depends(account)):
    return load_trip(me, trip_id)


@router.post("/{trip_id}", response_model=Trip)
def change_trip(trip_id: UUID, body: TripInput, me: Account = Depends(account)):
    load_trip(me, trip_id)
    check(me, body)
    me.conn.execute(
        "update work.trips set job_id = %s, driven_on = %s, tenths = %s, label = %s where id = %s",
        (body.job_id, body.driven_on, body.tenths, body.label, trip_id),
    )
    return load_trip(me, trip_id)


@router.delete("/{trip_id}", response_model=Done)
def delete_trip(trip_id: UUID, me: Account = Depends(account)):
    load_trip(me, trip_id)
    me.conn.execute("delete from work.trips where id = %s", (trip_id,))
    return Done()
