-- Money received for a job: a deposit before the invoice, or payments after it.
create table work.payments (
    id uuid primary key default gen_random_uuid(),
    job_id uuid not null references work.jobs(id) on delete cascade,
    cents bigint not null check (cents > 0),
    paid_on date not null,
    created_at timestamptz not null default now()
);
create index payments_by_job on work.payments (job_id, paid_on, created_at);

alter table work.invoices
    add column auto_remind boolean not null default false;
create index invoices_to_remind on work.invoices (due_on) where auto_remind;

-- One row per reminder email, so that none is sent twice. A new due date starts over.
create table work.reminders (
    job_id uuid not null references work.invoices(job_id) on delete cascade,
    due_on date not null,
    days_late smallint not null,
    sent_at timestamptz not null default now(),
    primary key (job_id, due_on, days_late)
);
