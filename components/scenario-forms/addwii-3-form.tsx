'use client';

import { useMemo, useState } from 'react';
import { Building2, Loader2, Play, Wallet } from 'lucide-react';
import { recommendAddwii } from '@/lib/knowledge';
import { calcProposal, fmtTWD, type ProposalInput } from '@/lib/calc';
import { Addwii3Result } from '@/components/scenario-results/addwii-3';
import { cn } from '@/lib/utils';

interface Inputs {
  areaPing: number;
  pm25: number;
  needVOC: boolean;
  needQuiet: boolean;
  budget: number;
  quantity: number;
}

const DEFAULTS: Inputs = {
  areaPing: 20,
  pm25: 42,
  needVOC: true,
  needQuiet: false,
  budget: 200_000,
  quantity: 2,
};

/**
 * addwii-3 B2B 提案表單（含預算、VOC 需求、數量）。
 * 前端同時呼叫 recommendAddwii() 與 calcProposal() 產生完整即時預覽。
 */
export function Addwii3Form({ taskId }: { taskId: string }) {
  const [input, setInput] = useState<Inputs>(DEFAULTS);
  const [running, setRunning] = useState(false);

  const rec = useMemo(
    () => recommendAddwii({
      areaPing: input.areaPing,
      pm25: input.pm25,
      needVOC: input.needVOC,
      needQuiet: input.needQuiet,
    }),
    [input.areaPing, input.pm25, input.needVOC, input.needQuiet],
  );

  const [planA, planB] = useMemo(() => {
    const a: ProposalInput = {
      unitPriceTWD: rec.primary.priceTWD,
      quantity: input.quantity,
      discountPct: 8,
      taxRatePct: 5,
      inkCartridgePriceTWD: 0,
      inkUsagePerMonth: 0,
      annualMaintenanceTWD: Math.round(rec.primary.priceTWD * 0.08),
      tcoYears: 3,
    };
    const bUnit = rec.alternative?.priceTWD ?? rec.primary.priceTWD;
    const b: ProposalInput = {
      unitPriceTWD: bUnit,
      quantity: input.quantity,
      discountPct: 6,
      taxRatePct: 5,
      inkCartridgePriceTWD: 0,
      inkUsagePerMonth: 0,
      annualMaintenanceTWD: Math.round(bUnit * 0.08),
      tcoYears: 3,
    };
    return [calcProposal(a), calcProposal(b)];
  }, [rec, input.quantity]);

  const pickA = planA.grandTotal <= input.budget;

  const update = <K extends keyof Inputs>(key: K, v: Inputs[K]) =>
    setInput((p) => ({ ...p, [key]: v }));

  const submit = async () => {
    setRunning(true);
    try {
      await fetch(`/api/tasks/${taskId}/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ addwii3: input }),
      });
    } finally {
      setTimeout(() => setRunning(false), 800);
    }
  };

  const livePreview = {
    plans: {
      A: { model: rec.primary.model, calc: planA },
      B: { model: rec.alternative?.model ?? null, calc: planB },
    },
    recommended: (pickA ? 'A' : 'B') as 'A' | 'B',
    budget: input.budget,
  };

  return (
    <div className="space-y-3">
      <section className="rounded-lg border border-teal-500/40 bg-teal-500/5 p-4">
        <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Building2 className="w-3.5 h-3.5 text-teal-400" />
            <h3 className="text-xs font-semibold text-teal-300 tracking-wider uppercase">
              B2B 客戶條件 · 即時雙方案
            </h3>
            <span className="text-[10px] font-mono text-zinc-500">
              recommendAddwii + calcProposal
            </span>
          </div>
          <button
            onClick={submit}
            disabled={running}
            className={cn(
              'inline-flex items-center gap-1.5 px-3 py-1 rounded text-[12px] font-semibold',
              'bg-gradient-to-br from-teal-500 to-emerald-500 text-white',
              'hover:from-teal-400 hover:to-emerald-400 transition-colors',
              'disabled:opacity-40 disabled:cursor-not-allowed',
            )}
          >
            {running ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Play className="w-3.5 h-3.5" />
            )}
            送 Agent 重跑 + 產生文件
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <SliderField
            label="辦公室坪數"
            value={input.areaPing}
            min={5}
            max={50}
            step={1}
            suffix=" 坪"
            onChange={(v) => update('areaPing', v)}
          />
          <SliderField
            label="PM2.5 濃度"
            value={input.pm25}
            min={0}
            max={150}
            step={1}
            suffix=" μg/m³"
            onChange={(v) => update('pm25', v)}
          />
          <NumberField
            label="預算"
            value={input.budget}
            step={10000}
            min={0}
            onChange={(v) => update('budget', v)}
            suffix=" 元"
          />
          <NumberField
            label="採購數量"
            value={input.quantity}
            step={1}
            min={1}
            max={20}
            onChange={(v) => update('quantity', v)}
            suffix=" 台"
          />

          <CheckboxField
            label="需要 VOC 濾網"
            checked={input.needVOC}
            onChange={(v) => update('needVOC', v)}
          />
          <CheckboxField
            label="需要靜音模式"
            checked={input.needQuiet}
            onChange={(v) => update('needQuiet', v)}
          />

          {/* 快速結論 */}
          <div className="md:col-span-2 rounded-md border border-teal-500/40 bg-teal-500/10 px-3 py-2">
            <div className="flex items-center gap-1 text-[10px] font-mono text-zinc-500 uppercase">
              <Wallet className="w-3 h-3" />
              即時推薦 · 含稅總計
            </div>
            <div className="text-sm font-mono text-teal-200 mt-0.5 flex items-center gap-3 flex-wrap">
              <span>
                <span className="text-zinc-400">A 案</span>{' '}
                <span className="font-bold">{rec.primary.model}</span>{' '}
                <span
                  className={cn(
                    planA.grandTotal <= input.budget
                      ? 'text-emerald-300'
                      : 'text-rose-300',
                  )}
                >
                  {fmtTWD(planA.grandTotal)}
                </span>
              </span>
              <span className="text-zinc-500">·</span>
              <span>
                <span className="text-zinc-400">B 案</span>{' '}
                <span className="font-bold">
                  {rec.alternative?.model ?? '—'}
                </span>{' '}
                <span
                  className={cn(
                    planB.grandTotal <= input.budget
                      ? 'text-emerald-300'
                      : 'text-rose-300',
                  )}
                >
                  {fmtTWD(planB.grandTotal)}
                </span>
              </span>
            </div>
          </div>
        </div>
      </section>

      <section>
        <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider mb-2">
          即時預覽 · recommend + calc（不呼叫 LLM）
        </div>
        <Addwii3Result result={livePreview} />
      </section>
    </div>
  );
}

function SliderField({
  label,
  value,
  min,
  max,
  step,
  onChange,
  suffix,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  suffix?: string;
}) {
  return (
    <label className="block">
      <div className="flex items-center justify-between mb-1">
        <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">
          {label}
        </span>
        <span className="text-sm font-mono text-zinc-100 font-semibold tabular-nums">
          {value}
          {suffix}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-teal-500"
      />
    </label>
  );
}

function NumberField({
  label,
  value,
  min,
  max,
  step,
  onChange,
  suffix,
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (v: number) => void;
  suffix?: string;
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
          step={step}
          min={min}
          max={max}
          onChange={(e) => {
            const n = Number(e.target.value);
            if (Number.isFinite(n)) onChange(n);
          }}
          className="w-full bg-zinc-900 border border-zinc-700 rounded px-2 py-1 text-sm text-zinc-100 font-mono tabular-nums focus:border-teal-500/50 focus:outline-none"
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

function CheckboxField({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-2 cursor-pointer rounded-md border border-zinc-800 bg-zinc-900/60 px-3 py-2 hover:border-teal-500/40">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="accent-teal-500 w-4 h-4"
      />
      <span className="text-xs text-zinc-200 font-medium flex-1">{label}</span>
    </label>
  );
}
