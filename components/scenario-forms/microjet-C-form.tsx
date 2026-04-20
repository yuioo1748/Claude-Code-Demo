'use client';

import { useMemo, useState } from 'react';
import { Calculator, Loader2, Play, RotateCcw } from 'lucide-react';
import { MicrojetCResult } from '@/components/scenario-results/microjet-C';
import { calcProposal, fmtTWD, type ProposalInput } from '@/lib/calc';
import { cn } from '@/lib/utils';

const DEFAULTS: ProposalInput = {
  unitPriceTWD: 28500,
  quantity: 15,
  discountPct: 12,
  taxRatePct: 5,
  inkCartridgePriceTWD: 1800,
  inkUsagePerMonth: 2,
  annualMaintenanceTWD: 36000,
  tcoYears: 3,
};

/**
 * microjet-C 提案參數輸入表單。
 * - 改 input 即時重算（前端呼叫 lib/calc.ts，與 server 同一個函數）
 * - 按「Run Agent」送 POST /api/tasks/task-microjet-C/run 附帶參數，
 *   讓 Agent workflow 重新跑並產生新的敘述
 */
export function MicrojetCForm({ taskId }: { taskId: string }) {
  const [input, setInput] = useState<ProposalInput>(DEFAULTS);
  const [running, setRunning] = useState(false);

  // 即時計算（純函式，沒有 side effect）
  const calc = useMemo(() => calcProposal(input), [input]);

  const update = <K extends keyof ProposalInput>(key: K, value: number) => {
    if (!Number.isFinite(value) || value < 0) return;
    setInput((prev) => ({ ...prev, [key]: value }));
  };

  const reset = () => setInput(DEFAULTS);

  const submit = async () => {
    setRunning(true);
    try {
      await fetch(`/api/tasks/${taskId}/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input }),
      });
    } finally {
      setTimeout(() => setRunning(false), 800);
    }
  };

  const livePreview = {
    calc,
    narrative: '（即時預覽 · 按 Run Agent 後會由 Agent 重寫敘述）',
    approval_id: '',
  };

  return (
    <div className="space-y-3">
      {/* 表單 */}
      <section className="rounded-lg border border-amber-500/40 bg-amber-500/5 p-4">
        <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Calculator className="w-3.5 h-3.5 text-amber-400" />
            <h3 className="text-xs font-semibold text-amber-300 tracking-wider uppercase">
              提案參數 · 即時重算
            </h3>
            <span className="text-[10px] font-mono text-zinc-500">
              邊改邊算（lib/calc.ts · 整數運算）
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={reset}
              className="inline-flex items-center gap-1 text-[11px] px-2 py-1 rounded border border-zinc-700 bg-zinc-900 text-zinc-400 hover:bg-zinc-800"
            >
              <RotateCcw className="w-3 h-3" />
              重設預設
            </button>
            <button
              onClick={submit}
              disabled={running}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1 rounded text-[12px] font-semibold',
                'bg-gradient-to-br from-amber-500 to-rose-500 text-white',
                'hover:from-amber-400 hover:to-rose-400 transition-colors',
                'disabled:opacity-40 disabled:cursor-not-allowed',
              )}
            >
              {running ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
              送 Agent 重跑 + 產生敘述
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <FieldNumber
            label="每台單價"
            value={input.unitPriceTWD}
            onChange={(v) => update('unitPriceTWD', v)}
            suffix="元"
          />
          <FieldNumber
            label="數量"
            value={input.quantity}
            onChange={(v) => update('quantity', v)}
            suffix="台"
            step={1}
          />
          <FieldNumber
            label="合約折扣"
            value={input.discountPct}
            onChange={(v) => update('discountPct', v)}
            suffix="%"
            max={100}
          />
          <FieldNumber
            label="營業稅"
            value={input.taxRatePct}
            onChange={(v) => update('taxRatePct', v)}
            suffix="%"
            max={100}
          />
          <FieldNumber
            label="墨水匣單價"
            value={input.inkCartridgePriceTWD}
            onChange={(v) => update('inkCartridgePriceTWD', v)}
            suffix="元"
          />
          <FieldNumber
            label="墨水月用量"
            value={input.inkUsagePerMonth}
            onChange={(v) => update('inkUsagePerMonth', v)}
            suffix="個/月"
            step={0.5}
          />
          <FieldNumber
            label="年維護費"
            value={input.annualMaintenanceTWD}
            onChange={(v) => update('annualMaintenanceTWD', v)}
            suffix="元/年"
          />
          <FieldNumber
            label="TCO 年數"
            value={input.tcoYears}
            onChange={(v) => update('tcoYears', v)}
            suffix="年"
            step={1}
            max={10}
          />
        </div>

        {/* 快速結論列 */}
        <div className="mt-3 pt-3 border-t border-amber-500/20 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono">
          <span className="text-zinc-400">
            未稅淨額{' '}
            <span className="text-zinc-100 font-semibold tabular-nums">
              {fmtTWD(calc.netUntaxed)}
            </span>
          </span>
          <span className="text-zinc-400">
            含稅總計{' '}
            <span className="text-emerald-300 font-bold tabular-nums">
              {fmtTWD(calc.grandTotal)}
            </span>
          </span>
          <span className="text-zinc-400">
            {input.tcoYears} 年 TCO{' '}
            <span className="text-violet-300 font-bold tabular-nums">
              {fmtTWD(calc.tcoTotal)}
            </span>
          </span>
        </div>
      </section>

      {/* 即時預覽（使用 MicrojetCResult 元件） */}
      <section>
        <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider mb-2">
          即時預覽（同一份 calc function · 不呼叫 LLM）
        </div>
        <MicrojetCResult result={livePreview} />
      </section>
    </div>
  );
}

function FieldNumber({
  label,
  value,
  onChange,
  suffix,
  step = 1,
  max,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  suffix?: string;
  step?: number;
  max?: number;
}) {
  return (
    <label className="block">
      <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider mb-1">
        {label}
      </div>
      <div className="flex items-center gap-1">
        <input
          type="number"
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          step={step}
          min={0}
          max={max}
          className="w-full bg-zinc-900 border border-zinc-700 rounded px-2 py-1 text-sm text-zinc-100 font-mono tabular-nums focus:border-amber-500/50 focus:outline-none"
        />
        {suffix && (
          <span className="text-[10px] text-zinc-500 font-mono whitespace-nowrap">
            {suffix}
          </span>
        )}
      </div>
    </label>
  );
}
