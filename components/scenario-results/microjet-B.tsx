import { Inbox, ArrowRightLeft } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Ticket { id: string; text: string; }
interface Classification {
  sentiment: 'positive' | 'neutral' | 'negative';
  urgency: 'high' | 'medium' | 'low';
  route: 'technical' | 'customer_service' | 'marketing' | 'legal' | 'sales';
  confidence: number;
  reasons?: string[];
}

interface MicrojetBResult {
  classifications?: Record<string, Classification>;
  routeDistribution?: Partial<Record<Classification['route'], number>>;
  tickets?: Ticket[];
}

const ROUTE_META: Record<
  Classification['route'],
  { label: string; cls: string }
> = {
  technical: { label: '技術支援', cls: 'border-red-500/50 bg-red-500/10 text-red-300' },
  customer_service: { label: '客服中心', cls: 'border-blue-500/50 bg-blue-500/10 text-blue-300' },
  marketing: { label: '行銷部', cls: 'border-teal-500/50 bg-teal-500/10 text-teal-300' },
  legal: { label: '法遵部', cls: 'border-violet-500/50 bg-violet-500/10 text-violet-300' },
  sales: { label: '業務', cls: 'border-amber-500/50 bg-amber-500/10 text-amber-300' },
};

const URG_LABEL = { high: 'P0', medium: 'P1', low: 'P2' } as const;
const URG_CLS = {
  high: 'text-rose-300 border-rose-500/50 bg-rose-500/10',
  medium: 'text-amber-300 border-amber-500/50 bg-amber-500/10',
  low: 'text-zinc-400 border-zinc-700 bg-zinc-800',
} as const;

export function MicrojetBResult({ result }: { result: MicrojetBResult }) {
  const classifications = result.classifications ?? {};
  const tickets = result.tickets ?? [];
  const dist = result.routeDistribution ?? {};
  const total = Object.values(dist).reduce<number>((a, b) => a + (b ?? 0), 0);

  return (
    <div className="space-y-3">
      {/* Hero */}
      <section className="rounded-lg border border-blue-500/40 bg-gradient-to-br from-blue-500/10 via-zinc-900/50 to-zinc-900/50 p-5">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-2 text-[10px] font-mono font-bold text-blue-300 uppercase tracking-wider mb-1">
              <Inbox className="w-3 h-3" />
              客訴工單 · 自動分類 + 路由
            </div>
            <div className="text-3xl font-bold text-zinc-100 font-mono tabular-nums">
              {tickets.length}{' '}
              <span className="text-base text-zinc-400 font-normal">筆客訴</span>
            </div>
            <div className="text-xs text-zinc-400 mt-1">
              已派送至 {Object.keys(dist).length} 個部門
            </div>
          </div>
          <div className="w-60 space-y-1.5">
            {(Object.keys(ROUTE_META) as Classification['route'][]).map((k) => {
              const count = dist[k] ?? 0;
              const pct = total ? (count / total) * 100 : 0;
              return (
                <div key={k} className="space-y-0.5">
                  <div className="flex justify-between items-center text-[10px] font-mono">
                    <span className="text-zinc-400">{ROUTE_META[k].label}</span>
                    <span className="text-zinc-200 font-semibold">{count}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                    <div
                      className={cn(
                        'h-full',
                        k === 'technical' && 'bg-red-500',
                        k === 'customer_service' && 'bg-blue-500',
                        k === 'marketing' && 'bg-teal-500',
                        k === 'legal' && 'bg-violet-500',
                        k === 'sales' && 'bg-amber-500',
                      )}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 工單明細 */}
      <section className="rounded-lg border border-zinc-800 bg-zinc-900/40">
        <div className="px-4 py-2.5 border-b border-zinc-800 flex items-center gap-2">
          <ArrowRightLeft className="w-3.5 h-3.5 text-zinc-400" />
          <h3 className="text-xs font-semibold text-zinc-300 tracking-wider uppercase">
            工單明細
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-[10px] font-mono text-zinc-500 uppercase tracking-wider bg-zinc-900/40">
                <th className="px-3 py-2 font-medium w-16">ID</th>
                <th className="px-3 py-2 font-medium">客訴內容</th>
                <th className="px-3 py-2 font-medium w-14">急迫</th>
                <th className="px-3 py-2 font-medium w-24">路由</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((t, i) => {
                const cls = classifications[t.id];
                return (
                  <tr
                    key={t.id}
                    className={cn(
                      'border-t border-zinc-800/60',
                      i % 2 === 0 ? 'bg-zinc-950/30' : 'bg-transparent',
                    )}
                  >
                    <td className="px-3 py-2 font-mono text-zinc-500">{t.id}</td>
                    <td className="px-3 py-2 text-zinc-300">{t.text}</td>
                    <td className="px-3 py-2">
                      {cls ? (
                        <span
                          className={cn(
                            'inline-block px-1.5 py-0.5 rounded border text-[10px] font-mono font-bold',
                            URG_CLS[cls.urgency],
                          )}
                        >
                          {URG_LABEL[cls.urgency]}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-3 py-2">
                      {cls ? (
                        <span
                          className={cn(
                            'inline-block px-1.5 py-0.5 rounded border text-[10px] font-mono font-semibold',
                            ROUTE_META[cls.route].cls,
                          )}
                        >
                          {ROUTE_META[cls.route].label}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
