-- Photos live in the database, so they are private, backed up and deleted with their job
-- and account, without another service. Files have their own table to keep lists fast.
create table work.photos (
    id uuid primary key default gen_random_uuid(),
    job_id uuid not null references work.jobs(id) on delete cascade,
    kind varchar(8) not null check (kind in ('receipt', 'before', 'after')),
    -- What a receipt was for, and how much.
    label varchar(80) not null default '',
    cents bigint not null default 0 check (cents >= 0),
    width integer not null,
    height integer not null,
    created_at timestamptz not null default now()
);
create index photos_by_job on work.photos (job_id, created_at);

create table work.photo_files (
    photo_id uuid primary key references work.photos(id) on delete cascade,
    image bytea not null,
    small bytea not null
);
