import { AlertOctagon, HeartPulse, MessageSquare, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * addwii-2 客戶回饋自動分析 — 結構化結果視圖。
 * 從 result.customers + result.classifications 組裝表格。
 */

type Sentiment = 'negative' | 'neutral' | 'positive';
type Urgency = 'high' | 'medium' | 'low';
type Route =
  | 'technical'
  | 'customer_service'
  | 'marketing'
  | 'legal'
  | 'sales';

interface Classification {
  sentiment: Sentiment;
  urgency: Urgency;
  route: Route;
  confidence: number;
  reasons: string[];
}

interface CustomerRow {
  id: string;
  displayName: string;
  channel: string;
  classification: Classification;
  pii_hits: number;
}

interface Addwii2Result {
  summary?: string;
  pii_masked_count?: number;
  classifications?: Record<string, Classification>;
  customers?: CustomerRow[];
}

// ========== 色彩配置 ==========
const SENT_STYLE: Record<Sentiment, { label: string; cls: string }> = {
  negative: {
    label: '負面',
    cls: 'border-rose-500/50 bg-rose-500/10 text-rose-300',
  },
  neutral: {
    label: '中性',
    cls: 'border-zinc-600 bg-zinc-800 text-zinc-300',
  },
  positive: {
    label: '正面',
    cls: 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300',
  },
};

const URG_STYLE: Record<Urgency, { label: string; cls: string }> = {
  high: { label: 'P0 · 高', cls: 'border-rose-500/50 bg-rose-500/10 text-rose-300' },
  medium: { label: 'P1 · 中', cls: 'border-amber-500/50 bg-amber-500/10 text-amber-300' },
  low: { label: 'P2 · 低', cls: 'border-zinc-600 bg-zinc-800 text-zinc-300' },
};

const ROUTE_LABEL: Record<Route, string> = {
  technical: '技術支援',
  customer_service: '客服中心',
  marketing: '行銷部',
  legal: '法遵部',
  sales: '業務',
};

const ROUTE_CLS: Record<Route, string> = {
  technical: 'text-red-300 border-red-500/50 bg-red-500/10',
  customer_service: 'text-blue-300 border-blue-500/50 bg-blue-500/10',
  marketing: 'text-teal-300 border-teal-500/50 bg-teal-500/10',
  legal: 'text-violet-300 border-violet-500/50 bg-violet-500/10',
  sales: 'text-amber-300 border-amber-500/50 bg-amber-500/10',
};

export function Addwii2Result({ result }: { result: Addwii2Result }) {
  const customers = result.customers ?? [];
  const classifications = result.classifications ?? {};
  const piiCount = result.pii_masked_count ?? 0;
  const summary = result.summary ?? '';

  const dist = { positive: 0, neutral: 0, negative: 0 };
  for (const id of Object.keys(classifications)) {
    dist[classifications[id].sentiment]++;
  }

  return (
    <section className="rounded-lg border border-emerald-500/30 bg-emerald-500/5">
      {/* 頂部 summary chip */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-emerald-500/20 flex-wrap">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300 uppercase tracking-wider">
          <HeartPulse className="w-3.5 h-3.5" />
          情感分析結果
        </div>
        <div className="flex items-center gap-2 text-[11px] font-mono">
          <Chip label="正面" count={dist.positive} cls={SENT_STYLE.positive.cls} />
          <Chip label="中性" count={dist.neutral} cls={SENT_STYLE.neutral.cls} />
          <Chip label="負面" count={dist.negative} cls={SENT_STYLE.negative.cls} />
          <span
            className={cn(
              'inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] font-mono',
              'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
            )}
          >
            <ShieldCheck className="w-3 h-3" />
            {piiCount} 筆 PII 已脫敏
          </span>
        </div>
      </div>

      {/* 表格 */}
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="text-left text-[10px] font-mono text-zinc-500 uppercase tracking-wider bg-zinc-900/40">
              <th className="px-3 py-2 font-medium">#</th>
              <th className="px-3 py-2 font-medium">客戶 (已遮蔽)</th>
              <th className="px-3 py-2 font-medium">通路</th>
              <th className="px-3 py-2 font-medium">情感</th>
              <th className="px-3 py-2 font-medium">急迫度</th>
              <th className="px-3 py-2 font-medium">工單路由</th>
              <th className="px-3 py-2 font-medium">PII</th>
              <th className="px-3 py-2 font-medium">信心</th>
            </tr>
          </thead>
          <tbody>
            {customers.map((c, i) => {
              const cls = c.classification;
              return (
                <tr
                  key={c.id}
                  className={cn(
                    'border-t border-zinc-800/60',
                    i % 2 === 0 ? 'bg-zinc-950/30' : 'bg-transparent',
                  )}
                >
                  <td className="px-3 py-2 font-mono text-zinc-500">
                    {c.id}
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-1.5">
                      <span className="text-zinc-200 font-medium">
                        {c.displayName}
                      </span>
                    </div>
                  </td>
                  <td className="px-3 py-2 text-zinc-400">
                    <span className="inline-flex items-center gap-1">
                      <MessageSquare className="w-3 h-3" />
                      {c.channel}
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    <Badge
                      label={SENT_STYLE[cls.sentiment].label}
                      cls={SENT_STYLE[cls.sentiment].cls}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <Badge
                      label={URG_STYLE[cls.urgency].label}
                      cls={URG_STYLE[cls.urgency].cls}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <Badge
                      label={ROUTE_LABEL[cls.route]}
                      cls={ROUTE_CLS[cls.route]}
                    />
                  </td>
                  <td className="px-3 py-2 font-mono text-[11px]">
                    {c.pii_hits > 0 ? (
                      <span className="text-rose-300 inline-flex items-center gap-1">
                        <AlertOctagon className="w-3 h-3" />
                        {c.pii_hits}
                      </span>
                    ) : (
                      <span className="text-zinc-600">—</span>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <ConfidenceBar value={cls.confidence} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* 分類原因（展開式） */}
      {customers.length > 0 && (
        <div className="px-4 py-3 border-t border-zinc-800 space-y-1.5">
          <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider mb-1">
            分類依據
          </div>
          {customers.map((c) => (
            <div key={c.id} className="text-[11px] font-mono text-zinc-400">
              <span className="text-zinc-500">{c.id}</span>
              {' → '}
              <span className="text-zinc-300">
                {c.classification.reasons.length > 0
                  ? c.classification.reasons.join('；')
                  : '（無明顯關鍵字）'}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* 摘要報告 */}
      {summary && (
        <div className="px-4 py-3 border-t border-zinc-800 bg-zinc-900/40">
          <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider mb-1.5">
            主管摘要報告
          </div>
          <p className="text-xs text-zinc-200 leading-relaxed whitespace-pre-wrap">
            {summary}
          </p>
        </div>
      )}
    </section>
  );
}

function Chip({ label, count, cls }: { label: string; count: number; cls: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2 py-0.5 rounded border font-mono text-[11px]',
        cls,
      )}
    >
      {label} <b className="font-semibold">{count}</b>
    </span>
  );
}

function Badge({ label, cls }: { label: string; cls: string }) {
  return (
    <span
      className={cn(
        'inline-block px-1.5 py-0.5 rounded border text-[10px] font-mono font-semibold tracking-wider',
        cls,
      )}
    >
      {label}
    </span>
  );
}

function ConfidenceBar({ value }: { value: number }) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <div className="flex items-center gap-2 w-20">
      <div className="flex-1 h-1.5 rounded-full bg-zinc-800 overflow-hidden">
        <div
          className={cn(
            'h-full',
            pct >= 70 ? 'bg-emerald-500' : pct >= 40 ? 'bg-amber-500' : 'bg-rose-500',
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-[10px] font-mono text-zinc-400 tabular-nums">{pct}%</span>
    </div>
  );
}
