import { AGENTS } from './agents';
import type { Agent, AgentStatus, Task } from './types';

/**
 * 根據當前 tasks 狀態推斷每個 agent 的即時狀態：
 *   · task 為 running 且列在 assignedAgents  → 'working'
 *   · task 為 awaiting_approval                → 'waiting_approval'（Approval Gate）
 *                                              + assignedAgents 其他成員 'blocked'
 *   · 否則維持 idle
 *
 * currentTaskId 取最早還在處理中的 task id。
 */
export function deriveAgents(tasks: Task[]): Agent[] {
  const running = tasks.filter((t) => t.status === 'running');
  const awaiting = tasks.filter((t) => t.status === 'awaiting_approval');

  return AGENTS.map((a) => {
    // 1. Approval Gate：有 awaiting_approval → 等人類
    if (a.id === 'approval_gate') {
      if (awaiting.length > 0) {
        return {
          ...a,
          status: 'waiting_approval' as AgentStatus,
          currentTaskId: awaiting[0].id,
        };
      }
    }

    // 2. 有 running task 且該 agent 被指派 → working
    const runningForMe = running.find((t) => t.assignedAgents.includes(a.id));
    if (runningForMe) {
      return {
        ...a,
        status: 'working' as AgentStatus,
        currentTaskId: runningForMe.id,
      };
    }

    // 3. 有 awaiting_approval 且該 agent 被指派但不是 approval_gate → blocked
    const blockedForMe = awaiting.find(
      (t) => t.assignedAgents.includes(a.id) && a.id !== 'approval_gate',
    );
    if (blockedForMe) {
      return {
        ...a,
        status: 'blocked' as AgentStatus,
        currentTaskId: blockedForMe.id,
      };
    }

    // 4. 預設 idle
    return {
      ...a,
      status: 'idle' as AgentStatus,
      currentTaskId: null,
    };
  });
}
