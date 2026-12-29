"""Reviews: asked for after a finished job, written by the customer, shown if the owner
wants to. The owner can never write or change one."""

import secrets
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException

from api.rfq.auth import require_user
from api.rfq.db import connection

from .db import Account, Me, ready
from .jobs import lock_job
from .models import (
    Done,
    PublicReview,
    Review,
    ReviewInput,
    ShowInput,
)

router = APIRouter(prefix="/api/work")
public_router = APIRouter(prefix="/api/work/public/reviews/{token}")

REVIEWS = """
    select r.*, j.title as job_title, j.customer_name
    from work.reviews r join work.jobs j on j.id = r.job_id
    where j.workspace_id = %s
"""


def load_review(me: Account, job_id: UUID) -> dict:
    row = me.one(REVIEWS + " and r.job_id = %s", me.workspace, job_id)
    if row is None:
        raise HTTPException(404, "That review was not found.")
    return row


@router.get("/reviews", response_model=list[Review])
def list_reviews(me: Me):
    return me.all(
        REVIEWS + " order by coalesce(r.written_at, r.created_at) desc", me.workspace
    )


@router.post("/jobs/{job_id}/review", response_model=Review)
def ask_for_review(job_id: UUID, me: Me):
    """The customer's own link for this job, made once."""
    job = lock_job(me, job_id)
    if job["is_sample"]:
        raise HTTPException(409, "A sample job has no real customer to ask.")
    if job["stage"] != "done":
        raise HTTPException(409, "Finish this job first.")
    me.conn.execute(
        "insert into work.reviews(job_id, token) values (%s, %s) on conflict do nothing",
        (job_id, secrets.token_urlsafe(18)),
    )
    return load_review(me, job_id)


@router.post("/reviews/{job_id}", response_model=Review)
def show_review(job_id: UUID, body: ShowInput, me: Me):
    if load_review(me, job_id)["stars"] is None:
        raise HTTPException(409, "Your customer did not write this review yet.")
    if not me.one(
        "update work.reviews set shown = %s where job_id = %s and written_at = %s returning job_id",
        body.shown,
        job_id,
        body.written_at,
    ):
        raise HTTPException(409, "Your customer just changed it. Open it again.")
    return load_review(me, job_id)


@router.delete("/reviews/{job_id}", response_model=Done)
def delete_review(job_id: UUID, me: Me):
    """The review is gone and its link stops working."""
    load_review(me, job_id)
    me.conn.execute("delete from work.reviews where job_id = %s", (job_id,))
    return Done()


def find(conn, token: str, user: str) -> dict:
    row = conn.execute(
        """
        select r.job_id, r.stars, r.words, r.name, w.name as business_name, p.trade,
            j.title as job_title, exists (
                select 1 from public.workspace_members m
                where m.workspace_id = w.id and m.user_id = %s) as is_owner
        from work.reviews r join work.jobs j on j.id = r.job_id
        join public.business_workspaces w on w.id = j.workspace_id
        join work.profiles p on p.workspace_id = w.id
        where r.token = %s
        """,
        (user, token),
    ).fetchone()
    if row is None:
        raise HTTPException(404, "This link does not work anymore.")
    return row


def find_to_change(conn, token: str, user: str) -> dict:
    row = find(conn, token, user)
    if row["is_owner"]:
        raise HTTPException(403, "Only your customer can write this review.")
    return row


@public_router.get("", response_model=PublicReview)
def read_public_review(token: str, user: str = Depends(require_user)):
    ready()
    with connection() as conn:
        return find(conn, token, user)


@public_router.post("", response_model=PublicReview)
def write_review(token: str, body: ReviewInput, user: str = Depends(require_user)):
    ready()
    with connection() as conn:
        row = find_to_change(conn, token, user)
        conn.execute(
            """
            update work.reviews set stars = %s, words = %s, name = %s,
                written_at = now(), shown = null
            where job_id = %s
            """,
            (body.stars, body.words, body.name, row["job_id"]),
        )
        return find(conn, token, user)


@public_router.delete("", response_model=PublicReview)
def take_back_review(token: str, user: str = Depends(require_user)):
    """The customer's words are erased. They can still write a new review."""
    ready()
    with connection() as conn:
        row = find_to_change(conn, token, user)
        conn.execute(
            """
            update work.reviews set stars = null, words = '', name = '',
                written_at = null, shown = null
            where job_id = %s
            """,
            (row["job_id"],),
        )
        return find(conn, token, user)
