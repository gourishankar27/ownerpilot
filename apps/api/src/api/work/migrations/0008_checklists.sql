create table work.job_tasks (
    id uuid primary key default gen_random_uuid(),
    job_id uuid not null references work.jobs(id) on delete cascade,
    position smallint not null,
    label varchar(200) not null,
    done boolean not null default false
);
create index job_tasks_by_job on work.job_tasks (job_id, position);

alter table work.templates add column checklist text[] not null default '{}';
