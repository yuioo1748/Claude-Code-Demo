import { ShieldAlert, Lock, Gauge, FileText } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * microjet-E PII 偵測與脫敏 — 結構化結果視圖。
 * 驗收門檻：recall ≥ 95%。
 */

interface PiiStats {
  phone_tw?: number;
  email?: number;
  id_card_tw?: number;
  name_zh?: number;
  address_tw?: number;
  credit_card?: number;
}

interface MicrojetEResult {
  stats?: PiiStats;
  recall?: number;
  samples?: { redacted: string }[];
  approval_id?: string;
}

const KIND_LABEL: Record<keyof PiiStats, string> = {
  phone_tw: '電話',
  email: 'Email',
  id_card_tw: '身分證',
  name_zh: '姓名',
  address_tw: '地址',
  credit_card: '信用卡',
};

const THRESHOLD = 95;

export function MicrojetEResult({ result }: { result: MicrojetEResult }) {
  const stats = result.stats ?? {};
  const totalHits = Object.values(stats).reduce<number>((a, b) => a + (b ?? 0), 0);
  const recallPct = Math.round((result.recall ?? 0) * 100);
  const passed = recallPct >= THRESHOLD;

  return (
    <div className="space-y-3">
      {/* Hero */}
      <section
        className={cn(
          'rounded-lg border p-5 bg-gradient-to-br',
          passed
            ? 'border-emerald-500/40 from-emerald-500/10 via-zinc-900/50 to-zinc-900/50'
            : 'border-rose-500/40 from-rose-500/10 via-zinc-900/50 to-zinc-900/50',
        )}
      >
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-2 text-[10px] font-mono font-bold uppercase tracking-wider mb-1 text-rose-300">
              <ShieldAlert className="w-3 h-3" />
              資安門檻 · PII recall ≥ {THRESHOLD}%
            </div>
            <div className="text-xs text-zinc-400 mb-1">
              客服逐字稿 · 離線脫敏
            </div>
            <div className="text-3xl font-bold text-zinc-100 font-mono tabular-nums">
              偵測 {totalHits}{' '}
              <span className="text-base text-zinc-400 font-normal">筆 PII</span>
            </div>
            <div className="text-xs text-zinc-400 mt-1">
              離線環境雜湊，原始資料未外流
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            <GaugeDisplay value={recallPct} threshold={THRESHOLD} />
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border text-[11px] font-mono font-bold tracking-wider border-emerald-500/50 bg-emerald-500/10 text-emerald-300">
              <Lock className="w-3.5 h-3.5" />
              OFFLINE · AIR-GAPPED
            </div>
          </div>
        </div>
      </section>

      {/* PII 分布 */}
      <section className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-4">
        <div className="flex items-center gap-2 mb-3">
          <Gauge className="w-3.5 h-3.5 text-emerald-400" />
          <h3 className="text-xs font-semibold text-zinc-300 tracking-wider uppercase">
            PII 類別分布
          </h3>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
          {(Object.keys(KIND_LABEL) as (keyof PiiStats)[]).map((k) => {
            const count = stats[k] ?? 0;
            return (
              <div
                key={k}
                className={cn(
                  'rounded-md border p-3 text-center',
                  count > 0
                    ? 'border-emerald-500/40 bg-emerald-500/5'
                    : 'border-zinc-800 bg-zinc-900/30 opacity-60',
                )}
              >
                <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">
                  {KIND_LABEL[k]}
                </div>
                <div
                  className={cn(
                    'text-xl font-bold font-mono tabular-nums mt-0.5',
                    count > 0 ? 'text-emerald-300' : 'text-zinc-600',
                  )}
                >
                  {count}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 脫敏樣本 */}
      {result.samples && result.samples.length > 0 && (
        <section className="rounded-lg border border-zinc-800 bg-zinc-900/40">
          <div className="px-4 py-2.5 border-b border-zinc-800 flex items-center gap-2 flex-wrap">
            <FileText className="w-3.5 h-3.5 text-zinc-400" />
            <h3 className="text-xs font-semibold text-zinc-300 tracking-wider uppercase">
              脫敏樣本（可外傳）
            </h3>
            <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/40 px-1.5 py-0.5 rounded">
              NO PII · SHA-256
            </span>
          </div>
          <div className="p-4 space-y-2">
            {result.samples.slice(0, 5).map((s, i) => (
              <div
                key={i}
                className="text-[11px] font-mono text-zinc-300 bg-zinc-950/40 border border-zinc-800 rounded px-3 py-2 leading-relaxed whitespace-pre-wrap"
              >
                {s.redacted}
              </div>
            ))}
          </div>
        </section>
      )}

      {result.approval_id && (
        <div className="rounded-md border border-amber-500/50 bg-amber-500/5 px-3 py-2 flex items-center gap-2 text-xs">
          <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
          <span className="text-amber-300 font-mono">
            寫入 BigQuery 需備查：{result.approval_id}
          </span>
        </div>
      )}
    </div>
  );
}

function GaugeDisplay({ value, threshold }: { value: number; threshold: number }) {
  const passed = value >= threshold;
  return (
    <div className="flex items-center gap-3">
      <div className="text-right">
        <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">
          PII Recall
        </div>
        <div
          className={cn(
            'text-2xl font-bold font-mono tabular-nums',
            passed ? 'text-emerald-300' : 'text-rose-300',
          )}
        >
          {value}%
        </div>
      </div>
      <div className="relative w-32 h-3 rounded-full bg-zinc-800 overflow-hidden">
        <div
          className={cn(
            'absolute inset-y-0 left-0',
            passed ? 'bg-emerald-500' : 'bg-rose-500',
          )}
          style={{ width: `${Math.min(100, value)}%` }}
        />
        {/* threshold line */}
        <div
          className="absolute inset-y-0 w-0.5 bg-amber-400"
          style={{ left: `${threshold}%` }}
          title={`門檻 ${threshold}%`}
        />
      </div>
    </div>
  );
}
