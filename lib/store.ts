/**
 * 以 module-scope 物件持有運行時狀態。dev server 是單進程所以夠用。
 * 未來接 Supabase 時可以把 getter/setter 換成 DB 呼叫。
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

interface RuntimeState {
  tasks: Map<string, Task>;
  approvals: Map<string, ApprovalRequest>;
  auditLogs: AuditLog[];
  toolCalls: Map<string, ToolCall[]>; // keyed by taskId
}

// 使用 globalThis 跨 HMR 持久，避免重載後狀態被重置
const g = globalThis as unknown as { __lingceStore?: RuntimeState };

function init(): RuntimeState {
  const state: RuntimeState = {
    tasks: new Map(),
    approvals: new Map(),
    auditLogs: [...MOCK_AUDIT_LOGS],
    toolCalls: new Map(),
  };
  for (const t of MOCK_TASKS) state.tasks.set(t.id, structuredClone(t));
  for (const a of MOCK_APPROVALS) state.approvals.set(a.id, { ...a });
  for (const c of MOCK_TOOL_CALLS) {
    const tid = c.taskId ?? '__orphan__';
    const arr = state.toolCalls.get(tid) ?? [];
    arr.push({ ...c });
    state.toolCalls.set(tid, arr);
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
}

export function updateTask(id: string, patch: Partial<Task>): Task | undefined {
  const s = getState();
  const existing = s.tasks.get(id);
  if (!existing) return undefined;
  const next: Task = { ...existing, ...patch };
  s.tasks.set(id, next);
  return next;
}

export function appendWorkflowNode(taskId: string, node: WorkflowNode): void {
  const s = getState();
  const task = s.tasks.get(taskId);
  if (!task) return;
  task.workflow = [...task.workflow, node];
  s.tasks.set(taskId, task);
}

export function updateWorkflowNode(
  taskId: string,
  nodeId: string,
  patch: Partial<WorkflowNode>,
): void {
  const s = getState();
  const task = s.tasks.get(taskId);
  if (!task) return;
  task.workflow = task.workflow.map((n) =>
    n.id === nodeId ? { ...n, ...patch } : n,
  );
  s.tasks.set(taskId, task);
}

// ============ Tool Calls ============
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
}

export function removeApproval(id: string): void {
  getState().approvals.delete(id);
}

// ============ Audit ============
export function listAuditLogs(): AuditLog[] {
  return [...getState().auditLogs];
}

export function appendAuditLog(log: AuditLog): void {
  getState().auditLogs.push(log);
}

// ============ Totals ============
export function getTotalTokensUsed(): number {
  return listTasks().reduce((s, t) => s + t.tokenUsage, 0);
}
