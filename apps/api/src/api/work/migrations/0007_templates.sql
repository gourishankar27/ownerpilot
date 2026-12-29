-- Ready-made jobs: the costs, time, price and promises to start a new job from.
create table work.templates (
    id uuid primary key default gen_random_uuid(),
    workspace_id uuid not null references public.business_workspaces(id) on delete cascade,
    title varchar(160) not null,
    costs jsonb not null default '[]',
    minutes integer not null check (minutes >= 0),
    price_cents bigint not null check (price_cents >= 0),
    includes text[] not null default '{}',
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);
create index templates_by_workspace on work.templates (workspace_id, lower(title));
