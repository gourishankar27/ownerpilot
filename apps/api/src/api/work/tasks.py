"""A job's checklist: what to bring, do and not forget."""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException

from .db import Account, account
from .jobs import load_job, lock_job
from .models import ChecklistInput, Job, TaskDone

router = APIRouter(prefix="/api/work/jobs/{job_id}/checklist")


@router.post("", response_model=Job)
def save_checklist(job_id: UUID, body: ChecklistInput, me: Account = Depends(account)):
    """Replace the list. Lines that stay, even reworded, keep their tick."""
    lock_job(me, job_id)
    done = {
        row["id"]: row["done"]
        for row in me.all(
            "select id, done from work.job_tasks where job_id = %s", job_id
        )
    }
    me.conn.execute("delete from work.job_tasks where job_id = %s", (job_id,))
    for position, task in enumerate(body.tasks):
        # Each tick is used once, and only for this job's own lines.
        me.conn.execute(
            "insert into work.job_tasks(job_id, position, label, done) values (%s, %s, %s, %s)",
            (job_id, position, task.label, done.pop(task.id, False)),
        )
    return load_job(me, job_id)


@router.post("/{task_id}", response_model=Job)
def tick(job_id: UUID, task_id: UUID, body: TaskDone, me: Account = Depends(account)):
    lock_job(me, job_id)
    if not me.one(
        "update work.job_tasks set done = %s where job_id = %s and id = %s returning id",
        body.done,
        job_id,
        task_id,
    ):
        raise HTTPException(404, "That line is not on the list any more.")
    return load_job(me, job_id)
