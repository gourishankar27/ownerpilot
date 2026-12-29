"""Work from before the app, added in one step so the patterns have something to go on."""

from datetime import datetime, time
from zoneinfo import ZoneInfo

from fastapi import APIRouter, HTTPException

from .db import Me
from .jobs import link_customer, load_job
from .models import Job, PastJobInput
from .summary import EARLIEST

router = APIRouter(prefix="/api/work/jobs")


@router.post("/past", response_model=Job)
def add_past_job(body: PastJobInput, me: Me):
    if not EARLIEST <= body.done_on <= me.today():
        raise HTTPException(422, "Pick the day it was finished, up to today.")
    profile = me.one(
        "select hourly_cents, time_zone from work.profiles where workspace_id = %s",
        me.workspace,
    )
    if profile is None:
        raise HTTPException(409, "Finish setting up your business first.")
    # Listed at the time it was done, not on top of today's work.
    noon = datetime.combine(body.done_on, time(12), ZoneInfo(profile["time_zone"]))
    job = me.one(
        """
        insert into work.jobs
            (workspace_id, title, customer_name, minutes, hourly_cents, price_cents,
             stage, work_date, created_at)
        values (%s, %s, %s, %s, %s, %s, 'done', %s, least(%s, now()))
        returning id, customer_id, is_sample
        """,
        me.workspace,
        body.title,
        body.customer_name,
        body.minutes,
        profile["hourly_cents"],
        body.price_cents,
        body.done_on,
        noon,
    )
    me.conn.execute(
        "insert into work.job_results(job_id, done_on, minutes) values (%s, %s, %s)",
        (job["id"], body.done_on, body.minutes),
    )
    if body.cost_cents:
        for table, column in (
            ("job_costs", "guess_cents"),
            ("job_real_costs", "cents"),
        ):
            me.conn.execute(
                f"insert into work.{table}(job_id, position, label, {column}) values (%s, 0, 'Costs', %s)",
                (job["id"], body.cost_cents),
            )
    if body.paid and body.price_cents:
        me.conn.execute(
            "insert into work.payments(job_id, cents, paid_on) values (%s, %s, %s)",
            (job["id"], body.price_cents, body.done_on),
        )
    link_customer(me, {**job, "customer_name": ""}, body.customer_name)
    return load_job(me, job["id"])
