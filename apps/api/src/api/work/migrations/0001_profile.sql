create table work.profiles (
    workspace_id uuid primary key references public.business_workspaces(id) on delete cascade,
    trade varchar(16) not null,
    trade_label varchar(60) not null default '',
    sells varchar(8) not null check (sells in ('jobs', 'products')),
    hourly_cents integer not null check (hourly_cents between 100 and 100000),
    email varchar(200) not null default '',
    phone varchar(40) not null default '',
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);
