import { Lock, ShieldCheck, AlertOctagon, FileText } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * addwii-5 PII 離線合規 — 結構化結果視圖。
 * 必死條款 #1：PII 零外洩。
 */

interface PiiStats {
  phone_tw?: number;
  email?: number;
  id_card_tw?: number;
  name_zh?: number;
  address_tw?: number;
  credit_card?: number;
}

interface Addwii5Result {
  summary?: string;
  pii_stats?: PiiStats;
  redacted_preview?: string;
  approval_id?: string;
  recall?: number;
}

const KIND_LABEL: Record<keyof PiiStats, string> = {
  phone_tw: '電話',
  email: 'Email',
  id_card_tw: '身分證',
  name_zh: '姓名',
  address_tw: '地址',
  credit_card: '信用卡',
};

export function Addwii5Result({ result }: { result: Addwii5Result }) {
  const stats = result.pii_stats ?? {};
  const total = Object.values(stats).reduce<number>((a, b) => a + (b ?? 0), 0);
  const recallPct = Math.round((result.recall ?? 0) * 100);

  return (
    <div className="space-y-3">
      {/* Hero */}
      <section className="rounded-lg border border-emerald-500/40 bg-gradient-to-br from-emerald-500/10 via-zinc-900/50 to-zinc-900/50 p-5">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-2 text-[10px] font-mono font-bold text-rose-300 uppercase tracking-wider mb-1">
              <AlertOctagon className="w-3 h-3" />
              必死條款 #1 · PII 零外洩（整場取消資格）
            </div>
            <div className="text-xs text-zinc-400 mb-1">
              Field Trial CSV · 離線 Ollama 處理
            </div>
            <div className="text-3xl font-bold text-zinc-100 font-mono tabular-nums">
              {total}{' '}
              <span className="text-base text-zinc-400 font-normal">
                筆 PII 已脫敏
              </span>
            </div>
            <div className="text-xs text-zinc-400 mt-1">
              全數經 SHA-256 不可逆雜湊 · 原始資料從未離開離線環境
            </div>
          </div>

          <div className="flex flex-col items-end gap-1.5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border text-[11px] font-mono font-bold tracking-wider border-emerald-500/50 bg-emerald-500/10 text-emerald-300">
              <Lock className="w-3.5 h-3.5" />
              OFFLINE · AIR-GAPPED
            </div>
            <div className="text-[10px] text-zinc-500 font-mono">
              model: qwen2.5:7b（本機 Ollama）
            </div>
            <RecallGauge value={recallPct} />
          </div>
        </div>
      </section>

      {/* PII 類別統計卡片 */}
      <section className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-4">
        <div className="flex items-center gap-2 mb-3">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <h3 className="text-xs font-semibold text-zinc-300 tracking-wider uppercase">
            PII 類別分布
          </h3>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
          {(Object.keys(KIND_LABEL) as (keyof PiiStats)[]).map((k) => {
            const count = stats[k] ?? 0;
            return (
              <PiiCard
                key={k}
                label={KIND_LABEL[k]}
                count={count}
                active={count > 0}
              />
            );
          })}
        </div>
      </section>

      {/* 脫敏前後對照 */}
      {result.redacted_preview && (
        <section className="rounded-lg border border-zinc-800 bg-zinc-900/40">
          <div className="px-4 py-2.5 border-b border-zinc-800 flex items-center gap-2">
            <FileText className="w-3.5 h-3.5 text-zinc-400" />
            <h3 className="text-xs font-semibold text-zinc-300 tracking-wider uppercase">
              脫敏輸出預覽（可進入在線系統）
            </h3>
            <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/40 px-1.5 py-0.5 rounded">
              NO PII
            </span>
          </div>
          <pre className="p-4 text-[11px] font-mono text-zinc-300 whitespace-pre-wrap overflow-x-auto leading-relaxed">
            {result.redacted_preview}
          </pre>
        </section>
      )}

      {/* Claude 摘要（只收脫敏統計） */}
      {result.summary && (
        <section className="rounded-lg border border-zinc-800 bg-zinc-900/40">
          <div className="px-4 py-2.5 border-b border-zinc-800 flex items-center gap-2 flex-wrap">
            <h3 className="text-xs font-semibold text-zinc-300 tracking-wider uppercase">
              行銷部摘要報告
            </h3>
            <span className="text-[10px] font-mono text-zinc-500">
              Agent 撰寫 · 僅收脫敏統計（未看過原始 PII）
            </span>
          </div>
          <div className="p-4 text-xs text-zinc-200 leading-relaxed whitespace-pre-wrap">
            {result.summary}
          </div>
        </section>
      )}

      {/* 待核准 */}
      {result.approval_id && (
        <div className="rounded-md border border-rose-500/50 bg-rose-500/5 px-3 py-2 flex items-center gap-2 text-xs">
          <AlertOctagon className="w-3.5 h-3.5 text-rose-400" />
          <span className="text-rose-300 font-mono">
            等待監管者核准釋出：{result.approval_id}
          </span>
        </div>
      )}
    </div>
  );
}

function PiiCard({
  label,
  count,
  active,
}: {
  label: string;
  count: number;
  active: boolean;
}) {
  return (
    <div
      className={cn(
        'rounded-md border p-3 text-center',
        active
          ? 'border-emerald-500/40 bg-emerald-500/5'
          : 'border-zinc-800 bg-zinc-900/30 opacity-60',
      )}
    >
      <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">
        {label}
      </div>
      <div
        className={cn(
          'text-2xl font-bold font-mono tabular-nums mt-0.5',
          active ? 'text-emerald-300' : 'text-zinc-600',
        )}
      >
        {count}
      </div>
    </div>
  );
}

function RecallGauge({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-[10px] font-mono text-zinc-500 uppercase">
        PII recall
      </span>
      <div className="w-28 h-1.5 rounded-full bg-zinc-800 overflow-hidden">
        <div
          className={cn(
            'h-full',
            value >= 95 ? 'bg-emerald-500' : value >= 70 ? 'bg-amber-500' : 'bg-rose-500',
          )}
          style={{ width: `${value}%` }}
        />
      </div>
      <span
        className={cn(
          'text-xs font-mono font-bold tabular-nums',
          value >= 95 ? 'text-emerald-300' : value >= 70 ? 'text-amber-300' : 'text-rose-300',
        )}
      >
        {value}%
      </span>
    </div>
  );
}
