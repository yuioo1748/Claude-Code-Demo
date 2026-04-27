'use client';

import { useEffect, useRef, useState } from 'react';
import { Play, Loader2, CheckCircle2, AlertOctagon, XCircle } from 'lucide-react';
import type { Task, ToolCall } from '@/lib/types';
import { TaskWorkflowDiagram } from './task-workflow-node';
import { ToolCallLog } from './tool-call-log';
import { ScenarioResultRenderer } from './scenario-results';
import { ScoreCard } from './score-card';
import { getScenario } from '@/lib/scenarios';
import { MicrojetCForm } from './scenario-forms/microjet-C-form';
import { Addwii5Form } from './scenario-forms/addwii-5-form';
import { Addwii1Form } from './scenario-forms/addwii-1-form';
import { Addwii3Form } from './scenario-forms/addwii-3-form';
import { Addwii4Form } from './scenario-forms/addwii-4-form';
import { MicrojetAForm } from './scenario-forms/microjet-A-form';
import { MicrojetEForm } from './scenario-forms/microjet-E-form';
import { cn } from '@/lib/utils';

interface LiveState {
  task: Task | null;
  toolCalls: ToolCall[];
  claudeReady: boolean;
}

async function fetchState(taskId: string): Promise<LiveState> {
  const res = await fetch(`/api/state?taskId=${taskId}`, { cache: 'no-store' });
  const d = await res.json();
  return { task: d.task, toolCalls: d.toolCalls ?? [], claudeReady: d.claudeReady };
}

export function TaskLivePanel({ taskId }: { taskId: string }) {
  const [state, setState] = useState<LiveState>({
    task: null,
    toolCalls: [],
    claudeReady: false,
  });
  const [running, setRunning] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // 初始化 + 輪詢
  useEffect(() => {
    let cancelled = false;
    const pull = async () => {
      try {
        const s = await fetchState(taskId);
        if (!cancelled) setState(s);
      } catch (err) {
        console.error('poll failed', err);
      }
    };
    pull();
    pollRef.current = setInterval(pull, 900);
    return () => {
      cancelled = true;
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [taskId]);

  const onRun = async () => {
    setRunning(true);
    try {
      await fetch(`/api/tasks/${taskId}/run`, { method: 'POST' });
    } finally {
      setTimeout(() => setRunning(false), 600);
    }
  };

  const task = state.task;
  const status = task?.status ?? 'pending';
  const canRun =
    task && (status === 'pending' || status === 'completed' || status === 'failed');
  const statusStyle = {
    pending: 'text-zinc-400 border-zinc-700 bg-zinc-900',
    running: 'text-blue-300 border-blue-500/50 bg-blue-500/10',
    awaiting_approval:
      'text-amber-300 border-amber-500/50 bg-amber-500/10',
    completed: 'text-emerald-300 border-emerald-500/50 bg-emerald-500/10',
    failed: 'text-rose-300 border-rose-500/50 bg-rose-500/10',
  }[status];
  const StatusIcon = {
    pending: Play,
    running: Loader2,
    awaiting_approval: AlertOctagon,
    completed: CheckCircle2,
    failed: XCircle,
  }[status];

  const scenario = task?.scenarioId;
  const isAddwii1 = scenario === 'addwii-1';
  const isAddwii3 = scenario === 'addwii-3';
  const isAddwii4 = scenario === 'addwii-4';
  const isAddwii5 = scenario === 'addwii-5';
  const isMicrojetA = scenario === 'microjet-A';
  const isMicrojetC = scenario === 'microjet-C';
  const isMicrojetE = scenario === 'microjet-E';
  const hasCustomForm =
    isAddwii1 ||
    isAddwii3 ||
    isAddwii4 ||
    isAddwii5 ||
    isMicrojetA ||
    isMicrojetC ||
    isMicrojetE;

  return (
    <div className="space-y-3">
      <div data-role="form-panel" className="space-y-3">
        {isAddwii1 && <Addwii1Form taskId={taskId} />}
        {isAddwii3 && <Addwii3Form taskId={taskId} />}
        {isAddwii4 && <Addwii4Form taskId={taskId} />}
        {isAddwii5 && <Addwii5Form taskId={taskId} />}
        {isMicrojetA && <MicrojetAForm taskId={taskId} />}
        {isMicrojetC && <MicrojetCForm taskId={taskId} />}
        {isMicrojetE && <MicrojetEForm taskId={taskId} />}
      </div>

      {/* Run 控制列 */}
      <section
        data-role="run-button"
        className="rounded-lg border border-zinc-800 bg-zinc-900/40 px-4 py-3 flex items-center gap-3"
      >
        {!hasCustomForm && (
          <button
            onClick={onRun}
            disabled={!canRun || running}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-md text-sm font-semibold',
              'bg-gradient-to-br from-violet-500 to-blue-500 text-white',
              'hover:from-violet-400 hover:to-blue-400 transition-colors',
              'disabled:opacity-40 disabled:cursor-not-allowed',
            )}
          >
            {running || status === 'running' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Play className="w-4 h-4" />
            )}
            {status === 'running' ? '執行中…' : 'Run Agent Workflow'}
          </button>
        )}
        {hasCustomForm && (
          <span className="text-[11px] font-mono text-zinc-500">
            ↑ 改參數即時預覽 · 按上方 Run 送 Agent
          </span>
        )}

        <div
          className={cn(
            'text-[11px] font-mono font-bold border rounded px-2 py-1 flex items-center gap-1.5 tracking-wider',
            statusStyle,
          )}
        >
          <StatusIcon
            className={cn(
              'w-3 h-3',
              status === 'running' && 'animate-spin',
            )}
          />
          {status.toUpperCase()}
        </div>

        {task && (
          <div className="ml-auto flex items-center gap-3 text-[11px] font-mono text-zinc-500">
            <span>
              tokens:{' '}
              <span className="text-zinc-200">
                {task.tokenUsage.toLocaleString()}
              </span>
            </span>
            <span>
              steps:{' '}
              <span className="text-zinc-200">{task.workflow.length}</span>
            </span>
            <span
              className={cn(
                'px-1.5 py-0.5 rounded border',
                state.claudeReady
                  ? 'text-emerald-300 border-emerald-500/50 bg-emerald-500/10'
                  : 'text-zinc-400 border-zinc-700',
              )}
            >
              {state.claudeReady ? 'Claude API: LIVE' : 'Claude API: fallback'}
            </span>
          </div>
        )}
      </section>

      {/* 工作流節點 */}
      <section className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-4">
        <h2 className="text-xs font-semibold text-zinc-300 tracking-wider uppercase mb-3">
          Agent 工作流（live · 每 0.9 秒輪詢）
        </h2>
        <TaskWorkflowDiagram nodes={task?.workflow ?? []} />
      </section>

      {/* 工具呼叫 log */}
      <div data-role="toolcall-log" className="min-h-[320px]">
        <ToolCallLog calls={state.toolCalls} />
      </div>

      {/* 結果預覽 — 依 scenarioId 派發結構化 renderer */}
      {task?.result ? (
        <ScenarioResultRenderer
          scenarioId={task.scenarioId}
          result={task.result}
        />
      ) : null}

      {/* 自測分數卡（live 依 task 計算） */}
      {task && (() => {
        const scenario = getScenario(task.scenarioId);
        if (!scenario) return null;
        return <ScoreCard scenario={scenario} task={task} />;
      })()}
    </div>
  );
}
