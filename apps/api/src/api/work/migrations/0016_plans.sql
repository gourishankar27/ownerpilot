-- Who pays for OwnerPilot. Card details stay with Stripe: only its ids are kept here.
create table work.plans (
    workspace_id uuid primary key references public.business_workspaces(id) on delete cascade,
    customer varchar(80) not null unique,
    subscription varchar(80) unique,
    -- Stripe's own word, such as "active", "past_due" or "canceled".
    status varchar(24) not null default '',
    every varchar(8) not null default '',
    paid_until timestamptz,
    ends boolean not null default false,
    updated_at timestamptz not null default now()
);
