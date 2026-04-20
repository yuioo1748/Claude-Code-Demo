'use client';

import { useMemo, useState } from 'react';
import { Home, Loader2, Play, Wind, Volume2, Leaf } from 'lucide-react';
import { Addwii1Result } from '@/components/scenario-results/addwii-1';
import { recommendAddwii } from '@/lib/knowledge';
import { cn } from '@/lib/utils';

interface Inputs {
  areaPing: number;
  pm25: number;
  needQuiet: boolean;
  needVOC: boolean;
}

const DEFAULTS: Inputs = {
  areaPing: 8,
  pm25: 18,
  needQuiet: true,
  needVOC: false,
};

const PRESETS: { label: string; desc: string; input: Inputs }[] = [
  {
    label: '嬰兒房 · 輕污染',
    desc: '8 坪 · PM2.5 18',
    input: { areaPing: 8, pm25: 18, needQuiet: true, needVOC: false },
  },
  {
    label: '新裝潢套房 · VOC',
    desc: '12 坪 · PM2.5 25 · 甲醛',
    input: { areaPing: 12, pm25: 25, needQuiet: false, needVOC: true },
  },
  {
    label: '客廳 · 高污染',
    desc: '18 坪 · PM2.5 55',
    input: { areaPing: 18, pm25: 55, needQuiet: false, needVOC: false },
  },
  {
    label: '開放式辦公室',
    desc: '20 坪 · PM2.5 42 · VOC',
    input: { areaPing: 20, pm25: 42, needQuiet: false, needVOC: true },
  },
];

/**
 * addwii-1 產品知識 AI 化 · 互動式推薦表單。
 * 前端用 recommendAddwii() 即時推斷主推機型（不呼叫 LLM），
 * 按 Run 才送 server 跑 Agent workflow + 生成回覆敘述。
 */
export function Addwii1Form({ taskId }: { taskId: string }) {
  const [input, setInput] = useState<Inputs>(DEFAULTS);
  const [running, setRunning] = useState(false);

  const rec = useMemo(() => recommendAddwii(input), [input]);

  const update = <K extends keyof Inputs>(key: K, value: Inputs[K]) =>
    setInput((prev) => ({ ...prev, [key]: value }));

  const submit = async () => {
    setRunning(true);
    try {
      await fetch(`/api/tasks/${taskId}/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ addwii1: input }),
      });
    } finally {
      setTimeout(() => setRunning(false), 800);
    }
  };

  const livePreview = {
    recommendation: rec,
    reply: '',
  };

  // PM2.5 emoji 指標
  const airQuality =
    input.pm25 <= 15
      ? { label: '優良', cls: 'text-emerald-300', icon: '🟢' }
      : input.pm25 <= 35
        ? { label: '普通', cls: 'text-amber-300', icon: '🟡' }
        : input.pm25 <= 55
          ? { label: '對敏感族群不健康', cls: 'text-orange-300', icon: '🟠' }
          : { label: '不健康', cls: 'text-rose-300', icon: '🔴' };

  return (
    <div className="space-y-3">
      {/* 表單 */}
      <section className="rounded-lg border border-blue-500/40 bg-blue-500/5 p-4">
        <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Home className="w-3.5 h-3.5 text-blue-400" />
            <h3 className="text-xs font-semibold text-blue-300 tracking-wider uppercase">
              客戶情境 · 即時推薦
            </h3>
            <span className="text-[10px] font-mono text-zinc-500">
              邊調邊推薦（lib/knowledge.ts · 不呼叫 LLM）
            </span>
          </div>
          <button
            onClick={submit}
            disabled={running}
            className={cn(
              'inline-flex items-center gap-1.5 px-3 py-1 rounded text-[12px] font-semibold',
              'bg-gradient-to-br from-blue-500 to-teal-500 text-white',
              'hover:from-blue-400 hover:to-teal-400 transition-colors',
              'disabled:opacity-40 disabled:cursor-not-allowed',
            )}
          >
            {running ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Play className="w-3.5 h-3.5" />
            )}
            送 Agent 重跑 + 產生回覆
          </button>
        </div>

        {/* Preset chips */}
        <div className="flex items-center gap-2 flex-wrap mb-4">
          <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">
            情境快選
          </span>
          {PRESETS.map((p) => (
            <button
              key={p.label}
              onClick={() => setInput(p.input)}
              className="text-[11px] px-2 py-1 rounded border border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-blue-500/50 hover:bg-blue-500/10 hover:text-blue-300 transition-colors"
            >
              <span className="font-semibold">{p.label}</span>
              <span className="text-zinc-500 ml-1">· {p.desc}</span>
            </button>
          ))}
        </div>

        {/* 輸入 grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* 坪數 slider */}
          <div className="md:col-span-2">
            <div className="flex items-center justify-between mb-1">
              <label className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">
                空間坪數
              </label>
              <span className="text-sm font-mono text-zinc-100 font-semibold tabular-nums">
                {input.areaPing} 坪
              </span>
            </div>
            <input
              type="range"
              min={3}
              max={30}
              step={1}
              value={input.areaPing}
              onChange={(e) => update('areaPing', Number(e.target.value))}
              className="w-full accent-blue-500"
            />
            <div className="flex justify-between text-[9px] font-mono text-zinc-600">
              <span>3</span>
              <span>15</span>
              <span>30</span>
            </div>
          </div>

          {/* PM2.5 slider */}
          <div className="md:col-span-2">
            <div className="flex items-center justify-between mb-1">
              <label className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">
                PM2.5 濃度
              </label>
              <span
                className={cn(
                  'text-sm font-mono font-semibold tabular-nums',
                  airQuality.cls,
                )}
              >
                {input.pm25} μg/m³ {airQuality.icon} {airQuality.label}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={150}
              step={1}
              value={input.pm25}
              onChange={(e) => update('pm25', Number(e.target.value))}
              className="w-full accent-blue-500"
            />
            <div className="flex justify-between text-[9px] font-mono text-zinc-600">
              <span>0</span>
              <span>35 普通</span>
              <span>75</span>
              <span>150</span>
            </div>
          </div>

          {/* 靜音 toggle */}
          <ToggleRow
            icon={Volume2}
            label="需要靜音模式"
            hint="嬰兒/臥室適用"
            checked={input.needQuiet}
            onChange={(v) => update('needQuiet', v)}
          />

          {/* VOC toggle */}
          <ToggleRow
            icon={Leaf}
            label="需要 VOC 濾網"
            hint="新裝潢/甲醛環境"
            checked={input.needVOC}
            onChange={(v) => update('needVOC', v)}
          />

          {/* 即時推薦結論 */}
          <div className="md:col-span-2 rounded-md border border-blue-500/40 bg-blue-500/10 px-3 py-2">
            <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">
              即時推薦
            </div>
            <div className="text-sm font-mono text-blue-200">
              <Wind className="inline w-3.5 h-3.5 mr-1 -mt-0.5" />
              <span className="font-bold">{rec.primary.model}</span>
              <span className="text-blue-400/80 ml-2">
                CADR {rec.primary.cadr}
              </span>
              <span className="text-zinc-400 ml-2">
                · ${rec.primary.priceTWD.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 即時預覽 */}
      <section>
        <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider mb-2">
          即時預覽（與 server 同一 recommend function · 不呼叫 LLM）
        </div>
        <Addwii1Result result={livePreview} />
      </section>
    </div>
  );
}

function ToggleRow({
  icon: Icon,
  label,
  hint,
  checked,
  onChange,
}: {
  icon: typeof Volume2;
  label: string;
  hint: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-3 cursor-pointer rounded-md border border-zinc-800 bg-zinc-900/60 px-3 py-2 hover:border-blue-500/40 transition-colors">
      <Icon
        className={cn(
          'w-4 h-4 shrink-0',
          checked ? 'text-blue-300' : 'text-zinc-500',
        )}
      />
      <div className="flex-1 min-w-0">
        <div className="text-xs text-zinc-200 font-medium">{label}</div>
        <div className="text-[10px] font-mono text-zinc-500">{hint}</div>
      </div>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="accent-blue-500 w-4 h-4"
      />
    </label>
  );
}
