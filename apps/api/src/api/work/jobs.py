"""Jobs: what someone was asked to do, what it should cost, and the price."""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException

from .db import Account, account
from .models import Done, Job, JobInput

router = APIRouter(prefix="/api/work/jobs")

JOBS = """
    select j.*, coalesce(
        (select jsonb_agg(jsonb_build_object('label', c.label, 'cents', c.guess_cents)
                          order by c.position)
         from work.job_costs c where c.job_id = j.id), '[]'::jsonb) as costs
    from work.jobs j
    where j.workspace_id = %s
"""


def load_job(me: Account, job_id: UUID) -> Job:
    row = me.one(JOBS + " and j.id = %s", me.workspace, job_id)
    if row is None:
        raise HTTPException(404, "That job was not found.")
    return Job(**row)


def lock_job(me: Account, job_id: UUID) -> dict:
    """The job's own row, held until this request ends."""
    row = me.one(
        "select * from work.jobs where workspace_id = %s and id = %s for update",
        me.workspace,
        job_id,
    )
    if row is None:
        raise HTTPException(404, "That job was not found.")
    return row


def save_costs(me: Account, job_id: UUID, body: JobInput) -> None:
    me.conn.execute("delete from work.job_costs where job_id = %s", (job_id,))
    for position, cost in enumerate(body.costs):
        me.conn.execute(
            "insert into work.job_costs(job_id, position, label, guess_cents) values (%s, %s, %s, %s)",
            (job_id, position, cost.label, cost.cents),
        )


@router.get("", response_model=list[Job])
def list_jobs(me: Account = Depends(account)):
    return [
        Job(**row) for row in me.all(JOBS + " order by j.created_at desc", me.workspace)
    ]


@router.post("", response_model=Job)
def create_job(body: JobInput, me: Account = Depends(account)):
    row = me.one(
        """
        insert into work.jobs
            (workspace_id, title, customer_name, minutes, hourly_cents, price_cents, is_sample)
        values (%s, %s, %s, %s, %s, %s, %s) returning id
        """,
        me.workspace,
        body.title,
        body.customer_name,
        body.minutes,
        body.hourly_cents,
        body.price_cents,
        body.is_sample,
    )
    save_costs(me, row["id"], body)
    return load_job(me, row["id"])


@router.get("/{job_id}", response_model=Job)
def read_job(job_id: UUID, me: Account = Depends(account)):
    return load_job(me, job_id)


@router.post("/{job_id}", response_model=Job)
def update_job(job_id: UUID, body: JobInput, me: Account = Depends(account)):
    lock_job(me, job_id)
    me.conn.execute(
        """
        update work.jobs set title = %s, customer_name = %s, minutes = %s,
            hourly_cents = %s, price_cents = %s, updated_at = now()
        where id = %s
        """,
        (
            body.title,
            body.customer_name,
            body.minutes,
            body.hourly_cents,
            body.price_cents,
            job_id,
        ),
    )
    save_costs(me, job_id, body)
    return load_job(me, job_id)


@router.delete("/{job_id}", response_model=Done)
def delete_job(job_id: UUID, me: Account = Depends(account)):
    lock_job(me, job_id)
    me.conn.execute("delete from work.jobs where id = %s", (job_id,))
    return Done()
