"""Finishing a job: what it really cost, how long it took, and what was made."""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException

from .db import Account, account
from .jobs import load_job, lock_job
from .models import FinishInput, Job

router = APIRouter(prefix="/api/work/jobs/{job_id}")


@router.post("/finish", response_model=Job)
def finish_job(job_id: UUID, body: FinishInput, me: Account = Depends(account)):
    """Save the real numbers, or change them later."""
    job = lock_job(me, job_id)
    today = me.today()
    if job["stage"] == "lost":
        raise HTTPException(409, "Open this job again first.")
    if body.done_on and body.done_on > today:
        raise HTTPException(422, "Pick the day it was finished, not a day to come.")
    me.conn.execute(
        """
        insert into work.job_results(job_id, done_on, minutes, extra_cents)
        values (%s, %s, %s, %s)
        on conflict (job_id) do update set done_on = excluded.done_on,
            minutes = excluded.minutes, extra_cents = excluded.extra_cents
        """,
        (job_id, body.done_on or today, body.minutes, body.extra_cents),
    )
    me.conn.execute("delete from work.job_real_costs where job_id = %s", (job_id,))
    for position, cost in enumerate(body.costs):
        me.conn.execute(
            "insert into work.job_real_costs(job_id, position, label, cents) values (%s, %s, %s, %s)",
            (job_id, position, cost.label, cost.cents),
        )
    me.conn.execute(
        "update work.jobs set stage = 'done', updated_at = now() where id = %s",
        (job_id,),
    )
    return load_job(me, job_id)


@router.delete("/finish", response_model=Job)
def reopen_job(job_id: UUID, me: Account = Depends(account)):
    lock_job(me, job_id)
    me.conn.execute("delete from work.job_results where job_id = %s", (job_id,))
    me.conn.execute(
        "update work.jobs set stage = 'working', updated_at = now() where id = %s and stage = 'done'",
        (job_id,),
    )
    return load_job(me, job_id)
