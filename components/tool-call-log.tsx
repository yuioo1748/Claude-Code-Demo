'use client';

import { Terminal } from 'lucide-react';
import type { ToolCall } from '@/lib/types';
import { fmtTime } from '@/lib/utils';

export function ToolCallLog({ calls }: { calls: ToolCall[] }) {
  const sorted = [...calls].sort((a, b) =>
    a.timestamp < b.timestamp ? -1 : 1,
  );

  return (
    <section className="rounded-lg border border-zinc-800 bg-black/80 flex flex-col h-full">
      <div className="flex items-center justify-between px-4 py-2 border-b border-zinc-800 bg-zinc-950">
        <div className="flex items-center gap-2">
          <Terminal className="w-3.5 h-3.5 text-emerald-400" />
          <h2 className="text-xs font-semibold text-zinc-300 tracking-wider uppercase">
            Tool-Call Stream
          </h2>
          <span className="text-[10px] text-zinc-500 font-mono">
            ~/lingce/agent-ops.log
          </span>
        </div>
        <div className="flex gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500/70" />
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500/70" />
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/70" />
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-3 font-mono text-[11px] leading-relaxed">
        {sorted.map((c, idx) => (
          <div key={c.id} className="group">
            <span className="text-zinc-500">
              [{fmtTime(c.timestamp)}]
            </span>{' '}
            <span className="text-violet-400">{c.agentId}</span>
            <span className="text-zinc-600">.</span>
            <span className="text-amber-300">{c.toolName}</span>
            <span className="text-zinc-600">
              ({prettyParams(c.params)})
            </span>
            {c.result ? (
              <span className="text-zinc-500">
                {' '}
                → <span className="text-emerald-300">{prettyResult(c.result)}</span>
              </span>
            ) : null}
            <span className="text-zinc-700 ml-2">
              {c.tokensUsed}tok
            </span>
            {idx === sorted.length - 1 && (
              <span className="inline-block w-2 h-3 align-middle ml-1 bg-emerald-400 animate-blink" />
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

function prettyParams(params: Record<string, unknown>): string {
  const entries = Object.entries(params).slice(0, 3);
  return entries
    .map(([k, v]) => {
      const val =
        typeof v === 'string'
          ? `"${v.length > 24 ? v.slice(0, 24) + '…' : v}"`
          : typeof v === 'object'
            ? JSON.stringify(v).slice(0, 30)
            : String(v);
      return `${k}=${val}`;
    })
    .join(', ');
}

function prettyResult(result: unknown): string {
  if (typeof result === 'object' && result !== null) {
    return JSON.stringify(result).slice(0, 80);
  }
  return String(result).slice(0, 80);
}
