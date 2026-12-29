-- What a finished job really took. The guesses on the job stay for comparing.
create table work.job_results (
    job_id uuid primary key references work.jobs(id) on delete cascade,
    done_on date not null,
    minutes integer not null check (minutes >= 0),
    extra_cents bigint not null default 0 check (extra_cents >= 0),
    created_at timestamptz not null default now()
);

create table work.job_real_costs (
    id uuid primary key default gen_random_uuid(),
    job_id uuid not null references work.job_results(job_id) on delete cascade,
    position smallint not null,
    label varchar(80) not null,
    cents bigint not null check (cents >= 0)
);
create index job_real_costs_by_job on work.job_real_costs (job_id, position);

-- One row for each batch of sales. Amounts are for the whole batch.
create table work.sales (
    id uuid primary key default gen_random_uuid(),
    product_id uuid not null references work.products(id) on delete cascade,
    sold_on date not null,
    quantity integer not null check (quantity > 0),
    income_cents bigint not null check (income_cents >= 0),
    fee_cents bigint not null check (fee_cents >= 0),
    minutes integer not null check (minutes >= 0),
    created_at timestamptz not null default now()
);
create index sales_by_product on work.sales (product_id, sold_on desc, created_at desc);

create table work.sale_costs (
    id uuid primary key default gen_random_uuid(),
    sale_id uuid not null references work.sales(id) on delete cascade,
    position smallint not null,
    label varchar(80) not null,
    cents bigint not null check (cents >= 0)
);
create index sale_costs_by_sale on work.sale_costs (sale_id, position);
