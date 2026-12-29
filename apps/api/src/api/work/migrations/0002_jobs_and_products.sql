create table work.jobs (
    id uuid primary key default gen_random_uuid(),
    workspace_id uuid not null references public.business_workspaces(id) on delete cascade,
    title varchar(160) not null,
    customer_name varchar(160) not null default '',
    minutes integer not null check (minutes >= 0),
    hourly_cents integer not null check (hourly_cents >= 0),
    price_cents bigint not null check (price_cents >= 0),
    stage varchar(16) not null default 'priced'
        check (stage in ('priced', 'quoted', 'working', 'done')),
    is_sample boolean not null default false,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);
create index jobs_by_workspace on work.jobs (workspace_id, created_at desc);

create table work.job_costs (
    id uuid primary key default gen_random_uuid(),
    job_id uuid not null references work.jobs(id) on delete cascade,
    position smallint not null,
    label varchar(80) not null,
    guess_cents bigint not null check (guess_cents >= 0)
);
create index job_costs_by_job on work.job_costs (job_id, position);

create table work.products (
    id uuid primary key default gen_random_uuid(),
    workspace_id uuid not null references public.business_workspaces(id) on delete cascade,
    name varchar(160) not null,
    minutes integer not null check (minutes >= 0),
    hourly_cents integer not null check (hourly_cents >= 0),
    marketplace varchar(16) not null,
    fee_bps integer not null check (fee_bps between 0 and 9000),
    fee_fixed_cents integer not null check (fee_fixed_cents >= 0),
    price_cents bigint not null check (price_cents >= 0),
    is_sample boolean not null default false,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);
create index products_by_workspace on work.products (workspace_id, created_at desc);

create table work.product_costs (
    id uuid primary key default gen_random_uuid(),
    product_id uuid not null references work.products(id) on delete cascade,
    position smallint not null,
    label varchar(80) not null,
    cents bigint not null check (cents >= 0)
);
create index product_costs_by_product on work.product_costs (product_id, position);
