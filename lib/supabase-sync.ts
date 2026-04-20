/**
 * in-memory store ↔ Supabase 雙向同步。
 * - 啟動時 loadFromSupabase()：若 DB 已有資料則覆寫 seed。
 * - 寫操作後 syncXxxToSupabase()：fire-and-forget，不 block UI / engine。
 * - Supabase 未設定或掛掉時，所有函式變 no-op（console.warn）。
 */

import { getSupabaseClient, isSupabaseConfigured } from './supabase';
import type { ApprovalRequest, AuditLog, Task } from './types';

// ====================== Row → TS ======================

interface TaskRow {
  id: string;
  client_id: 'addwii' | 'microjet';
  scenario_id: string;
  title: string;
  status: Task['status'];
  assigned_agents: string[];
  requires_approval: boolean;
  approval_reason: string | null;
  workflow: Task['workflow'];
  token_usage: number;
  started_at: string | null;
  completed_at: string | null;
  result: unknown;
  updated_at?: string;
}

interface ApprovalRow {
  id: string;
  task_id: string;
  agent_id: string;
  action: string;
  reason: string | null;
  risk: ApprovalRequest['risk'];
  client_id: 'addwii' | 'microjet';
  scenario_id: string;
  created_at: string;
}

interface AuditRow {
  id: string;
  ts: string;
  actor: string;
  action: string;
  target: string;
  pii_detected: boolean;
  system: 'online' | 'offline';
  approved: boolean | null;
}

// ====================== 轉換 ======================

function taskToRow(t: Task): TaskRow {
  return {
    id: t.id,
    client_id: t.clientId,
    scenario_id: t.scenarioId,
    title: t.title,
    status: t.status,
    assigned_agents: t.assignedAgents,
    requires_approval: t.requiresApproval,
    approval_reason: t.approvalReason ?? null,
    workflow: t.workflow,
    token_usage: t.tokenUsage,
    started_at: t.startedAt ?? null,
    completed_at: t.completedAt ?? null,
    result: t.result ?? null,
  };
}

function rowToTask(r: TaskRow): Task {
  return {
    id: r.id,
    clientId: r.client_id,
    scenarioId: r.scenario_id,
    title: r.title,
    status: r.status,
    assignedAgents: Array.isArray(r.assigned_agents) ? r.assigned_agents : [],
    requiresApproval: r.requires_approval,
    approvalReason: r.approval_reason ?? undefined,
    workflow: Array.isArray(r.workflow) ? r.workflow : [],
    toolCalls: [],
    tokenUsage: r.token_usage ?? 0,
    startedAt: r.started_at ?? undefined,
    completedAt: r.completed_at ?? undefined,
    result: r.result ?? undefined,
  };
}

function approvalToRow(a: ApprovalRequest): ApprovalRow {
  return {
    id: a.id,
    task_id: a.taskId,
    agent_id: a.agentId,
    action: a.action,
    reason: a.reason,
    risk: a.risk,
    client_id: a.clientId,
    scenario_id: a.scenarioId,
    created_at: a.createdAt,
  };
}

function rowToApproval(r: ApprovalRow): ApprovalRequest {
  return {
    id: r.id,
    taskId: r.task_id,
    agentId: r.agent_id,
    action: r.action,
    reason: r.reason ?? '',
    risk: r.risk,
    clientId: r.client_id,
    scenarioId: r.scenario_id,
    createdAt: r.created_at,
  };
}

function auditToRow(l: AuditLog): AuditRow {
  return {
    id: l.id,
    ts: l.timestamp,
    actor: l.actor,
    action: l.action,
    target: l.target,
    pii_detected: l.piiDetected,
    system: l.system,
    approved: l.approved ?? null,
  };
}

function rowToAudit(r: AuditRow): AuditLog {
  return {
    id: r.id,
    timestamp: r.ts,
    actor: r.actor,
    action: r.action,
    target: r.target,
    piiDetected: r.pii_detected,
    system: r.system,
    approved: r.approved ?? undefined,
  };
}

// ====================== Load ======================

export async function loadFromSupabase(): Promise<{
  tasks: Task[];
  approvals: ApprovalRequest[];
  auditLogs: AuditLog[];
} | null> {
  const c = getSupabaseClient();
  if (!c) return null;
  try {
    const [tRes, aRes, lRes] = await Promise.all([
      c.from('tasks').select('*'),
      c.from('approvals').select('*'),
      c.from('audit_logs').select('*').order('ts', { ascending: true }).limit(500),
    ]);
    if (tRes.error) throw tRes.error;
    if (aRes.error) throw aRes.error;
    if (lRes.error) throw lRes.error;
    return {
      tasks: (tRes.data as TaskRow[] | null)?.map(rowToTask) ?? [],
      approvals:
        (aRes.data as ApprovalRow[] | null)?.map(rowToApproval) ?? [],
      auditLogs: (lRes.data as AuditRow[] | null)?.map(rowToAudit) ?? [],
    };
  } catch (err) {
    console.error('[supabase] loadFromSupabase failed:', err);
    return null;
  }
}

// ====================== Upsert / Delete ======================

export function syncTaskUpsert(task: Task): void {
  const c = getSupabaseClient();
  if (!c) return;
  void (async () => {
    try {
      const row = taskToRow(task);
      const { error } = await c.from('tasks').upsert(row);
      if (error) console.error('[supabase] task upsert error:', error.message);
    } catch (err) {
      console.error('[supabase] task upsert threw:', err);
    }
  })();
}

export function syncApprovalUpsert(req: ApprovalRequest): void {
  const c = getSupabaseClient();
  if (!c) return;
  void (async () => {
    try {
      const { error } = await c.from('approvals').upsert(approvalToRow(req));
      if (error)
        console.error('[supabase] approval upsert error:', error.message);
    } catch (err) {
      console.error('[supabase] approval upsert threw:', err);
    }
  })();
}

export function syncApprovalDelete(id: string): void {
  const c = getSupabaseClient();
  if (!c) return;
  void (async () => {
    try {
      const { error } = await c.from('approvals').delete().eq('id', id);
      if (error)
        console.error('[supabase] approval delete error:', error.message);
    } catch (err) {
      console.error('[supabase] approval delete threw:', err);
    }
  })();
}

export function syncAuditAppend(log: AuditLog): void {
  const c = getSupabaseClient();
  if (!c) return;
  void (async () => {
    try {
      const { error } = await c.from('audit_logs').insert(auditToRow(log));
      if (error)
        console.error('[supabase] audit insert error:', error.message);
    } catch (err) {
      console.error('[supabase] audit insert threw:', err);
    }
  })();
}

export { isSupabaseConfigured };
