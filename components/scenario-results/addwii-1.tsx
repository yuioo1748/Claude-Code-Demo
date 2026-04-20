import { BookOpen, Sparkles, Wind } from 'lucide-react';
import { cn } from '@/lib/utils';
import { fmtTWD } from '@/lib/calc';

interface AddwiiModel {
  model: string;
  cadr: number;
  applicableAreaPing: [number, number];
  features: string[];
  priceTWD: number;
  filterLifeMonths: number;
  warrantyYears: number;
  noiseLevelDb: number;
  quietMode: boolean;
}

interface Addwii1Result {
  recommendation?: {
    primary: AddwiiModel;
    alternative: AddwiiModel | null;
    reasons: string[];
    requirePing: number;
    pm25Level: number;
  };
  reply?: string;
}

export function Addwii1Result({ result }: { result: Addwii1Result }) {
  const rec = result.recommendation;
  if (!rec) return null;

  return (
    <div className="space-y-3">
      {/* Hero */}
      <section className="rounded-lg border border-blue-500/40 bg-gradient-to-br from-blue-500/10 via-zinc-900/50 to-zinc-900/50 p-5">
        <div className="flex items-start gap-4">
          <div className="w-14 h-14 rounded-lg bg-blue-500/20 border border-blue-500/50 flex items-center justify-center shrink-0">
            <Wind className="w-7 h-7 text-blue-300" />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 text-[10px] font-mono font-bold text-blue-300 uppercase tracking-wider mb-1">
              <BookOpen className="w-3 h-3" />
              產品知識 RAG · 推薦結果
            </div>
            <div className="text-xs text-zinc-400 mb-1">
              需求：{rec.requirePing} 坪 · PM2.5 {rec.pm25Level} μg/m³
            </div>
            <div className="text-2xl font-bold text-zinc-100 font-mono">
              {rec.primary.model}
              <span className="text-base text-blue-300 ml-2">
                CADR {rec.primary.cadr}
              </span>
            </div>
            <div className="text-xs text-zinc-400 mt-1">
              {fmtTWD(rec.primary.priceTWD)} · 適用 {rec.primary.applicableAreaPing[0]}–
              {rec.primary.applicableAreaPing[1]} 坪
            </div>
          </div>
        </div>
      </section>

      {/* 規格 vs 備案 */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <ModelCard model={rec.primary} primary />
        {rec.alternative ? (
          <ModelCard model={rec.alternative} />
        ) : (
          <div className="rounded-lg border border-zinc-800 bg-zinc-900/30 p-4 flex items-center justify-center text-xs text-zinc-500 font-mono">
            主推已涵蓋所有需求，暫無備案
          </div>
        )}
      </section>

      {/* 推薦理由 */}
      <section className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-4">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
          <h3 className="text-xs font-semibold text-emerald-300 tracking-wider uppercase">
            推薦理由
          </h3>
        </div>
        <ul className="space-y-1">
          {rec.reasons.map((r, i) => (
            <li key={i} className="flex items-start gap-2 text-xs text-zinc-300">
              <span className="text-emerald-400 mt-0.5">•</span>
              <span>{r}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Agent 回覆 */}
      {result.reply && (
        <section className="rounded-lg border border-zinc-800 bg-zinc-900/40">
          <div className="px-4 py-2.5 border-b border-zinc-800">
            <h3 className="text-xs font-semibold text-zinc-300 tracking-wider uppercase">
              Agent 回覆（給客戶）
            </h3>
          </div>
          <div className="p-4 text-xs text-zinc-200 leading-relaxed whitespace-pre-wrap">
            {result.reply}
          </div>
        </section>
      )}
    </div>
  );
}

function ModelCard({ model, primary = false }: { model: AddwiiModel; primary?: boolean }) {
  return (
    <div
      className={cn(
        'rounded-lg border p-4',
        primary
          ? 'border-blue-500/50 bg-blue-500/5 ring-1 ring-blue-500/20'
          : 'border-zinc-800 bg-zinc-900/40',
      )}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="text-base font-bold text-zinc-100 font-mono">
          {model.model}
        </div>
        {primary && (
          <span className="text-[10px] font-mono font-bold bg-blue-500/20 text-blue-300 border border-blue-500/50 px-2 py-0.5 rounded">
            主推
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
        <Stat label="CADR" value={`${model.cadr} m³/h`} />
        <Stat
          label="適用坪數"
          value={`${model.applicableAreaPing[0]}–${model.applicableAreaPing[1]} 坪`}
        />
        <Stat label="噪音" value={`${model.noiseLevelDb} dB`} />
        <Stat label="保固" value={`${model.warrantyYears} 年`} />
        <Stat label="濾網" value={`${model.filterLifeMonths} 個月`} />
        <Stat label="單價" value={fmtTWD(model.priceTWD)} emph />
      </div>

      <div className="mt-3">
        <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider mb-1">
          特色
        </div>
        <div className="flex flex-wrap gap-1">
          {model.features.map((f) => (
            <span
              key={f}
              className="text-[10px] font-mono px-1.5 py-0.5 rounded border border-zinc-700 bg-zinc-800/60 text-zinc-300"
            >
              {f}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, emph = false }: { label: string; value: string; emph?: boolean }) {
  return (
    <div>
      <div className="text-[9px] text-zinc-500 uppercase tracking-wider">{label}</div>
      <div className={cn('mt-0.5', emph ? 'text-blue-300 font-bold' : 'text-zinc-200')}>
        {value}
      </div>
    </div>
  );
}
