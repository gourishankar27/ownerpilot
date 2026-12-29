alter table work.profiles
    add column time_zone varchar(64) not null default 'America/New_York',
    add column next_quote integer not null default 1001,
    add column next_invoice integer not null default 1001;

alter table work.jobs
    add column customer_email varchar(200) not null default '',
    add column customer_phone varchar(40) not null default '',
    add column work_date date,
    add column includes text[] not null default '{}';

alter table work.jobs drop constraint jobs_stage_check;
alter table work.jobs add constraint jobs_stage_check
    check (stage in ('priced', 'quoted', 'working', 'done', 'lost'));

create table work.quotes (
    job_id uuid primary key references work.jobs(id) on delete cascade,
    number integer not null,
    deposit_cents bigint not null default 0 check (deposit_cents >= 0),
    valid_until date not null,
    sent_at timestamptz,
    created_at timestamptz not null default now()
);

-- An invoice keeps what it said when it was made, whatever changes on the job later.
create table work.invoices (
    job_id uuid primary key references work.jobs(id) on delete cascade,
    number integer not null,
    issued_on date not null,
    due_on date not null,
    total_cents bigint not null check (total_cents >= 0),
    details jsonb not null,
    sent_at timestamptz,
    created_at timestamptz not null default now(),
    check (due_on >= issued_on)
);
