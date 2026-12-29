-- How much of what they make the person wants to keep for tax.
alter table work.profiles
    add column tax_percent smallint not null default 25
        check (tax_percent between 5 and 60);

-- Money the person says they put aside. It stays in their own bank account.
create table work.tax_savings (
    id uuid primary key default gen_random_uuid(),
    workspace_id uuid not null references public.business_workspaces(id) on delete cascade,
    -- The tax year it is for. January's savings can be for the year before.
    year smallint not null,
    cents bigint not null check (cents > 0),
    saved_on date not null,
    created_at timestamptz not null default now()
);
create index tax_savings_by_workspace on work.tax_savings (workspace_id, year, saved_on);
