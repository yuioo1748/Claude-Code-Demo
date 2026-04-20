import { HeartPulse, TrendingUp, MessagesSquare } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * microjet-D 回饋分析 — 結構化結果視圖。
 * 顯示 NPS 近似值、情感分布、逐筆問卷。
 */

interface FeedbackItem { id: string; text: string; }

interface Classification {
  sentiment: 'positive' | 'neutral' | 'negative';
  urgency: 'high' | 'medium' | 'low';
  route: string;
  confidence: number;
  reasons?: string[];
}

interface MicrojetDResult {
  classifications?: Record<string, Classification>;
  distribution?: { positive?: number; neutral?: number; negative?: number };
  npsApprox?: number;
  insight?: string;
  feedback?: FeedbackItem[];
}

export function MicrojetDResult({ result }: { result: MicrojetDResult }) {
  const dist = {
    positive: result.distribution?.positive ?? 0,
    neutral: result.distribution?.neutral ?? 0,
    negative: result.distribution?.negative ?? 0,
  };
  const total = dist.positive + dist.neutral + dist.negative;
  const nps = result.npsApprox ?? 0;
  const feedback = result.feedback ?? [];
  const classifications = result.classifications ?? {};

  return (
    <div className="space-y-3">
      {/* Hero */}
      <section className="rounded-lg border border-teal-500/40 bg-gradient-to-br from-teal-500/10 via-zinc-900/50 to-zinc-900/50 p-5">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-2 text-[10px] font-mono font-bold text-teal-300 uppercase tracking-wider mb-1">
              <HeartPulse className="w-3 h-3" />
              客戶回饋趨勢分析
            </div>
            <div className="text-xs text-zinc-400 mb-1">
              {total} 筆問卷 · 情感分類完成
            </div>
            <div className="text-3xl font-bold font-mono tabular-nums">
              <span
                className={cn(
                  nps > 0 ? 'text-emerald-300' : nps < 0 ? 'text-rose-300' : 'text-zinc-200',
                )}
              >
                NPS ≈ {nps > 0 ? '+' : ''}
                {nps}
              </span>
            </div>
            <div className="text-[11px] text-zinc-500 font-mono mt-1">
              (promoters − detractors) / total × 100
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <StackedBar
              positive={dist.positive}
              neutral={dist.neutral}
              negative={dist.negative}
            />
          </div>
        </div>
      </section>

      {/* 情感分布卡片 */}
      <section className="grid grid-cols-3 gap-3">
        <DistCard label="正面 Promoter" count={dist.positive} total={total} cls="emerald" />
        <DistCard label="中性 Passive" count={dist.neutral} total={total} cls="zinc" />
        <DistCard label="負面 Detractor" count={dist.negative} total={total} cls="rose" />
      </section>

      {/* 逐筆問卷表 */}
      <section className="rounded-lg border border-zinc-800 bg-zinc-900/40">
        <div className="px-4 py-2.5 border-b border-zinc-800 flex items-center gap-2">
          <MessagesSquare className="w-3.5 h-3.5 text-zinc-400" />
          <h3 className="text-xs font-semibold text-zinc-300 tracking-wider uppercase">
            問卷明細
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-[10px] font-mono text-zinc-500 uppercase tracking-wider bg-zinc-900/40">
                <th className="px-3 py-2 font-medium w-16">ID</th>
                <th className="px-3 py-2 font-medium">內容</th>
                <th className="px-3 py-2 font-medium w-20">情感</th>
              </tr>
            </thead>
            <tbody>
              {feedback.map((f, i) => {
                const cls = classifications[f.id];
                return (
                  <tr
                    key={f.id}
                    className={cn(
                      'border-t border-zinc-800/60',
                      i % 2 === 0 ? 'bg-zinc-950/30' : 'bg-transparent',
                    )}
                  >
                    <td className="px-3 py-2 font-mono text-zinc-500">{f.id}</td>
                    <td className="px-3 py-2 text-zinc-300">{f.text}</td>
                    <td className="px-3 py-2">
                      {cls ? (
                        <SentimentBadge sentiment={cls.sentiment} />
                      ) : (
                        <span className="text-zinc-600">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Insight */}
      {result.insight && (
        <section className="rounded-lg border border-violet-500/30 bg-violet-500/5 p-4">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="w-3.5 h-3.5 text-violet-400" />
            <h3 className="text-xs font-semibold text-violet-300 tracking-wider uppercase">
              Agent 週趨勢摘要
            </h3>
          </div>
          <div className="text-xs text-zinc-200 leading-relaxed whitespace-pre-wrap">
            {result.insight}
          </div>
        </section>
      )}
    </div>
  );
}

function StackedBar({
  positive,
  neutral,
  negative,
}: {
  positive: number;
  neutral: number;
  negative: number;
}) {
  const total = positive + neutral + negative || 1;
  const pPct = (positive / total) * 100;
  const nPct = (neutral / total) * 100;
  const negPct = (negative / total) * 100;
  return (
    <div className="w-64">
      <div className="flex items-center h-3 rounded-full overflow-hidden bg-zinc-800">
        <div className="h-full bg-emerald-500" style={{ width: `${pPct}%` }} />
        <div className="h-full bg-zinc-500" style={{ width: `${nPct}%` }} />
        <div className="h-full bg-rose-500" style={{ width: `${negPct}%` }} />
      </div>
      <div className="flex items-center justify-between text-[10px] font-mono mt-1">
        <span className="text-emerald-400">正 {positive}</span>
        <span className="text-zinc-500">中 {neutral}</span>
        <span className="text-rose-400">負 {negative}</span>
      </div>
    </div>
  );
}

function DistCard({
  label,
  count,
  total,
  cls,
}: {
  label: string;
  count: number;
  total: number;
  cls: 'emerald' | 'zinc' | 'rose';
}) {
  const pct = total ? Math.round((count / total) * 100) : 0;
  const styles = {
    emerald: 'border-emerald-500/40 bg-emerald-500/5 text-emerald-300',
    zinc: 'border-zinc-700 bg-zinc-900/40 text-zinc-300',
    rose: 'border-rose-500/40 bg-rose-500/5 text-rose-300',
  }[cls];
  return (
    <div className={cn('rounded-md border p-3', styles)}>
      <div className="text-[10px] font-mono uppercase tracking-wider opacity-70">
        {label}
      </div>
      <div className="text-2xl font-bold font-mono tabular-nums mt-0.5">
        {count}
        <span className="text-xs opacity-70"> / {total}</span>
      </div>
      <div className="text-[10px] font-mono opacity-70">{pct}%</div>
    </div>
  );
}

function SentimentBadge({ sentiment }: { sentiment: 'positive' | 'neutral' | 'negative' }) {
  const map = {
    positive: { label: '正面', cls: 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300' },
    neutral: { label: '中性', cls: 'border-zinc-600 bg-zinc-800 text-zinc-300' },
    negative: { label: '負面', cls: 'border-rose-500/50 bg-rose-500/10 text-rose-300' },
  }[sentiment];
  return (
    <span
      className={cn(
        'inline-block px-1.5 py-0.5 rounded border text-[10px] font-mono font-semibold',
        map.cls,
      )}
    >
      {map.label}
    </span>
  );
}
