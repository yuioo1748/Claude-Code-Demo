-- 凌策 AI Agent 監管中心 · Supabase schema
-- 到 https://supabase.com 建立專案後，把整段貼到 SQL editor 執行一次即可。
-- 四張表 + 必要 index。全部使用 text primary key（系統自帶的 uid 字串）。

-- ======================================================
-- tasks
-- ======================================================
create table if not exists public.tasks (
  id text primary key,
  client_id text not null check (client_id in ('addwii', 'microjet')),
  scenario_id text not null,
  title text not null,
  status text not null check (
    status in ('pending', 'running', 'awaiting_approval', 'completed', 'failed')
  ),
  assigned_agents jsonb not null default '[]'::jsonb,
  requires_approval boolean not null default false,
  approval_reason text,
  workflow jsonb not null default '[]'::jsonb,
  token_usage int not null default 0,
  started_at timestamptz,
  completed_at timestamptz,
  result jsonb,
  updated_at timestamptz not null default now()
);
create index if not exists tasks_client_id_idx on public.tasks(client_id);
create index if not exists tasks_status_idx on public.tasks(status);
create index if not exists tasks_updated_at_idx on public.tasks(updated_at desc);

-- ======================================================
-- approvals
-- ======================================================
create table if not exists public.approvals (
  id text primary key,
  task_id text not null,
  agent_id text not null,
  action text not null,
  reason text,
  risk text not null check (risk in ('low', 'medium', 'high', 'critical')),
  client_id text not null,
  scenario_id text not null,
  created_at timestamptz not null default now()
);
create index if not exists approvals_task_id_idx on public.approvals(task_id);
create index if not exists approvals_risk_idx on public.approvals(risk);
create index if not exists approvals_created_at_idx on public.approvals(created_at desc);

-- ======================================================
-- audit_logs
-- ======================================================
create table if not exists public.audit_logs (
  id text primary key,
  ts timestamptz not null default now(),
  actor text not null,
  action text not null,
  target text not null,
  pii_detected boolean not null default false,
  system text not null check (system in ('online', 'offline')),
  approved boolean
);
create index if not exists audit_logs_ts_idx on public.audit_logs(ts desc);
create index if not exists audit_logs_actor_idx on public.audit_logs(actor);
create index if not exists audit_logs_pii_detected_idx on public.audit_logs(pii_detected);

-- ======================================================
-- Row Level Security：demo 期間開放 anon（由 service role 也能寫入）
-- 生產環境請收緊成 authenticated 或 service_role only。
-- ======================================================
alter table public.tasks enable row level security;
alter table public.approvals enable row level security;
alter table public.audit_logs enable row level security;

drop policy if exists "lingce demo: allow all on tasks" on public.tasks;
drop policy if exists "lingce demo: allow all on approvals" on public.approvals;
drop policy if exists "lingce demo: allow all on audit_logs" on public.audit_logs;

create policy "lingce demo: allow all on tasks"
  on public.tasks for all to anon, authenticated using (true) with check (true);
create policy "lingce demo: allow all on approvals"
  on public.approvals for all to anon, authenticated using (true) with check (true);
create policy "lingce demo: allow all on audit_logs"
  on public.audit_logs for all to anon, authenticated using (true) with check (true);
