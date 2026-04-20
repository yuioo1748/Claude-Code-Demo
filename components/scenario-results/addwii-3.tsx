import { FileText, Wallet, CheckCircle2, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { fmtTWD, type ProposalCalc } from '@/lib/calc';

interface Plan {
  model: string | null;
  calc: ProposalCalc;
}

interface Addwii3Result {
  plans?: { A?: Plan; B?: Plan };
  recommended?: 'A' | 'B';
  budget?: number;
  approval_id?: string;
}

export function Addwii3Result({ result }: { result: Addwii3Result }) {
  const { plans, recommended, budget = 0 } = result;
  if (!plans?.A || !plans?.B) return null;

  const pickedKey = recommended ?? 'A';
  const picked = plans[pickedKey];

  return (
    <div className="space-y-3">
      {/* Hero */}
      <section className="rounded-lg border border-amber-500/40 bg-gradient-to-br from-amber-500/10 via-zinc-900/50 to-zinc-900/50 p-5">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-2 text-[10px] font-mono font-bold text-amber-300 uppercase tracking-wider mb-1">
              <FileText className="w-3 h-3" />
              B2B 提案 · 雙方案比較
            </div>
            <div className="text-xs text-zinc-400 mb-1">
              客戶預算 {fmtTWD(budget)} · 方案 A / B 計算完成
            </div>
            <div className="text-3xl font-bold text-zinc-100 font-mono tabular-nums">
              {fmtTWD(picked?.calc.grandTotal ?? 0)}
            </div>
            <div className="text-xs text-zinc-400 mt-1">
              推薦方案{' '}
              <span className="text-amber-300 font-bold">{pickedKey}</span>{' '}
              · 含稅
            </div>
          </div>

          <BudgetGauge
            used={picked?.calc.grandTotal ?? 0}
            budget={budget}
          />
        </div>
      </section>

      {/* 雙方案比較表 */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <PlanCard plan={plans.A} label="A" recommended={pickedKey === 'A'} budget={budget} />
        <PlanCard plan={plans.B} label="B" recommended={pickedKey === 'B'} budget={budget} />
      </section>

      {result.approval_id && (
        <div className="rounded-md border border-amber-500/50 bg-amber-500/5 px-3 py-2 flex items-center gap-2 text-xs">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
          <span className="text-amber-300 font-mono">
            金額超過自動核准門檻：{result.approval_id}
          </span>
        </div>
      )}
    </div>
  );
}

function PlanCard({
  plan,
  label,
  recommended,
  budget,
}: {
  plan: Plan;
  label: string;
  recommended: boolean;
  budget: number;
}) {
  if (!plan) return null;
  const c = plan.calc;
  const withinBudget = c.grandTotal <= budget;
  return (
    <div
      className={cn(
        'rounded-lg border p-4',
        recommended
          ? 'border-emerald-500/50 bg-emerald-500/5 ring-1 ring-emerald-500/20'
          : 'border-zinc-800 bg-zinc-900/40',
      )}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div
            className={cn(
              'w-7 h-7 rounded-md flex items-center justify-center font-bold text-sm',
              recommended
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50'
                : 'bg-zinc-800 text-zinc-300',
            )}
          >
            {label}
          </div>
          <div>
            <div className="text-sm font-semibold text-zinc-100">
              {plan.model ?? '—'} × {c.input.quantity}
            </div>
            <div className="text-[10px] font-mono text-zinc-500">
              折扣 {c.input.discountPct}% · 稅 {c.input.taxRatePct}%
            </div>
          </div>
        </div>
        {recommended && (
          <span className="text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/50 px-2 py-0.5 rounded">
            推薦
          </span>
        )}
      </div>

      <div className="space-y-1 text-xs font-mono">
        <Row label="未稅小計" value={fmtTWD(c.grossUntaxed)} />
        <Row label={`折扣 (−${c.input.discountPct}%)`} value={`− ${fmtTWD(c.discountAmount)}`} tone="rose" />
        <Row label="未稅淨額" value={fmtTWD(c.netUntaxed)} />
        <Row label={`稅 (+${c.input.taxRatePct}%)`} value={`+ ${fmtTWD(c.taxAmount)}`} tone="amber" />
        <Row label="含稅總計" value={fmtTWD(c.grandTotal)} strong tone="emerald" />
        <Row
          label={`3 年 TCO`}
          value={fmtTWD(c.tcoTotal)}
          strong
          tone="violet"
        />
      </div>

      <div
        className={cn(
          'mt-3 text-[11px] font-mono flex items-center gap-1.5 px-2 py-1 rounded border',
          withinBudget
            ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
            : 'border-rose-500/40 bg-rose-500/10 text-rose-300',
        )}
      >
        {withinBudget ? (
          <CheckCircle2 className="w-3 h-3" />
        ) : (
          <AlertTriangle className="w-3 h-3" />
        )}
        {withinBudget
          ? `落於預算 ${fmtTWD(budget)} 內`
          : `超出預算 ${fmtTWD(c.grandTotal - budget)}`}
      </div>
    </div>
  );
}

function Row({
  label,
  value,
  tone = 'zinc',
  strong = false,
}: {
  label: string;
  value: string;
  tone?: 'zinc' | 'emerald' | 'amber' | 'rose' | 'violet';
  strong?: boolean;
}) {
  const toneCls = {
    zinc: 'text-zinc-200',
    emerald: 'text-emerald-300',
    amber: 'text-amber-300',
    rose: 'text-rose-300',
    violet: 'text-violet-300',
  }[tone];
  return (
    <div className="flex items-center justify-between border-b border-zinc-800/40 py-1">
      <span className="text-zinc-500">{label}</span>
      <span className={cn('tabular-nums', strong && 'font-bold', toneCls)}>
        {value}
      </span>
    </div>
  );
}

function BudgetGauge({ used, budget }: { used: number; budget: number }) {
  const pct = budget ? Math.min(100, Math.round((used / budget) * 100)) : 0;
  const within = used <= budget;
  return (
    <div className="w-52">
      <div className="flex items-center gap-1.5 text-[10px] font-mono text-zinc-500 mb-1">
        <Wallet className="w-3 h-3" />
        預算使用率
      </div>
      <div className="h-2 rounded-full bg-zinc-800 overflow-hidden">
        <div
          className={cn('h-full', within ? 'bg-emerald-500' : 'bg-rose-500')}
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="flex justify-between text-[10px] font-mono mt-1">
        <span className="text-zinc-400">{fmtTWD(used)}</span>
        <span className="text-zinc-500">/ {fmtTWD(budget)}</span>
      </div>
    </div>
  );
}
