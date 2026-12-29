"""Customers: who the work is for, how to reach them and what to remember."""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException

from .db import Account, account
from .jobs import JOBS, to_job
from .models import Customer, CustomerInput, Done, Job
from .payments import ONE_EMAIL

router = APIRouter(prefix="/api/work/customers")


def to_customer(row: dict, jobs: list[Job]) -> Customer:
    return Customer(
        **row,
        jobs=len(jobs),
        paid_cents=sum(job.paid_cents for job in jobs),
        owed_cents=sum(job.owed.cents for job in jobs if job.owed),
    )


def load_customer(me: Account, customer_id: UUID) -> Customer:
    row = me.one(
        "select * from work.customers where workspace_id = %s and id = %s",
        me.workspace,
        customer_id,
    )
    if row is None:
        raise HTTPException(404, "That customer was not found.")
    today = me.today()
    jobs = me.all(JOBS + " and j.customer_id = %s", me.workspace, customer_id)
    return to_customer(row, [to_job(job, today) for job in jobs])


def check(me: Account, body: CustomerInput, customer_id: UUID | None = None) -> None:
    if body.email and not ONE_EMAIL.fullmatch(body.email):
        raise HTTPException(422, "That email address does not look right.")
    if me.one(
        """
        select 1 as found from work.customers
        where workspace_id = %s and lower(name) = lower(%s) and id is distinct from %s
        """,
        me.workspace,
        body.name,
        customer_id,
    ):
        raise HTTPException(
            409, f"You already have a customer named {body.name}. Add a last name."
        )


@router.get("", response_model=list[Customer])
def list_customers(me: Account = Depends(account)):
    today = me.today()
    jobs: dict[UUID, list[Job]] = {}
    for row in me.all(JOBS + " and j.customer_id is not null", me.workspace):
        jobs.setdefault(row["customer_id"], []).append(to_job(row, today))
    return [
        to_customer(row, jobs.get(row["id"], []))
        for row in me.all(
            "select * from work.customers where workspace_id = %s order by lower(name)",
            me.workspace,
        )
    ]


@router.post("", response_model=Customer)
def create_customer(body: CustomerInput, me: Account = Depends(account)):
    check(me, body)
    row = me.one(
        """
        insert into work.customers(workspace_id, name, email, phone, notes)
        values (%s, %s, %s, %s, %s) returning id
        """,
        me.workspace,
        body.name,
        body.email,
        body.phone,
        body.notes,
    )
    return load_customer(me, row["id"])


@router.get("/{customer_id}", response_model=Customer)
def read_customer(customer_id: UUID, me: Account = Depends(account)):
    return load_customer(me, customer_id)


@router.post("/{customer_id}", response_model=Customer)
def update_customer(
    customer_id: UUID, body: CustomerInput, me: Account = Depends(account)
):
    """Save the details, also on this customer's jobs. Invoices keep what they said."""
    load_customer(me, customer_id)
    check(me, body, customer_id)
    me.conn.execute(
        """
        update work.customers set name = %s, email = %s, phone = %s, notes = %s,
            updated_at = now()
        where id = %s
        """,
        (body.name, body.email, body.phone, body.notes, customer_id),
    )
    me.conn.execute(
        """
        update work.jobs set customer_name = %s, customer_email = %s, customer_phone = %s
        where customer_id = %s
        """,
        (body.name, body.email, body.phone, customer_id),
    )
    if not body.email:
        me.conn.execute(
            """
            update work.invoices set auto_remind = false
            where job_id in (select id from work.jobs where customer_id = %s)
            """,
            (customer_id,),
        )
    return load_customer(me, customer_id)


@router.delete("/{customer_id}", response_model=Done)
def delete_customer(customer_id: UUID, me: Account = Depends(account)):
    """Jobs stay, with the name they had."""
    load_customer(me, customer_id)
    me.conn.execute("delete from work.customers where id = %s", (customer_id,))
    return Done()
