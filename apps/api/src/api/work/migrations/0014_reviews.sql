-- One review for each finished job. The customer writes it through a private link.
create table work.reviews (
    job_id uuid primary key references work.jobs(id) on delete cascade,
    token varchar(40) not null unique,
    -- Empty until the customer writes it.
    stars smallint check (stars between 1 and 5),
    words varchar(1000) not null default '',
    -- The name the customer wants to be shown with.
    name varchar(80) not null default '',
    written_at timestamptz,
    -- Whether the owner shows it on their page. Null until they decide, also after the
    -- customer changed it, so new words are never published by themselves.
    shown boolean,
    created_at timestamptz not null default now(),
    check ((stars is null) = (written_at is null)),
    check (shown is null or stars is not null)
);
