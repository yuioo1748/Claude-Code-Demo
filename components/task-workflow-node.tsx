import { ArrowRight } from 'lucide-react';
import type { WorkflowNode } from '@/lib/types';
import { getAgent } from '@/lib/agents';
import { cn, fmtTime } from '@/lib/utils';

export function TaskWorkflowDiagram({ nodes }: { nodes: WorkflowNode[] }) {
  if (nodes.length === 0) {
    return (
      <div className="text-xs text-zinc-500 font-mono text-center py-6">
        尚未啟動 workflow
      </div>
    );
  }
  return (
    <div className="flex items-stretch gap-2 overflow-x-auto pb-2">
      {nodes.map((node, idx) => {
        const agent = getAgent(node.agentId);
        return (
          <div key={node.id} className="flex items-center gap-2">
            <div
              className={cn(
                'w-44 shrink-0 rounded-md border p-3 font-mono text-[10px]',
                'bg-zinc-900 border-zinc-800',
                node.status === 'completed' && 'border-emerald-500/40',
                node.status === 'running' && 'border-blue-500/60 bg-blue-500/5',
                node.status === 'failed' && 'border-rose-500/60',
              )}
            >
              <div className="text-[9px] text-zinc-500">{fmtTime(node.timestamp)}</div>
              <div className="text-violet-300 font-semibold mt-1">
                {agent?.name ?? node.agentId}
              </div>
              <div className="text-amber-300 mt-0.5">{node.action}()</div>
              <div
                className={cn(
                  'text-[9px] mt-1.5 inline-block px-1.5 py-0.5 rounded border',
                  node.status === 'completed' &&
                    'border-emerald-500/40 text-emerald-300 bg-emerald-500/10',
                  node.status === 'running' &&
                    'border-blue-500/50 text-blue-300 bg-blue-500/10',
                  node.status === 'pending' &&
                    'border-zinc-700 text-zinc-500',
                  node.status === 'failed' &&
                    'border-rose-500/40 text-rose-300 bg-rose-500/10',
                )}
              >
                {node.status.toUpperCase()}
              </div>
            </div>
            {idx < nodes.length - 1 && (
              <ArrowRight className="w-4 h-4 text-zinc-600 shrink-0" />
            )}
          </div>
        );
      })}
    </div>
  );
}
