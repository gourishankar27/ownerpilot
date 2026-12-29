"""Jobs: what someone was asked to do, what it should cost, and the price."""

from datetime import date
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException

from .db import Account, account
from .models import Done, Job, JobInput, Owed, StageInput
from .profit import work_out

router = APIRouter(prefix="/api/work/jobs")

JOBS = """
    select j.*, coalesce(
        (select jsonb_agg(jsonb_build_object('label', c.label, 'cents', c.guess_cents)
                          order by c.position)
         from work.job_costs c where c.job_id = j.id), '[]'::jsonb) as costs,
        coalesce(
        (select jsonb_agg(to_jsonb(p) order by p.paid_on, p.created_at)
         from work.payments p where p.job_id = j.id), '[]'::jsonb) as payments,
        coalesce(
        (select jsonb_agg(to_jsonb(t) order by t.position)
         from work.job_tasks t where t.job_id = j.id), '[]'::jsonb) as tasks,
        coalesce(
        (select jsonb_agg(to_jsonb(p) order by p.created_at, p.id)
         from work.photos p where p.job_id = j.id), '[]'::jsonb) as photos,
        to_jsonb(q) as quote,
        to_jsonb(i) - 'details' || jsonb_build_object('last_reminder_at',
            (select max(r.sent_at) from work.reminders r where r.job_id = i.job_id))
            as invoice,
        to_jsonb(d) || jsonb_build_object('costs', coalesce(
            (select jsonb_agg(jsonb_build_object('label', c.label, 'cents', c.cents)
                              order by c.position)
             from work.job_real_costs c where c.job_id = d.job_id), '[]'::jsonb))
            as result
    from work.jobs j
    left join work.quotes q on q.job_id = j.id
    left join work.invoices i on i.job_id = j.id
    left join work.job_results d on d.job_id = j.id
    where j.workspace_id = %s
"""


def what_is_owed(row: dict, paid: int, today: date) -> Owed | None:
    """The unpaid part of the invoice or finished job, or the agreed deposit."""
    invoice, quote = row["invoice"], row["quote"]
    if invoice:
        left = invoice["total_cents"] - paid
        due = date.fromisoformat(invoice["due_on"])
        if left > 0:
            late = max(0, (today - due).days)
            return Owed(kind="invoice", cents=left, due_on=due, days_late=late)
    elif row["stage"] == "done":
        left = row["price_cents"] - paid
        if left > 0:
            return Owed(kind="job", cents=left, due_on=None, days_late=0)
    elif quote and row["stage"] == "working":
        left = quote["deposit_cents"] - paid
        if left > 0:
            return Owed(kind="deposit", cents=left, due_on=None, days_late=0)
    return None


def to_job(row: dict, today: date) -> Job:
    paid = sum(payment["cents"] for payment in row["payments"])
    owed = what_is_owed(row, paid, today)
    for key, letters in (("quote", "Q"), ("invoice", "INV")):
        if row[key]:
            number = "SAMPLE" if row["is_sample"] else row[key]["number"]
            row[key]["number"] = f"{letters}-{number}"
    if result := row["result"]:
        charged = (
            row["invoice"]["total_cents"] if row["invoice"] else row["price_cents"]
        )
        result["profit"] = work_out(
            income=charged + result["extra_cents"],
            costs=sum(cost["cents"] for cost in result["costs"]),
            minutes=result["minutes"],
        )
    return Job(**row, paid_cents=paid, owed=owed)


def load_job(me: Account, job_id: UUID) -> Job:
    row = me.one(JOBS + " and j.id = %s", me.workspace, job_id)
    if row is None:
        raise HTTPException(404, "That job was not found.")
    return to_job(row, me.today())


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


def paid_so_far(me: Account, job_id: UUID) -> int:
    row = me.one(
        "select coalesce(sum(cents), 0)::bigint as cents from work.payments where job_id = %s",
        job_id,
    )
    return row["cents"]


def link_customer(
    me: Account, job: dict, name: str, contact: tuple[str, str] | None = None
) -> None:
    """Connect the job to the customer with this name, adding a new customer if needed.

    `job` is the row before the change. `contact` is an email and phone typed on the
    job, which are kept on the customer too. Details of the customer the job had
    before never stay behind for the new one.
    """
    if name == job["customer_name"] and not job["customer_id"]:
        # Nobody was named, or the person deleted this customer.
        return
    if not name or job["is_sample"]:
        if job["customer_id"]:
            me.conn.execute(
                """
                update work.jobs set customer_id = null, customer_email = '',
                    customer_phone = '' where id = %s
                """,
                (job["id"],),
            )
        return
    email, phone = contact or ("", "")
    customer = me.one(
        """
        insert into work.customers as c (workspace_id, name, email, phone)
        values (%s, %s, %s, %s)
        on conflict (workspace_id, lower(name)) do update set
            email = coalesce(nullif(excluded.email, ''), c.email),
            phone = coalesce(nullif(excluded.phone, ''), c.phone), updated_at = now()
        returning id, name, email, phone
        """,
        me.workspace,
        name,
        email,
        phone,
    )
    if job["customer_id"] != customer["id"]:
        email, phone = customer["email"], customer["phone"]
    elif contact is None:
        email, phone = job["customer_email"], job["customer_phone"]
    me.conn.execute(
        """
        update work.jobs set customer_id = %s, customer_name = %s,
            customer_email = %s, customer_phone = %s
        where id = %s
        """,
        (customer["id"], customer["name"], email, phone, job["id"]),
    )


def save_costs(me: Account, job_id: UUID, body: JobInput) -> None:
    me.conn.execute("delete from work.job_costs where job_id = %s", (job_id,))
    for position, cost in enumerate(body.costs):
        me.conn.execute(
            "insert into work.job_costs(job_id, position, label, guess_cents) values (%s, %s, %s, %s)",
            (job_id, position, cost.label, cost.cents),
        )


@router.get("", response_model=list[Job])
def list_jobs(me: Account = Depends(account)):
    today = me.today()
    return [
        to_job(row, today)
        for row in me.all(JOBS + " order by j.created_at desc", me.workspace)
    ]


@router.post("", response_model=Job)
def create_job(body: JobInput, me: Account = Depends(account)):
    row = me.one(
        """
        insert into work.jobs
            (workspace_id, title, customer_name, minutes, hourly_cents, price_cents,
             is_sample, includes)
        values (%s, %s, %s, %s, %s, %s, %s, %s) returning id, customer_id, is_sample
        """,
        me.workspace,
        body.title,
        body.customer_name,
        body.minutes,
        body.hourly_cents,
        body.price_cents,
        body.is_sample,
        body.includes,
    )
    save_costs(me, row["id"], body)
    for position, label in enumerate(body.checklist):
        me.conn.execute(
            "insert into work.job_tasks(job_id, position, label) values (%s, %s, %s)",
            (row["id"], position, label),
        )
    link_customer(me, {**row, "customer_name": ""}, body.customer_name)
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
    if body.price_cents < paid_so_far(me, job_id):
        raise HTTPException(409, "They already paid more than this price.")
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
    link_customer(me, job, body.customer_name)
    return load_job(me, job_id)


@router.post("/{job_id}/stage", response_model=Job)
def move_job(job_id: UUID, body: StageInput, me: Account = Depends(account)):
    job = lock_job(me, job_id)
    if job["stage"] == "done":
        raise HTTPException(409, "This job is finished. Open it again first.")
    if body.stage != "working" and me.one(
        "select 1 as found from work.invoices where job_id = %s", job_id
    ):
        raise HTTPException(409, "This job already has an invoice.")
    if body.stage != "working" and paid_so_far(me, job_id):
        raise HTTPException(409, "This job already has a payment. Remove it first.")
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
