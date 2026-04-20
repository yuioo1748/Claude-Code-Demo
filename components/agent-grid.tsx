import { AGENTS } from '@/lib/agents';
import type { Agent } from '@/lib/types';
import { AgentCard } from './agent-card';

export function AgentGrid({ agents }: { agents?: Agent[] }) {
  const list = agents ?? AGENTS;
  return (
    <section className="rounded-lg border border-zinc-800 bg-zinc-900/30">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-zinc-800">
        <div>
          <h2 className="text-xs font-semibold text-zinc-300 tracking-wider uppercase">
            Agent 艦隊 · {list.length} agents
          </h2>
          <div className="text-[10px] text-zinc-500 font-mono">
            orchestrator → specialists → approval gate
          </div>
        </div>
        <div className="flex items-center gap-3 text-[10px] font-mono text-zinc-500">
          <span className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
            working
          </span>
          <span className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            approval
          </span>
          <span className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-zinc-600" />
            idle
          </span>
        </div>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3 p-3">
        {list.map((a) => (
          <AgentCard key={a.id} agent={a} />
        ))}
      </div>
    </section>
  );
}
