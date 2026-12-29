"""Who has paid: deposits, payments and reminders. No money moves through here."""

import re
from uuid import UUID

from fastapi import APIRouter, HTTPException

from api.config import get_settings

from .db import Me
from .jobs import load_job, lock_job
from .models import Job, PaymentInput, RemindInput
from .pdf import money
from .plans import locked

router = APIRouter(prefix="/api/work/jobs/{job_id}")

# Exactly one address: a reminder never goes to a list.
ONE_EMAIL = re.compile(r"[^\s@,;<>\"]+@[^\s@,;<>\"]+\.[^\s@,;<>\"]+")


@router.post("/payments", response_model=Job)
def add_payment(job_id: UUID, body: PaymentInput, me: Me):
    lock_job(me, job_id)
    job = load_job(me, job_id)
    today = me.today()
    if body.paid_on and body.paid_on > today:
        raise HTTPException(422, "Pick the day they paid, not a day to come.")
    total = job.invoice.total_cents if job.invoice else job.price_cents
    left = total - job.paid_cents
    if body.cents > left:
        raise HTTPException(
            422,
            f"That is more than what is left to pay, {money(left)}."
            if left > 0
            else "This job is already paid in full.",
        )
    me.conn.execute(
        "insert into work.payments(job_id, cents, paid_on) values (%s, %s, %s)",
        (job_id, body.cents, body.paid_on or today),
    )
    # A paid deposit means they said yes.
    if job.stage in ("priced", "quoted", "lost"):
        me.conn.execute(
            "update work.jobs set stage = 'working', updated_at = now() where id = %s",
            (job_id,),
        )
    return load_job(me, job_id)


@router.delete("/payments/{payment_id}", response_model=Job)
def remove_payment(job_id: UUID, payment_id: UUID, me: Me):
    lock_job(me, job_id)
    me.conn.execute(
        "delete from work.payments where job_id = %s and id = %s",
        (job_id, payment_id),
    )
    return load_job(me, job_id)


@router.post("/reminders", response_model=Job)
def set_reminders(job_id: UUID, body: RemindInput, me: Me):
    lock_job(me, job_id)
    job = load_job(me, job_id)
    if job.invoice is None:
        raise HTTPException(409, "Make the invoice first.")
    if body.auto_remind:
        if "reminders" in locked(me):
            raise HTTPException(402, "Automatic reminders are part of the paid plan.")
        if not get_settings().can_email:
            raise HTTPException(409, "Reminder emails are not available yet.")
        if not ONE_EMAIL.fullmatch(body.customer_email):
            raise HTTPException(422, "Add your customer's email address first.")
    me.conn.execute(
        "update work.jobs set customer_email = %s where id = %s",
        (body.customer_email, job_id),
    )
    if body.customer_email:
        me.conn.execute(
            """
            update work.customers set email = %s, updated_at = now()
            where id = (select customer_id from work.jobs where id = %s)
            """,
            (body.customer_email, job_id),
        )
    me.conn.execute(
        "update work.invoices set auto_remind = %s where job_id = %s",
        (body.auto_remind, job_id),
    )
    return load_job(me, job_id)
