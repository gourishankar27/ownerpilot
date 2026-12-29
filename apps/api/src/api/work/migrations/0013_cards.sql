-- One page a person can share, with only what they typed for it. Nothing on it is read
-- from their jobs or their setup answers, except the kind of work, for its colors.
create table work.cards (
    workspace_id uuid primary key references public.business_workspaces(id) on delete cascade,
    slug varchar(48) not null unique,
    -- Nobody else can open the page until this is true.
    shared boolean not null default false,
    name varchar(160) not null check (name <> ''),
    headline varchar(120) not null default '',
    area varchar(120) not null default '',
    about varchar(600) not null default '',
    phone varchar(40) not null default '',
    email varchar(200) not null default '',
    services jsonb not null default '[]',
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);
