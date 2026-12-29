"""Quotes and invoices: what the customer receives for a job."""

from datetime import date, timedelta
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Response
from psycopg.types.json import Jsonb

from .db import Account, account
from .jobs import link_customer, load_job, lock_job
from .models import InvoiceInput, Job, QuoteInput
from .pdf import Paper, long_date, money, render

router = APIRouter(prefix="/api/work/jobs/{job_id}")

DAYS_TO_PAY = 7


def next_number(me: Account, column: str, is_sample: bool) -> int:
    """The next quote or invoice number. Samples do not use one up."""
    if is_sample:
        return 0
    row = me.one(
        f"update work.profiles set {column} = {column} + 1 where workspace_id = %s returning {column} - 1 as number",
        me.workspace,
    )
    if row is None:
        raise HTTPException(409, "Finish setting up your business first.")
    return row["number"]


def business(me: Account) -> dict:
    """What a customer sees about the person, at this moment."""
    row = me.one(
        "select trade, email, phone from work.profiles where workspace_id = %s",
        me.workspace,
    )
    if row is None:
        raise HTTPException(409, "Finish setting up your business first.")
    return {**row, "name": me.business_name}


def answer(name: str, content: bytes) -> Response:
    return Response(
        content,
        media_type="application/pdf",
        headers={"Content-Disposition": f'inline; filename="{name}.pdf"'},
    )


@router.post("/quote", response_model=Job)
def save_quote(job_id: UUID, body: QuoteInput, me: Account = Depends(account)):
    job = lock_job(me, job_id)
    if body.deposit_cents > job["price_cents"]:
        raise HTTPException(422, "The deposit is more than the price.")
    if me.one("select 1 as found from work.invoices where job_id = %s", job_id):
        raise HTTPException(409, "This job already has an invoice.")
    me.conn.execute(
        """
        update work.jobs set customer_name = %s, customer_email = %s,
            customer_phone = %s, work_date = %s, includes = %s, updated_at = now()
        where id = %s
        """,
        (
            body.customer_name,
            body.customer_email,
            body.customer_phone,
            body.work_date,
            body.includes,
            job_id,
        ),
    )
    link_customer(
        me, job, body.customer_name, (body.customer_email, body.customer_phone)
    )
    changed = me.one(
        "update work.quotes set deposit_cents = %s, valid_until = %s where job_id = %s returning job_id",
        body.deposit_cents,
        body.valid_until,
        job_id,
    )
    if changed is None:
        me.conn.execute(
            "insert into work.quotes(job_id, number, deposit_cents, valid_until) values (%s, %s, %s, %s)",
            (
                job_id,
                next_number(me, "next_quote", job["is_sample"]),
                body.deposit_cents,
                body.valid_until,
            ),
        )
    return load_job(me, job_id)


@router.post("/quote/sent", response_model=Job)
def quote_sent(job_id: UUID, me: Account = Depends(account)):
    job = lock_job(me, job_id)
    if not me.one(
        "update work.quotes set sent_at = now() where job_id = %s returning job_id",
        job_id,
    ):
        raise HTTPException(409, "Make the quote first.")
    if job["stage"] in ("priced", "lost"):
        me.conn.execute(
            "update work.jobs set stage = 'quoted', updated_at = now() where id = %s",
            (job_id,),
        )
    return load_job(me, job_id)


@router.get("/quote/pdf")
def quote_pdf(job_id: UUID, me: Account = Depends(account)):
    job = load_job(me, job_id)
    if job.quote is None:
        raise HTTPException(404, "Make the quote first.")
    who = business(me)
    facts = [("Valid until", long_date(job.quote.valid_until))]
    if job.work_date:
        facts.insert(0, ("Date of the work", long_date(job.work_date)))
    deposit = job.quote.deposit_cents
    return answer(
        f"Quote-{job.quote.number}",
        render(
            Paper(
                kind="Quote",
                number=job.quote.number,
                trade=who["trade"],
                business=who["name"],
                contact=[x for x in (who["phone"], who["email"]) if x],
                customer=[
                    x
                    for x in (job.customer_name, job.customer_email, job.customer_phone)
                    if x
                ],
                title=job.title,
                includes=job.includes,
                facts=facts,
                lines=[],
                total=("Total", money(job.price_cents)),
                after_total=[("Deposit to book", money(deposit))] if deposit else [],
                note="To go ahead, just reply and say yes. Thank you!",
                sample=job.is_sample,
            )
        ),
    )


@router.post("/invoice", response_model=Job)
def save_invoice(job_id: UUID, body: InvoiceInput, me: Account = Depends(account)):
    """Turn the job into an invoice, or change when an existing one is due."""
    lock_job(me, job_id)
    job = load_job(me, job_id)
    today = me.today()
    if job.invoice:
        due = body.due_on or job.invoice.due_on
        if due < job.invoice.issued_on:
            raise HTTPException(422, "Pick a due date after the invoice date.")
        me.conn.execute(
            "update work.invoices set due_on = %s where job_id = %s", (due, job_id)
        )
        return load_job(me, job_id)
    due = body.due_on or today + timedelta(days=DAYS_TO_PAY)
    if due < today:
        raise HTTPException(422, "Pick a due date that is not in the past.")
    details = {
        "business": business(me),
        "customer": [
            x for x in (job.customer_name, job.customer_email, job.customer_phone) if x
        ],
        "title": job.title,
        "includes": job.includes,
        "workDate": job.work_date.isoformat() if job.work_date else None,
    }
    me.conn.execute(
        """
        insert into work.invoices(job_id, number, issued_on, due_on, total_cents, details)
        values (%s, %s, %s, %s, %s, %s)
        """,
        (
            job_id,
            next_number(me, "next_invoice", job.is_sample),
            today,
            due,
            job.price_cents,
            Jsonb(details),
        ),
    )
    if job.stage != "done":
        me.conn.execute(
            "update work.jobs set stage = 'working', updated_at = now() where id = %s",
            (job_id,),
        )
    return load_job(me, job_id)


@router.post("/invoice/sent", response_model=Job)
def invoice_sent(job_id: UUID, me: Account = Depends(account)):
    lock_job(me, job_id)
    if not me.one(
        "update work.invoices set sent_at = now() where job_id = %s returning job_id",
        job_id,
    ):
        raise HTTPException(409, "Make the invoice first.")
    return load_job(me, job_id)


@router.delete("/invoice", response_model=Job)
def cancel_invoice(job_id: UUID, me: Account = Depends(account)):
    lock_job(me, job_id)
    me.conn.execute("delete from work.invoices where job_id = %s", (job_id,))
    return load_job(me, job_id)


@router.get("/invoice/pdf")
def invoice_pdf(job_id: UUID, me: Account = Depends(account)):
    job = load_job(me, job_id)
    if job.invoice is None:
        raise HTTPException(404, "Make the invoice first.")
    return answer(f"Invoice-{job.invoice.number}", draw_invoice(me, job))


def draw_invoice(me: Account, job: Job) -> bytes:
    details = me.one("select details from work.invoices where job_id = %s", job.id)[
        "details"
    ]
    who = details["business"]
    facts = [
        ("Invoice date", long_date(job.invoice.issued_on)),
        ("Please pay by", long_date(job.invoice.due_on)),
    ]
    if details["workDate"]:
        day = date.fromisoformat(details["workDate"])
        facts.insert(0, ("Date of the work", long_date(day)))
    total = job.invoice.total_cents
    paid = job.paid_cents
    return render(
        Paper(
            kind="Invoice",
            number=job.invoice.number,
            trade=who["trade"],
            business=who["name"],
            contact=[x for x in (who["phone"], who["email"]) if x],
            customer=details["customer"],
            title=details["title"],
            includes=details["includes"],
            facts=facts,
            lines=[("Total", money(total)), ("Paid so far", money(paid))]
            if paid
            else [],
            total=("Amount due", money(max(0, total - paid))),
            after_total=[],
            note="Thank you for your business!",
            sample=job.is_sample,
        )
    )
