-- An answer of the AI helper that someone said is wrong or harmful. Only what they sent.
create table work.ai_reports (
    id uuid primary key default gen_random_uuid(),
    workspace_id uuid not null references public.business_workspaces(id) on delete cascade,
    reason varchar(8) not null check (reason in ('wrong', 'harmful', 'other')),
    question varchar(300) not null,
    answer varchar(1000) not null,
    note varchar(500) not null default '',
    created_at timestamptz not null default now()
);
create index ai_reports_by_workspace on work.ai_reports (workspace_id, created_at);
