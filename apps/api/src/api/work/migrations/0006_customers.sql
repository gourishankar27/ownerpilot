-- One row for each customer. Jobs keep their own copy of the name and contact details,
-- so they still make sense after a customer is deleted.
create table work.customers (
    id uuid primary key default gen_random_uuid(),
    workspace_id uuid not null references public.business_workspaces(id) on delete cascade,
    name varchar(160) not null check (name <> ''),
    email varchar(200) not null default '',
    phone varchar(40) not null default '',
    notes varchar(4000) not null default '',
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);
create unique index customers_by_name on work.customers (workspace_id, lower(name));

alter table work.jobs
    add column customer_id uuid references work.customers(id) on delete set null;
create index jobs_by_customer on work.jobs (customer_id);

-- Everyone already named on a job, with their newest details. Samples are not real people.
insert into work.customers(workspace_id, name, email, phone)
select distinct on (workspace_id, lower(customer_name))
    workspace_id, customer_name, customer_email, customer_phone
from work.jobs
where customer_name <> '' and not is_sample
order by workspace_id, lower(customer_name), customer_email = '', created_at desc;

update work.jobs j set customer_id = c.id
from work.customers c
where c.workspace_id = j.workspace_id and lower(c.name) = lower(j.customer_name)
  and not j.is_sample;
