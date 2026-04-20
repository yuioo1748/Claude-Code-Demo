import { Header } from '@/components/layout/header';
import { PiiShieldBadge } from '@/components/pii-shield-badge';
import { listAuditLogs } from '@/lib/store';
import { fmtDateTime, cn } from '@/lib/utils';
import { CheckCircle2, XCircle, Lock, Cloud, ScrollText } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default function AuditPage() {
  const logs = [...listAuditLogs()].sort((a, b) =>
    a.timestamp < b.timestamp ? 1 : -1,
  );
  const piiCount = logs.filter((l) => l.piiDetected).length;

  return (
    <>
      <Header
        title="稽核日誌 · Audit Trail"
        subtitle={`${logs.length} events · ${piiCount} with PII · 依 addwii #5 合規要求保留`}
      />
      <main className="flex-1 overflow-y-auto p-5">
        <section className="rounded-lg border border-zinc-800 bg-zinc-900/30 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-zinc-800">
            <div className="flex items-center gap-2">
              <ScrollText className="w-3.5 h-3.5 text-zinc-400" />
              <h2 className="text-xs font-semibold text-zinc-300 tracking-wider uppercase">
                Audit Events（最近優先）
              </h2>
            </div>
            <div className="flex items-center gap-3 text-[10px] font-mono text-zinc-500">
              <span className="flex items-center gap-1">
                <Lock className="w-3 h-3 text-emerald-400" /> offline
              </span>
              <span className="flex items-center gap-1">
                <Cloud className="w-3 h-3 text-blue-400" /> online
              </span>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs font-mono">
              <thead>
                <tr className="bg-zinc-900 text-zinc-500 text-left">
                  <th className="px-4 py-2 font-medium">time</th>
                  <th className="px-4 py-2 font-medium">actor</th>
                  <th className="px-4 py-2 font-medium">action</th>
                  <th className="px-4 py-2 font-medium">target</th>
                  <th className="px-4 py-2 font-medium">pii</th>
                  <th className="px-4 py-2 font-medium">system</th>
                  <th className="px-4 py-2 font-medium">approval</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((l, i) => (
                  <tr
                    key={l.id}
                    className={cn(
                      'border-t border-zinc-800/60',
                      i % 2 === 0 ? 'bg-zinc-950/20' : 'bg-transparent',
                      l.piiDetected && l.system === 'online' && 'bg-rose-500/5',
                    )}
                  >
                    <td className="px-4 py-2 text-zinc-500 whitespace-nowrap">
                      {fmtDateTime(l.timestamp)}
                    </td>
                    <td className="px-4 py-2 text-violet-300">{l.actor}</td>
                    <td className="px-4 py-2 text-amber-300">{l.action}</td>
                    <td className="px-4 py-2 text-zinc-300">{l.target}</td>
                    <td className="px-4 py-2">
                      <PiiShieldBadge detected={l.piiDetected} />
                    </td>
                    <td className="px-4 py-2">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px]',
                          l.system === 'offline'
                            ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
                            : 'bg-blue-500/10 border-blue-500/40 text-blue-300',
                        )}
                      >
                        {l.system === 'offline' ? (
                          <Lock className="w-2.5 h-2.5" />
                        ) : (
                          <Cloud className="w-2.5 h-2.5" />
                        )}
                        {l.system}
                      </span>
                    </td>
                    <td className="px-4 py-2">
                      {l.approved === true ? (
                        <span className="inline-flex items-center gap-1 text-emerald-400">
                          <CheckCircle2 className="w-3 h-3" /> approved
                        </span>
                      ) : l.approved === false ? (
                        <span className="inline-flex items-center gap-1 text-rose-400">
                          <XCircle className="w-3 h-3" /> rejected
                        </span>
                      ) : (
                        <span className="text-zinc-600">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </>
  );
}
