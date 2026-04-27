'use client';

import { useEffect, useRef, useState } from 'react';
import { RefreshCw, Pause, Play } from 'lucide-react';
import { RunAllButton } from './run-all-button';
import { ResetButton } from './reset-button';
import type { ApprovalRequest, Task, ToolCall } from '@/lib/types';
import { deriveAgents } from '@/lib/agent-status';
import { AgentGrid } from './agent-grid';
import { TaskTimeline } from './task-timeline';
import { ApprovalPanel } from './approval-panel';
import { ToolCallLog } from './tool-call-log';
import { CostMeter } from './cost-meter';
import { cn } from '@/lib/utils';

interface LivePayload {
  tasks: Task[];
  approvals: ApprovalRequest[];
  toolCalls: ToolCall[];
  totalTokens: number;
  now: string;
}

/**
 * Dashboard live 區域（Agent 網格、任務流、核准、tool log、成本）。
 * 1.5 秒輪詢 /api/state。頂部有 pause/resume 按鈕。
 */
export function LiveDashboard({
  initial,
}: {
  initial: LivePayload;
}) {
  const [data, setData] = useState<LivePayload>(initial);
  const [paused, setPaused] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<string>(initial.now);
  const [pulsing, setPulsing] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const pull = async () => {
    try {
      const r = await fetch('/api/state', { cache: 'no-store' });
      const d = await r.json();
      setData({
        tasks: d.tasks ?? [],
        approvals: d.approvals ?? [],
        toolCalls: d.toolCalls ?? [],
        totalTokens: d.totalTokens ?? 0,
        now: d.now,
      });
      setLastUpdate(d.now);
      setPulsing(true);
      setTimeout(() => setPulsing(false), 300);
    } catch (err) {
      console.error('dashboard poll failed', err);
    }
  };

  useEffect(() => {
    if (paused) return;
    timerRef.current = setInterval(pull, 1500);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [paused]);

  const agents = deriveAgents(data.tasks);

  return (
    <>
      {/* Live toolbar */}
      <div
        data-role="polling-toolbar"
        className="flex items-center gap-2 text-[11px] font-mono text-zinc-500"
      >
        <RefreshCw
          className={cn(
            'w-3 h-3 text-emerald-400',
            pulsing && 'animate-spin',
          )}
        />
        <span>
          live dashboard · 1.5s polling
          {paused && <span className="text-amber-300 ml-2">· PAUSED</span>}
        </span>
        <span className="text-zinc-600">
          · last update {lastUpdate.slice(11, 19)}
        </span>
        <button
          onClick={() => {
            setPaused((p) => !p);
            if (paused) pull(); // resume 時立刻抓一次
          }}
          className="ml-auto inline-flex items-center gap-1 px-2 py-0.5 rounded border border-zinc-700 bg-zinc-900 text-zinc-400 hover:bg-zinc-800"
        >
          {paused ? (
            <>
              <Play className="w-3 h-3" /> Resume
            </>
          ) : (
            <>
              <Pause className="w-3 h-3" /> Pause
            </>
          )}
        </button>
        <button
          onClick={pull}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-zinc-700 bg-zinc-900 text-zinc-400 hover:bg-zinc-800"
        >
          <RefreshCw className="w-3 h-3" /> Refresh now
        </button>
        <RunAllButton label="一鍵跑全部 10 題" className="ml-2 text-[11px] py-0.5 px-2" />
        <ResetButton label="重置" className="text-[11px] py-0.5 px-2" />
      </div>

      <AgentGrid agents={agents} />

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 min-h-[480px]">
        <div className="lg:col-span-3 min-h-[420px]">
          <TaskTimeline tasks={data.tasks} />
        </div>
        <div className="lg:col-span-2 min-h-[420px]">
          <ApprovalPanel approvals={data.approvals} compact />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 min-h-[320px]">
        <div className="lg:col-span-3 min-h-[320px]">
          <ToolCallLog calls={data.toolCalls.slice(-40)} />
        </div>
        <div className="lg:col-span-1">
          <CostMeter totalTokens={data.totalTokens} />
        </div>
      </div>
    </>
  );
}
