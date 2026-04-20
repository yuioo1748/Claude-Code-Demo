/**
 * Runtime state store。
 * - 預設 in-memory（module-scope，跨 HMR 持久）。
 * - 若設定 Supabase env，啟動時從 DB 載入覆寫 seed；寫入時 fire-and-forget
 *   push 到 DB，下次 dev server 重啟也能復原狀態。
 * - 讀取永遠同步；Supabase 掛掉不影響 UI。
 */

import type {
  ApprovalRequest,
  AuditLog,
  Task,
  ToolCall,
  WorkflowNode,
} from './types';
import {
  MOCK_APPROVALS,
  MOCK_AUDIT_LOGS,
  MOCK_TASKS,
  MOCK_TOOL_CALLS,
} from './mock-data';
import {
  isSupabaseConfigured,
  loadFromSupabase,
  syncApprovalDelete,
  syncApprovalUpsert,
  syncAuditAppend,
  syncTaskUpsert,
} from './supabase-sync';

interface RuntimeState {
  tasks: Map<string, Task>;
  approvals: Map<string, ApprovalRequest>;
  auditLogs: AuditLog[];
  toolCalls: Map<string, ToolCall[]>; // keyed by taskId，tool_calls 只在記憶體
  supabaseLoaded: boolean;
}

const g = globalThis as unknown as { __lingceStore?: RuntimeState };

function seedFromMock(state: RuntimeState) {
  state.tasks.clear();
  state.approvals.clear();
  state.auditLogs.length = 0;
  state.toolCalls.clear();
  for (const t of MOCK_TASKS) state.tasks.set(t.id, structuredClone(t));
  for (const a of MOCK_APPROVALS) state.approvals.set(a.id, { ...a });
  state.auditLogs.push(...MOCK_AUDIT_LOGS);
  for (const c of MOCK_TOOL_CALLS) {
    const tid = c.taskId ?? '__orphan__';
    const arr = state.toolCalls.get(tid) ?? [];
    arr.push({ ...c });
    state.toolCalls.set(tid, arr);
  }
}

function init(): RuntimeState {
  const state: RuntimeState = {
    tasks: new Map(),
    approvals: new Map(),
    auditLogs: [],
    toolCalls: new Map(),
    supabaseLoaded: false,
  };
  seedFromMock(state);

  // 若 Supabase 已設，背景拉一次覆寫（不 block read）
  if (isSupabaseConfigured()) {
    void (async () => {
      const data = await loadFromSupabase();
      if (!data) return;
      // 只在 DB 有資料時覆寫
      if (
        data.tasks.length === 0 &&
        data.approvals.length === 0 &&
        data.auditLogs.length === 0
      ) {
        // DB 是空的，第一次開機 → 把 seed 推上去
        console.log('[store] Supabase 為空，初始化 seed 到 DB…');
        for (const t of state.tasks.values()) syncTaskUpsert(t);
        for (const a of state.approvals.values()) syncApprovalUpsert(a);
        for (const l of state.auditLogs) syncAuditAppend(l);
      } else {
        // 以 DB 為準
        console.log(
          `[store] Supabase reload: tasks=${data.tasks.length}, approvals=${data.approvals.length}, audits=${data.auditLogs.length}`,
        );
        state.tasks.clear();
        state.approvals.clear();
        state.auditLogs.length = 0;
        for (const t of data.tasks) state.tasks.set(t.id, t);
        for (const a of data.approvals) state.approvals.set(a.id, a);
        state.auditLogs.push(...data.auditLogs);
      }
      state.supabaseLoaded = true;
    })();
  }
  return state;
}

function getState(): RuntimeState {
  if (!g.__lingceStore) g.__lingceStore = init();
  return g.__lingceStore;
}

// ============ Task ============
export function listTasks(): Task[] {
  return Array.from(getState().tasks.values());
}

export function getTask(id: string): Task | undefined {
  return getState().tasks.get(id);
}

export function upsertTask(task: Task): void {
  getState().tasks.set(task.id, task);
  syncTaskUpsert(task);
}

export function updateTask(id: string, patch: Partial<Task>): Task | undefined {
  const s = getState();
  const existing = s.tasks.get(id);
  if (!existing) return undefined;
  const next: Task = { ...existing, ...patch };
  s.tasks.set(id, next);
  syncTaskUpsert(next);
  return next;
}

export function appendWorkflowNode(taskId: string, node: WorkflowNode): void {
  const s = getState();
  const task = s.tasks.get(taskId);
  if (!task) return;
  const updated: Task = { ...task, workflow: [...task.workflow, node] };
  s.tasks.set(taskId, updated);
  syncTaskUpsert(updated);
}

export function updateWorkflowNode(
  taskId: string,
  nodeId: string,
  patch: Partial<WorkflowNode>,
): void {
  const s = getState();
  const task = s.tasks.get(taskId);
  if (!task) return;
  const updated: Task = {
    ...task,
    workflow: task.workflow.map((n) =>
      n.id === nodeId ? { ...n, ...patch } : n,
    ),
  };
  s.tasks.set(taskId, updated);
  syncTaskUpsert(updated);
}

// ============ Tool Calls ============
// 注意：tool_calls 量大且本質是串流 log，這裡只保留在記憶體。
export function listToolCalls(taskId?: string): ToolCall[] {
  const s = getState();
  if (taskId) return s.toolCalls.get(taskId) ?? [];
  return Array.from(s.toolCalls.values()).flat();
}

export function appendToolCall(call: ToolCall): void {
  const s = getState();
  const tid = call.taskId ?? '__orphan__';
  const arr = s.toolCalls.get(tid) ?? [];
  arr.push(call);
  s.toolCalls.set(tid, arr);
}

// ============ Approvals ============
export function listApprovals(): ApprovalRequest[] {
  return Array.from(getState().approvals.values());
}

export function getApproval(id: string): ApprovalRequest | undefined {
  return getState().approvals.get(id);
}

export function upsertApproval(req: ApprovalRequest): void {
  getState().approvals.set(req.id, req);
  syncApprovalUpsert(req);
}

export function removeApproval(id: string): void {
  getState().approvals.delete(id);
  syncApprovalDelete(id);
}

// ============ Audit ============
export function listAuditLogs(): AuditLog[] {
  return [...getState().auditLogs];
}

export function appendAuditLog(log: AuditLog): void {
  getState().auditLogs.push(log);
  syncAuditAppend(log);
}

// ============ Totals ============
export function getTotalTokensUsed(): number {
  return listTasks().reduce((s, t) => s + t.tokenUsage, 0);
}

// ============ Meta（給 health endpoint 用）============
export function isSupabaseLoaded(): boolean {
  return getState().supabaseLoaded;
}
