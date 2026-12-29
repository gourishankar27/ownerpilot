"""Jobs: what someone was asked to do, what it should cost, and the price."""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException

from .db import Account, account
from .models import Done, Job, JobInput, StageInput

router = APIRouter(prefix="/api/work/jobs")

JOBS = """
    select j.*, coalesce(
        (select jsonb_agg(jsonb_build_object('label', c.label, 'cents', c.guess_cents)
                          order by c.position)
         from work.job_costs c where c.job_id = j.id), '[]'::jsonb) as costs,
        to_jsonb(q) as quote, to_jsonb(i) - 'details' as invoice
    from work.jobs j
    left join work.quotes q on q.job_id = j.id
    left join work.invoices i on i.job_id = j.id
    where j.workspace_id = %s
"""


def to_job(row: dict) -> Job:
    for key, letters in (("quote", "Q"), ("invoice", "INV")):
        if row[key]:
            number = "SAMPLE" if row["is_sample"] else row[key]["number"]
            row[key]["number"] = f"{letters}-{number}"
    return Job(**row)


def load_job(me: Account, job_id: UUID) -> Job:
    row = me.one(JOBS + " and j.id = %s", me.workspace, job_id)
    if row is None:
        raise HTTPException(404, "That job was not found.")
    return to_job(row)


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
        to_job(row)
        for row in me.all(JOBS + " order by j.created_at desc", me.workspace)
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
    job = lock_job(me, job_id)
    if job["price_cents"] != body.price_cents and me.one(
        "select 1 as found from work.invoices where job_id = %s", job_id
    ):
        raise HTTPException(
            409, "This job already has an invoice. Cancel the invoice to change it."
        )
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


@router.post("/{job_id}/stage", response_model=Job)
def move_job(job_id: UUID, body: StageInput, me: Account = Depends(account)):
    lock_job(me, job_id)
    if body.stage != "working" and me.one(
        "select 1 as found from work.invoices where job_id = %s", job_id
    ):
        raise HTTPException(409, "This job already has an invoice.")
    me.conn.execute(
        "update work.jobs set stage = %s, updated_at = now() where id = %s",
        (body.stage, job_id),
    )
    return load_job(me, job_id)


@router.delete("/{job_id}", response_model=Done)
def delete_job(job_id: UUID, me: Account = Depends(account)):
    lock_job(me, job_id)
    me.conn.execute("delete from work.jobs where id = %s", (job_id,))
    return Done()
