-- One row each time the AI is used, to keep to the limits. What was asked is not kept.
create table work.ai_uses (
    id uuid primary key default gen_random_uuid(),
    -- Kept as a plain count after an account is deleted, so the shared limit still holds.
    workspace_id uuid references public.business_workspaces(id) on delete set null,
    kind varchar(8) not null check (kind in ('ask', 'speak')),
    -- The first day of the month where the person is.
    month date not null,
    -- False when no useful answer came back. The person gets that question back.
    counted boolean not null default true,
    input_tokens integer not null default 0,
    output_tokens integer not null default 0,
    created_at timestamptz not null default now()
);
create index ai_uses_by_workspace on work.ai_uses (workspace_id, month);
create index ai_uses_by_time on work.ai_uses (created_at);
