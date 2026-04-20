import { ArrowRight, CheckCircle2, Loader2, Circle } from 'lucide-react';
import type { Task, WorkflowNode } from '@/lib/types';
import { getAgent } from '@/lib/agents';
import { fmtTime, cn } from '@/lib/utils';

function NodeRow({ node }: { node: WorkflowNode }) {
  const agent = getAgent(node.agentId);
  const StatusIcon =
    node.status === 'completed'
      ? CheckCircle2
      : node.status === 'running'
        ? Loader2
        : Circle;
  return (
    <div className="flex items-start gap-3 py-1.5 font-mono text-[11px]">
      <div className="w-[58px] shrink-0 text-zinc-500">{fmtTime(node.timestamp)}</div>
      <StatusIcon
        className={cn(
          'w-3.5 h-3.5 mt-0.5 shrink-0',
          node.status === 'completed' && 'text-emerald-400',
          node.status === 'running' && 'text-blue-400 animate-spin',
          node.status === 'pending' && 'text-zinc-600',
          node.status === 'failed' && 'text-rose-400',
        )}
      />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 text-zinc-300">
          <span className="text-violet-400 font-semibold">{agent?.name ?? node.agentId}</span>
          <ArrowRight className="w-3 h-3 text-zinc-600" />
          <span className="text-amber-300">{node.action}</span>
        </div>
        <div className="text-zinc-500 truncate">
          in: <span className="text-zinc-400">{node.input}</span>
        </div>
        {node.output && (
          <div className="text-zinc-500 truncate">
            out: <span className="text-emerald-300/80">{node.output}</span>
          </div>
        )}
      </div>
    </div>
  );
}

export function TaskTimeline({ tasks }: { tasks: Task[] }) {
  const flatten = tasks
    .flatMap((t) => t.workflow.map((n) => ({ ...n, taskId: t.id })))
    .sort((a, b) => (a.timestamp < b.timestamp ? -1 : 1));

  return (
    <section className="rounded-lg border border-zinc-800 bg-zinc-900/30 flex flex-col h-full">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-zinc-800">
        <div>
          <h2 className="text-xs font-semibold text-zinc-300 tracking-wider uppercase">
            任務流時間軸
          </h2>
          <div className="text-[10px] text-zinc-500 font-mono">
            cross-agent messages · live
          </div>
        </div>
        <span className="text-[10px] font-mono text-zinc-500">
          {flatten.length} events
        </span>
      </div>
      <div className="flex-1 overflow-y-auto p-3 divide-y divide-zinc-800/60">
        {flatten.length === 0 && (
          <div className="text-xs text-zinc-500 font-mono py-4 text-center">
            尚無事件
          </div>
        )}
        {flatten.map((n) => (
          <NodeRow key={n.id} node={n} />
        ))}
      </div>
    </section>
  );
}
