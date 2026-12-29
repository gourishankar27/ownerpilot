-- Business drives, with what the IRS asks people to write down: day, miles, place and why.
create table work.trips (
    id uuid primary key default gen_random_uuid(),
    workspace_id uuid not null references public.business_workspaces(id) on delete cascade,
    -- The drive still counts for taxes after its job is deleted.
    job_id uuid references work.jobs(id) on delete set null,
    driven_on date not null,
    -- Tenths of a mile, there and back.
    tenths integer not null check (tenths > 0),
    label varchar(200) not null default '',
    created_at timestamptz not null default now()
);
create index trips_by_workspace on work.trips (workspace_id, driven_on desc);
create index trips_by_job on work.trips (job_id);
