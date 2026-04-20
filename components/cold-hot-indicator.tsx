import { SYSTEM_STATUS } from '@/lib/mock-data';
import { Cloud, HardDrive } from 'lucide-react';

export function ColdHotIndicator() {
  const online = SYSTEM_STATUS.onlineApi;
  const offline = SYSTEM_STATUS.offlineOllama;
  const ramPct = Math.round((offline.ramUsedGb / offline.ramTotalGb) * 100);

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 font-mono text-[11px]">
        <span className="relative flex w-2 h-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-70"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
        </span>
        <Cloud className="w-3 h-3 text-zinc-400" />
        <span className="text-zinc-400 flex-1">Online API</span>
        <span className="text-emerald-400">{online.latencyMs}ms</span>
      </div>
      <div className="flex items-center gap-2 font-mono text-[11px]">
        <span className="relative flex w-2 h-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-70"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
        </span>
        <HardDrive className="w-3 h-3 text-emerald-400" />
        <span className="text-zinc-400 flex-1">Offline Ollama</span>
        <span className="text-emerald-400 text-[10px]">{offline.model}</span>
      </div>
      <div className="font-mono text-[10px] text-zinc-500 pl-4">
        RAM {offline.ramUsedGb}/{offline.ramTotalGb}G ({ramPct}%)
      </div>
    </div>
  );
}
