import { Coins, TrendingDown } from 'lucide-react';
import { SYSTEM_STATUS } from '@/lib/mock-data';

export function CostMeter() {
  const { totalTokens, estimatedCost, offlineSaved } = SYSTEM_STATUS;
  return (
    <section className="rounded-lg border border-zinc-800 bg-zinc-900/30 p-4">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-xs font-semibold text-zinc-300 tracking-wider uppercase flex items-center gap-1.5">
          <Coins className="w-3.5 h-3.5 text-amber-400" />
          Token / Cost Meter
        </h2>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div>
          <div className="text-[10px] text-zinc-500 font-mono uppercase tracking-wider">
            Tokens
          </div>
          <div className="text-xl font-semibold text-zinc-100 font-mono">
            {totalTokens.toLocaleString()}
          </div>
          <div className="text-[10px] text-zinc-500">across 8 tasks</div>
        </div>
        <div>
          <div className="text-[10px] text-zinc-500 font-mono uppercase tracking-wider">
            成本
          </div>
          <div className="text-xl font-semibold text-zinc-100 font-mono">
            ${estimatedCost.toFixed(2)}
          </div>
          <div className="text-[10px] text-zinc-500">estimated</div>
        </div>
        <div>
          <div className="text-[10px] text-zinc-500 font-mono uppercase tracking-wider flex items-center gap-1">
            <TrendingDown className="w-2.5 h-2.5 text-emerald-400" />
            離線省下
          </div>
          <div className="text-xl font-semibold text-emerald-400 font-mono">
            ${offlineSaved.toFixed(2)}
          </div>
          <div className="text-[10px] text-zinc-500">via Ollama</div>
        </div>
      </div>
    </section>
  );
}
