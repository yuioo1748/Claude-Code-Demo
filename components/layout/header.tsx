import { User, Clock, Radar } from 'lucide-react';
import { SYSTEM_STATUS } from '@/lib/mock-data';

export function Header({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <header className="h-14 border-b border-zinc-800 bg-zinc-950/80 backdrop-blur flex items-center px-6 shrink-0">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <Radar className="w-4 h-4 text-violet-400" />
          <h1 className="text-sm font-semibold text-zinc-100 tracking-tight">
            {title}
          </h1>
        </div>
        {subtitle && (
          <div className="text-[11px] text-zinc-500 font-mono mt-0.5">
            {subtitle}
          </div>
        )}
      </div>

      <div className="flex items-center gap-5 text-xs font-mono">
        <div className="flex items-center gap-1.5 text-zinc-400">
          <Clock className="w-3.5 h-3.5" />
          <span>{SYSTEM_STATUS.now.replace('T', ' ')}</span>
        </div>
        <div className="flex items-center gap-1.5 text-zinc-300 pl-5 border-l border-zinc-800">
          <User className="w-3.5 h-3.5 text-violet-400" />
          <span>監管者：Andy</span>
          <span className="text-[10px] text-zinc-500">(human-in-the-loop)</span>
        </div>
      </div>
    </header>
  );
}
